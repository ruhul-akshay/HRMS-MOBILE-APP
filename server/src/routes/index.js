import express from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import attendanceRoutes from './attendance.routes.js';
import leaveRoutes from './leave.routes.js';
import departmentRoutes from './department.routes.js';
import notificationRoutes from './notification.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import holidayRoutes from './holiday.routes.js';
import announcementRoutes from './announcement.routes.js';
import companyRoutes from './company.routes.js';
import superadminRoutes from './superadmin.routes.js';
import payrollRoutes from './payroll.routes.js';
import planRoutes from './plan.routes.js';
import loanRoutes from './loan.routes.js';
import documentRoutes from './document.routes.js';
import outdutyRoutes from './outduty.routes.js';
import allowanceRoutes from './allowance.routes.js';
import promocodeRoutes from './promocode.routes.js';
import governmentPolicyRoutes from './governmentPolicy.routes.js';
import rolePermissionRoutes from './rolePermission.routes.js';
import helpdeskRoutes from './helpdesk.routes.js';
import reportRoutes from './report.routes.js';
// New routes
import featureRoutes from './feature.routes.js';
import passwordResetRoutes from './passwordReset.routes.js';
import expenseRoutes from './expense.routes.js';
import regularizationRoutes from './regularization.routes.js';
import auditLogRoutes from './auditLog.routes.js';
import leaveBalanceRoutes from './leaveBalance.routes.js';
import attendanceRuleRoutes from './attendanceRule.routes.js';
import approvalWorkflowRoutes from './approvalWorkflow.routes.js';
import designationRoutes from './designation.routes.js';
import leaveTypeRoutes from './leaveType.routes.js';
import employmentTypeRoutes from './employmentType.routes.js';
import realtimeRoutes from './realtime.routes.js';

const router = express.Router();

// Existing routes (preserved)
router.use('/auth',                authRoutes);
router.use('/users',               userRoutes);
router.use('/attendance',          attendanceRoutes);
router.use('/leaves',              leaveRoutes);
router.use('/departments',         departmentRoutes);
router.use('/notifications',       notificationRoutes);
router.use('/dashboard',           dashboardRoutes);
router.use('/holidays',            holidayRoutes);
router.use('/announcements',       announcementRoutes);
router.use('/companies',           companyRoutes);
router.use('/superadmin',          superadminRoutes);
router.use('/payroll',             payrollRoutes);
router.use('/plans',               planRoutes);
router.use('/loans',               loanRoutes);
router.use('/documents',           documentRoutes);
router.use('/out-duty',            outdutyRoutes);
router.use('/allowances',          allowanceRoutes);
router.use('/promocodes',          promocodeRoutes);
router.use('/government-policies', governmentPolicyRoutes);
router.use('/roles-permissions',   rolePermissionRoutes);
router.use('/helpdesk',            helpdeskRoutes);
router.use('/reports',             reportRoutes);

// New routes added during modernization
router.use('/features',            featureRoutes);
router.use('/password-reset',      passwordResetRoutes);
router.use('/expenses',            expenseRoutes);
router.use('/regularization',      regularizationRoutes);
router.use('/audit-logs',          auditLogRoutes);
router.use('/leave-balances',      leaveBalanceRoutes);
router.use('/attendance-rules',    attendanceRuleRoutes);
router.use('/approvals',           approvalWorkflowRoutes);
router.use('/designations',        designationRoutes);
router.use('/leave-types',         leaveTypeRoutes);
router.use('/employment-types',    employmentTypeRoutes);
router.use('/realtime',            realtimeRoutes);

export default router;
