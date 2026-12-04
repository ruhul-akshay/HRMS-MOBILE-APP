import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Lock,
  Unlock,
  Download,
  Filter,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  User,
  Eye,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { SearchInput } from '@/components/common/SearchInput';
import { Modal } from '@/components/common/Modal';
import { employeeDocumentService } from '@/services/employee.service';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useRealtime, useRealtimeListener } from '@/contexts/RealtimeContext';
import { formatDate } from '@/utils/formatters';
import type { EmployeeDocument } from '@/types';

export const AdminDocumentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const { broadcastLocal } = useRealtime();

  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Review / Verification Modal
  const [reviewModal, setReviewModal] = useState<{
    isOpen: boolean;
    doc: EmployeeDocument | null;
    action: 'verified' | 'rejected';
    notes: string;
    rejectionReason: string;
    saving: boolean;
  }>({
    isOpen: false,
    doc: null,
    action: 'verified',
    notes: '',
    rejectionReason: '',
    saving: false,
  });

  const fetchDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await employeeDocumentService.getAllDocuments({
        status: selectedStatus !== 'all' ? selectedStatus : undefined,
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
      });
      if (res?.data && Array.isArray(res.data)) {
        setDocuments(res.data);
      }
    } catch (err: any) {
      console.warn('Could not fetch all company documents:', err?.message);
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, selectedCategory]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Real-time listener for document updates
  useRealtimeListener('document:uploaded', () => {
    fetchDocuments();
  });
  useRealtimeListener('document:verified', () => {
    fetchDocuments();
  });
  useRealtimeListener('document:deleted', () => {
    fetchDocuments();
  });

  const handleOpenReview = (doc: EmployeeDocument, action: 'verified' | 'rejected') => {
    setReviewModal({
      isOpen: true,
      doc,
      action,
      notes: action === 'verified' ? 'Statutory proof verified against HR onboarding records.' : '',
      rejectionReason: action === 'rejected' ? 'Document scan is unreadable / incomplete. Please re-upload.' : '',
      saving: false,
    });
  };

  const handleConfirmReview = async () => {
    if (!reviewModal.doc) return;
    try {
      setReviewModal((prev) => ({ ...prev, saving: true }));
      const docId = reviewModal.doc.id || reviewModal.doc._id!;
      const payload = {
        status: reviewModal.action,
        notes: reviewModal.notes,
        rejectionReason: reviewModal.action === 'rejected' ? reviewModal.rejectionReason : '',
      };

      const res = await employeeDocumentService.verify(docId, payload);
      const updated = res.data?.data || res.data;
      if (updated) {
        broadcastLocal('document:verified', updated);
      }
      setReviewModal({ isOpen: false, doc: null, action: 'verified', notes: '', rejectionReason: '', saving: false });
      fetchDocuments();
      success(
        reviewModal.action === 'verified'
          ? 'Document verified and locked for employee!'
          : 'Document rejected with feedback. Upload option unlocked for re-submission.'
      );
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update document status');
      setReviewModal((prev) => ({ ...prev, saving: false }));
    }
  };

  const handleDelete = async (doc: EmployeeDocument) => {
    if (!window.confirm(`Permanently remove document "${doc.title}"?`)) return;
    try {
      const docId = doc.id || doc._id!;
      await employeeDocumentService.delete(docId);
      broadcastLocal('document:deleted', { id: docId });
      fetchDocuments();
      success('Document record removed.');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to delete document');
    }
  };

  // Filter documents by search
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const q = search.toLowerCase();
      const userObj = doc.user || {};
      const userName = `${userObj.firstName || ''} ${userObj.lastName || ''}`.toLowerCase();
      const empId = (userObj.employeeId || '').toLowerCase();
      const title = doc.title.toLowerCase();

      return !q || title.includes(q) || userName.includes(q) || empId.includes(q);
    });
  }, [documents, search]);

  // Telemetry stats
  const totalCount = documents.length;
  const verifiedCount = documents.filter((d) => d.status === 'verified').length;
  const pendingCount = documents.filter((d) => d.status === 'pending').length;
  const rejectedCount = documents.filter((d) => d.status === 'rejected').length;

  const baseEmpPath = user?.role === 'hr' ? '/hr/employees' : '/admin/employees';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              HR Administration
            </span>
            <span className="text-xs text-slate-500">Compliance & Dossier Control</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-600" />
            Employee Document Verification Hub
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review submitted compliance proofs, verify official KYC records, and lock uploads against tampering
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchDocuments}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Total Dossier Files</span>
            <span className="text-xl font-bold text-slate-900 dark:text-slate-100">{totalCount}</span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Verified & Locked</span>
            <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{verifiedCount}</span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Pending Review</span>
            <span className="text-xl font-bold text-amber-600 dark:text-amber-400">{pendingCount}</span>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-semibold block">Action / Rejected</span>
            <span className="text-xl font-bold text-rose-600 dark:text-rose-400">{rejectedCount}</span>
          </div>
        </Card>
      </div>

      {/* Toolbar Filter */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="w-full md:w-80">
            <SearchInput
              placeholder="Search by employee name, ID, or document title..."
              value={search}
              onChange={setSearch}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Verification Statuses</option>
              <option value="pending">Pending HR Review</option>
              <option value="verified">Verified & Locked</option>
              <option value="rejected">Rejected / Needs Action</option>
            </select>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Categories</option>
              <option value="personal">Identity & KYC</option>
              <option value="company">Company HR</option>
              <option value="academic">Academic & Experience</option>
              <option value="tax_payroll">Tax & Banking</option>
              <option value="medical">Medical</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Documents Table */}
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading compliance documents...
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-xs">
            No compliance documents matched the selected criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Employee</th>
                  <th className="px-5 py-3.5 font-semibold">Document Title</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold">Lock State</th>
                  <th className="px-5 py-3.5 font-semibold">Submitted Date</th>
                  <th className="px-5 py-3.5 font-semibold text-right">HR Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredDocuments.map((doc) => {
                  const emp = doc.user || {};
                  const isVerified = doc.status === 'verified';
                  const isLocked = isVerified || doc.isLocked === true;
                  const isRejected = doc.status === 'rejected';

                  return (
                    <tr key={doc.id || doc._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      {/* Employee Cell */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
                            {emp.firstName ? emp.firstName[0] : 'E'}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => navigate(`${baseEmpPath}/${emp.id || emp._id}`)}
                              className="font-bold text-slate-900 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 text-left cursor-pointer"
                            >
                              {emp.firstName} {emp.lastName}
                            </button>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              {emp.employeeId || 'EMP'} • {emp.designation || 'Staff'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Document Title */}
                      <td className="px-5 py-4">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 block">
                          {doc.title}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {doc.fileSize || '1.8 MB'} • {doc.fileType?.toUpperCase() || 'PDF'}
                        </span>
                      </td>

                      {/* Category */}
                      <td className="px-5 py-4 text-slate-500 capitalize">
                        {doc.category?.replace('_', ' ')}
                      </td>

                      {/* Status Badge */}
                      <td className="px-5 py-4">
                        <Badge
                          variant={isVerified ? 'success' : isRejected ? 'danger' : 'warning'}
                          size="sm"
                        >
                          {doc.status?.toUpperCase() || 'PENDING'}
                        </Badge>
                      </td>

                      {/* Lock State */}
                      <td className="px-5 py-4 font-mono text-[11px]">
                        {isLocked ? (
                          <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-semibold">
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        ) : (
                          <span className="text-slate-400 flex items-center gap-1">
                            <Unlock className="w-3 h-3" />
                            Unlocked
                          </span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="px-5 py-4 text-slate-500">
                        {formatDate(doc.createdAt || new Date().toISOString())}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right space-x-1.5 whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Eye className="w-3.5 h-3.5" />}
                          onClick={() => window.open(doc.fileUrl, '_blank')}
                          title="Preview Document"
                        />

                        {doc.status !== 'verified' ? (
                          <Button
                            variant="primary"
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            onClick={() => handleOpenReview(doc, 'verified')}
                          >
                            Verify & Lock
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<Unlock className="w-3.5 h-3.5 text-amber-500" />}
                            onClick={() => handleOpenReview(doc, 'rejected')}
                            title="Unlock and request re-submission"
                          >
                            Re-audit
                          </Button>
                        )}

                        {doc.status !== 'rejected' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            onClick={() => handleOpenReview(doc, 'rejected')}
                          >
                            Reject
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-slate-400 hover:text-rose-600"
                          icon={<Trash2 className="w-3.5 h-3.5" />}
                          onClick={() => handleDelete(doc)}
                          title="Delete document"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Review Modal */}
      <Modal
        isOpen={reviewModal.isOpen}
        onClose={() => setReviewModal({ ...reviewModal, isOpen: false })}
        title={reviewModal.action === 'verified' ? 'Verify & Lock Document' : 'Reject Document with Feedback'}
        description={`Audit review for: ${reviewModal.doc?.title}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-400">Employee:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {reviewModal.doc?.user?.firstName} {reviewModal.doc?.user?.lastName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Document Title:</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{reviewModal.doc?.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Action Effect:</span>
              <span className={`font-bold ${reviewModal.action === 'verified' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {reviewModal.action === 'verified'
                  ? 'Marks verified & locks employee upload/modification'
                  : 'Rejects & unlocks upload so employee can re-submit'}
              </span>
            </div>
          </div>

          {reviewModal.action === 'verified' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Verification Audit Notes (Optional)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Verified against official records."
                value={reviewModal.notes}
                onChange={(e) => setReviewModal({ ...reviewModal, notes: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1">
                Reason for Rejection (Required feedback for employee)
              </label>
              <textarea
                rows={3}
                placeholder="e.g. Document image is blurred. Please upload clear copy."
                value={reviewModal.rejectionReason}
                onChange={(e) => setReviewModal({ ...reviewModal, rejectionReason: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-rose-300 dark:border-rose-700 text-xs text-rose-900 dark:text-rose-100"
                required
              />
            </div>
          )}

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setReviewModal({ ...reviewModal, isOpen: false })}
              disabled={reviewModal.saving}
            >
              Cancel
            </Button>
            <Button
              variant={reviewModal.action === 'verified' ? 'primary' : 'danger'}
              type="button"
              onClick={handleConfirmReview}
              disabled={reviewModal.saving || (reviewModal.action === 'rejected' && !reviewModal.rejectionReason.trim())}
            >
              {reviewModal.saving ? 'Processing...' : reviewModal.action === 'verified' ? 'Confirm & Lock Document' : 'Confirm Rejection'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
