import React, { useState } from 'react';
import {
  CalendarRange,
  Banknote,
  Send,
  Plane,
  CheckCircle2,
  XCircle,
  Clock,
  UserCheck,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { ApprovalItemType } from './ApprovalQueueTable';
import { formatDate, formatCurrency } from '@/utils/formatters';

interface ApprovalReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: any | null;
  type: ApprovalItemType;
  onApprove: (id: string, currentStatus: string, remarks?: string) => Promise<void>;
  onReject: (id: string, remarks?: string) => Promise<void>;
}

export const ApprovalReviewModal: React.FC<ApprovalReviewModalProps> = ({
  isOpen,
  onClose,
  item,
  type,
  onApprove,
  onReject,
}) => {
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!item) return null;

  const isStep1 = item.status === 'pending_manager' || item.status === 'pending';
  const isStep2 = item.status === 'pending_hr';
  const isFinalApproved = item.status === 'approved';
  const isRejected = item.status === 'rejected';

  const handleApproveAction = async () => {
    try {
      setSubmitting(true);
      await onApprove(item._id || item.id, item.status, remarks.trim());
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectAction = async () => {
    try {
      setSubmitting(true);
      await onReject(item._id || item.id, remarks.trim());
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const getTitle = () => {
    if (type === 'leave') return `Review Leave Application: ${item.leaveType || 'Leave'}`;
    if (type === 'loan') return `Review Loan Application: ${item.loanType || 'Loan'}`;
    if (type === 'allowance') return `Review Allowance Claim: ${item.category || 'Claim'}`;
    if (type === 'expense') return `Review Expense Claim: ${item.title || item.category || 'Expense'}`;
    if (type === 'regularization') return `Review Attendance Regularization`;
    return `Review Out-Duty Request: ${item.clientName || 'On-site'}`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={getTitle()}
      description={`Applicant: ${item.user?.firstName || 'Staff'} ${item.user?.lastName || ''} (${item.user?.employeeId || 'EMP-101'})`}
      size="lg"
    >
      <div className="space-y-4">
        {/* Workflow Stage Banner */}
        <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center font-bold text-xs">
              2T
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {isStep1
                  ? 'Stage 1 of 2: Reporting Manager Approval'
                  : isStep2
                  ? 'Stage 2 of 2: HR Operational Sign-Off'
                  : isFinalApproved
                  ? 'Workflow Completed: Fully Approved'
                  : 'Workflow Terminated: Rejected'}
              </p>
              <p className="text-[10px] text-slate-500">
                {isStep1
                  ? 'Manager verification required before payroll & leave quota deduction.'
                  : isStep2
                  ? 'Manager approval passed. Awaiting final HR clearance.'
                  : 'All review stages finalized.'}
              </p>
            </div>
          </div>

          <Badge
            variant={
              isFinalApproved ? 'success' : isRejected ? 'danger' : isStep2 ? 'indigo' : 'warning'
            }
            size="sm"
          >
            {(item.status || 'PENDING').toUpperCase()}
          </Badge>
        </div>

        {/* Request Details Grid */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            Submission Details
          </h4>

          <div className="grid grid-cols-2 gap-3 text-xs">
            {type === 'leave' && (
              <>
                <div>
                  <span className="text-slate-400 block text-[11px]">Leave Duration:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {item.totalDays || 1} Day{item.totalDays > 1 ? 's' : ''} ({formatDate(item.startDate)} - {formatDate(item.endDate)})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Leave Category:</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400 capitalize">
                    {item.leaveType || 'Casual Leave'}
                  </span>
                </div>
              </>
            )}

            {(type === 'loan' || type === 'allowance') && (
              <>
                <div>
                  <span className="text-slate-400 block text-[11px]">Requested Amount:</span>
                  <span className="font-extrabold text-indigo-600 dark:text-indigo-400 text-sm">
                    {formatCurrency(item.amount || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Tenure / Date:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {item.tenureMonths ? `${item.tenureMonths} Months (${formatCurrency(item.monthlyEmi || 0)}/mo)` : formatDate(item.expenseDate || new Date().toISOString())}
                  </span>
                </div>
              </>
            )}

            {type === 'outduty' && (
              <>
                <div>
                  <span className="text-slate-400 block text-[11px]">Location / Client:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {item.clientName || item.location || 'Client HQ'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Duty Date Range:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatDate(item.startDate)} to {formatDate(item.endDate)}
                  </span>
                </div>
              </>
            )}

            {type === 'regularization' && (
              <>
                <div>
                  <span className="text-slate-400 block text-[11px]">Attendance Date:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {formatDate(item.date)} ({item.workType || 'office'})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Requested Update:</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400 uppercase">
                    {item.requestedStatus || 'present'} ({item.requestedCheckIn || '09:30'} - {item.requestedCheckOut || '18:30'})
                  </span>
                </div>
                {item.originalStatus && (
                  <div className="col-span-2">
                    <span className="text-slate-400 block text-[11px]">Original Record:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300 uppercase">
                      {item.originalStatus} ({item.originalCheckIn || '--'} - {item.originalCheckOut || '--'})
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Employee Justification:</span>
            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
              {item.reason || item.purpose || item.description || 'No explanation provided.'}
            </p>
          </div>
        </div>

        {/* Manager Approval Timeline Record if completed */}
        {item.managerApproval && (
          <div className="p-3.5 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40 text-xs space-y-1">
            <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Step 1: Reporting Manager Sign-Off
            </span>
            <p className="text-slate-700 dark:text-slate-300">
              Approved by: <span className="font-semibold">{item.managerApproval.approvedBy?.firstName || 'Manager'}</span> • {formatDate(item.managerApproval.approvedAt)}
            </p>
            {item.managerApproval.remarks && (
              <p className="text-[11px] text-slate-500 italic">
                &ldquo;{item.managerApproval.remarks}&rdquo;
              </p>
            )}
          </div>
        )}

        {/* Review Action Controls */}
        {!isFinalApproved && !isRejected && (
          <div className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Review Remarks / Auditor Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Add audit remarks or instructions..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                Cancel
              </Button>

              <Button
                variant="danger"
                size="sm"
                disabled={submitting}
                onClick={handleRejectAction}
                icon={<XCircle className="w-4 h-4" />}
              >
                Reject Request
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={submitting}
                onClick={handleApproveAction}
                icon={<CheckCircle2 className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {isStep1 ? 'Approve & Forward to HR' : 'Grant Final HR Approval'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
