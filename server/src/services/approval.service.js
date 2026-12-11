import ApprovalWorkflow from '../models/ApprovalWorkflow.js';
import ApprovalRequest from '../models/ApprovalRequest.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError } from '../utils/ApiError.js';

export const ApprovalService = {
  /**
   * Start a new centralized approval process for any HRMS module
   */
  async initiate({ companyId, requestType, entityId, entityModel, requesterId, summary = {} }) {
    const requester = await User.findById(requesterId).select('firstName lastName reportingManager companyId');
    if (!requester) throw new Error('Requester not found');

    const workflow = await ApprovalWorkflow.getEffectiveWorkflow(companyId, requestType);
    const stagesConfig = workflow.stages || [];

    const now = new Date();
    const stages = stagesConfig.map((cfg) => {
      let assignedTo = null;
      let assignedRole = null;

      if (cfg.approverType === 'reporting_manager') {
        assignedTo = requester.reportingManager || null;
      } else if (cfg.approverType === 'role') {
        assignedRole = cfg.approverRole || 'hr';
      } else if (cfg.approverType === 'specific_user') {
        assignedTo = cfg.specificUser || null;
      }

      const dueAt = new Date(now.getTime() + (cfg.slaHours || 48) * 3600 * 1000);

      return {
        stageOrder: cfg.stageOrder,
        stageName: cfg.stageName,
        approverType: cfg.approverType,
        assignedTo,
        assignedRole,
        action: 'pending',
        dueAt,
      };
    });

    const firstStage = stages[0] || {
      stageOrder: 1,
      stageName: 'Review',
      assignedTo: requester.reportingManager,
      assignedRole: null,
    };

    const approvalReq = await ApprovalRequest.create({
      companyId,
      requestType,
      entityId,
      entityModel,
      requester: requesterId,
      workflow: workflow._id || undefined,
      currentStageOrder: firstStage.stageOrder,
      currentStageName: firstStage.stageName,
      currentAssignedTo: firstStage.assignedTo,
      currentAssignedRole: firstStage.assignedRole,
      status: 'pending',
      stages,
      summary,
      history: [
        {
          actor: requesterId,
          actorName: `${requester.firstName} ${requester.lastName}`,
          action: 'SUBMITTED',
          stageOrder: 1,
          stageName: firstStage.stageName,
          remarks: 'Submitted for multi-level approval',
          timestamp: now,
        },
      ],
    });

    // Notify stage 1 approver
    try {
      if (firstStage.assignedTo) {
        await Notification.create({
          recipient: firstStage.assignedTo,
          companyId,
          sender: requesterId,
          title: `Approval Required: ${requestType.replace('_', ' ').toUpperCase()}`,
          message: `${requester.firstName} ${requester.lastName} submitted a ${requestType.replace('_', ' ')} request requiring your approval.`,
          type: 'system_alert',
          relatedModel: entityModel,
          relatedId: entityId,
        });
      } else if (firstStage.assignedRole) {
        const roleUsers = await User.find({ companyId, role: firstStage.assignedRole, isActive: true }).select('_id');
        for (const u of roleUsers) {
          await Notification.create({
            recipient: u._id,
            companyId,
            sender: requesterId,
            title: `Approval Required: ${requestType.replace('_', ' ').toUpperCase()}`,
            message: `${requester.firstName} ${requester.lastName} submitted a request awaiting ${firstStage.assignedRole.toUpperCase()} approval.`,
            type: 'system_alert',
            relatedModel: entityModel,
            relatedId: entityId,
          });
        }
      }
    } catch (e) {
      console.warn('[ApprovalService] notification error:', e.message);
    }

    return approvalReq;
  },

  /**
   * Process an approval, rejection, or return decision
   */
  async processDecision({ requestId, actor, decision, remarks = '', approvedAmount }) {
    const approvalReq = await ApprovalRequest.findById(requestId)
      .populate('requester', 'firstName lastName email reportingManager companyId');
    if (!approvalReq) throw new ApiError(404, 'Approval request not found');

    if (approvalReq.status !== 'pending') {
      throw new ApiError(400, `Approval request is already in status: ${approvalReq.status}`);
    }

    const isSuperAdmin = actor.role === 'super_admin';
    const isAdmin = actor.role === 'admin';
    const actorIdStr = actor._id ? actor._id.toString() : actor.id;
    const actorCompanyId = actor.companyId?._id || actor.companyId || null;

    if (!isSuperAdmin) {
      if (!actorCompanyId || !approvalReq.companyId || approvalReq.companyId.toString() !== actorCompanyId.toString()) {
        throw new ApiError(403, 'Access denied: Approval request belongs to another organization');
      }
    }

    const currentStageIndex = approvalReq.stages.findIndex(
      (s) => s.stageOrder === approvalReq.currentStageOrder
    );
    const currentStage = approvalReq.stages[currentStageIndex];
    if (!currentStage) throw new ApiError(400, 'Invalid approval stage');

    // Verify Authorization
    let isAuthorized = false;
    if (isSuperAdmin || isAdmin) {
      isAuthorized = true;
    } else if (currentStage.assignedTo && currentStage.assignedTo.toString() === actorIdStr) {
      isAuthorized = true;
    } else if (currentStage.assignedRole && currentStage.assignedRole === actor.role) {
      isAuthorized = true;
    }

    if (!isAuthorized) {
      throw new ApiError(403, `You are not authorized to approve this request at ${currentStage.stageName}.`);
    }

    const actorName = `${actor.firstName || ''} ${actor.lastName || ''}`.trim() || actor.email;
    const now = new Date();

    if (decision === 'approved') {
      currentStage.action = 'approved';
      currentStage.actionBy = actor._id || actor.id;
      currentStage.actionByName = actorName;
      currentStage.actionAt = now;
      currentStage.remarks = remarks;

      approvalReq.history.push({
        actor: actor._id || actor.id,
        actorName,
        action: 'APPROVED',
        stageOrder: currentStage.stageOrder,
        stageName: currentStage.stageName,
        remarks,
        timestamp: now,
      });

      // Check if there is another stage
      const nextStage = approvalReq.stages[currentStageIndex + 1];
      if (nextStage) {
        approvalReq.currentStageOrder = nextStage.stageOrder;
        approvalReq.currentStageName = nextStage.stageName;
        approvalReq.currentAssignedTo = nextStage.assignedTo;
        approvalReq.currentAssignedRole = nextStage.assignedRole;
        await approvalReq.save();

        // Notify next stage approver
        if (nextStage.assignedTo) {
          await Notification.create({
            recipient: nextStage.assignedTo,
            companyId: approvalReq.companyId,
            sender: actor._id || actor.id,
            title: `Approval Required: ${approvalReq.requestType.toUpperCase()}`,
            message: `Request by ${approvalReq.requester.firstName} approved at ${currentStage.stageName} and now awaits your review (${nextStage.stageName}).`,
            type: 'system_alert',
            relatedModel: approvalReq.entityModel,
            relatedId: approvalReq.entityId,
          });
        }
      } else {
        // Final stage complete!
        approvalReq.status = 'approved';
        approvalReq.completedAt = now;
        await approvalReq.save();

        // Notify requester
        await Notification.create({
          recipient: approvalReq.requester._id,
          companyId: approvalReq.companyId,
          sender: actor._id || actor.id,
          title: `Request Approved: ${approvalReq.requestType.replace('_', ' ').toUpperCase()}`,
          message: `Your ${approvalReq.requestType.replace('_', ' ')} request has received final clearance.`,
          type: 'system_alert',
          relatedModel: approvalReq.entityModel,
          relatedId: approvalReq.entityId,
        });

        // Audit Log
        await AuditLog.log({
          companyId: approvalReq.companyId,
          actor: actor._id || actor.id,
          actorName,
          actorRole: actor.role,
          action: 'APPROVAL_COMPLETED',
          module: 'approval',
          targetId: approvalReq.entityId,
          targetModel: approvalReq.entityModel,
          newState: { status: 'approved' },
          reason: remarks,
        });
      }
    } else if (decision === 'rejected') {
      currentStage.action = 'rejected';
      currentStage.actionBy = actor._id || actor.id;
      currentStage.actionByName = actorName;
      currentStage.actionAt = now;
      currentStage.remarks = remarks;

      approvalReq.status = 'rejected';
      approvalReq.completedAt = now;

      approvalReq.history.push({
        actor: actor._id || actor.id,
        actorName,
        action: 'REJECTED',
        stageOrder: currentStage.stageOrder,
        stageName: currentStage.stageName,
        remarks,
        timestamp: now,
      });
      await approvalReq.save();

      // Notify requester
      await Notification.create({
        recipient: approvalReq.requester._id,
        companyId: approvalReq.companyId,
        sender: actor._id || actor.id,
        title: `Request Rejected: ${approvalReq.requestType.replace('_', ' ').toUpperCase()}`,
        message: `Your ${approvalReq.requestType.replace('_', ' ')} request was rejected at ${currentStage.stageName}. Remarks: ${remarks || 'None'}`,
        type: 'system_alert',
        relatedModel: approvalReq.entityModel,
        relatedId: approvalReq.entityId,
      });

      await AuditLog.log({
        companyId: approvalReq.companyId,
        actor: actor._id || actor.id,
        actorName,
        actorRole: actor.role,
        action: 'APPROVAL_REJECTED',
        module: 'approval',
        targetId: approvalReq.entityId,
        targetModel: approvalReq.entityModel,
        newState: { status: 'rejected' },
        reason: remarks,
      });
    }

    return approvalReq;
  },

  /**
   * Fetch approval queue items for an approver
   */
  async getQueue({ companyId, user, status = 'pending', page = 1, limit = 20 }) {
    const skip = (page - 1) * limit;
    const userId = user._id || user.id;
    const userRole = user.role;

    const query = { companyId };
    if (status) query.status = status;

    if (userRole !== 'super_admin' && userRole !== 'admin') {
      // Must match either direct user assignment or assigned role
      query.$or = [
        { currentAssignedTo: userId },
        { currentAssignedRole: userRole },
      ];
    }

    const [requests, total] = await Promise.all([
      ApprovalRequest.find(query)
        .populate('requester', 'firstName lastName employeeId department designation avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ApprovalRequest.countDocuments(query),
    ]);

    return { requests, total, page, limit };
  },
};

export default ApprovalService;
