import ApprovalWorkflow from '../models/ApprovalWorkflow.js';
import ApprovalRequest from '../models/ApprovalRequest.js';
import ApprovalService from '../services/approval.service.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { getPaginationParams } from '../utils/helpers.js';

// GET /api/v1/approvals/workflows
export const getWorkflows = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user.companyId;
  const workflows = await ApprovalWorkflow.find({ companyId }).sort({ requestType: 1 });
  res.json(ApiResponse.success(workflows));
});

// GET /api/v1/approvals/workflows/:requestType
export const getWorkflowByType = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user.companyId;
  const workflow = await ApprovalWorkflow.getEffectiveWorkflow(companyId, req.params.requestType);
  res.json(ApiResponse.success(workflow));
});

// POST /api/v1/approvals/workflows
export const upsertWorkflow = asyncHandler(async (req, res, next) => {
  const companyId = req.companyId || req.user.companyId;
  const { requestType, name, description, stages, criteria, isActive } = req.body;

  if (!requestType || !name || !Array.isArray(stages) || stages.length === 0) {
    return next(new ApiError(400, 'requestType, name, and at least one approval stage are required.'));
  }

  const workflow = await ApprovalWorkflow.findOneAndUpdate(
    { companyId, requestType },
    {
      companyId,
      requestType,
      name,
      description,
      stages,
      criteria,
      isActive: isActive !== undefined ? isActive : true,
      updatedBy: req.user._id || req.user.id,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.json(ApiResponse.success(workflow, `Workflow for ${requestType} saved successfully.`));
});

// GET /api/v1/approvals/queue
export const getApprovalQueue = asyncHandler(async (req, res) => {
  const companyId = req.companyId || req.user.companyId;
  const { page, limit } = getPaginationParams(req.query);
  const status = req.query.status || 'pending';

  const result = await ApprovalService.getQueue({
    companyId,
    user: req.user,
    status,
    page,
    limit,
  });

  res.json(ApiResponse.success(result));
});

// GET /api/v1/approvals/my-requests
export const getMyRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaginationParams(req.query);
  const userId = req.user._id || req.user.id;

  const query = { requester: userId };
  if (req.query.status) query.status = req.query.status;

  const [requests, total] = await Promise.all([
    ApprovalRequest.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ApprovalRequest.countDocuments(query),
  ]);

  res.json(ApiResponse.success({ requests, total, page, limit }));
});

// POST /api/v1/approvals/:id/decision
export const processDecision = asyncHandler(async (req, res, next) => {
  const { decision, remarks, approvedAmount } = req.body;
  if (!decision || !['approved', 'rejected', 'returned'].includes(decision)) {
    return next(new ApiError(400, 'A valid decision (approved, rejected, returned) is required.'));
  }

  const updatedRequest = await ApprovalService.processDecision({
    requestId: req.params.id,
    actor: req.user,
    decision,
    remarks,
    approvedAmount,
  });

  res.json(ApiResponse.success(updatedRequest, `Request has been ${decision} successfully.`));
});
