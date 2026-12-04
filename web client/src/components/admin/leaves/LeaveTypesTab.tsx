import React, { useState, useEffect } from 'react';
import {
  Tag,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Sparkles,
  Calendar,
  Layers,
  AlertCircle,
  RefreshCw,
  Clock,
  Coins,
  ShieldCheck,
  Check,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { adminLeaveTypeService } from '@/services/admin.service';
import type { LeaveType } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const LeaveTypesTab: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [loading, setLoading] = useState(false);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<LeaveType | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    annualQuota: 12,
    isPaid: true,
    isActive: true,
    carryForwardAllowed: false,
    maxCarryForwardDays: 0,
    color: '#4F46E5',
  });
  const [submitting, setSubmitting] = useState(false);

  // Delete confirmation
  const [deletingType, setDeletingType] = useState<LeaveType | null>(null);

  const fetchLeaveTypes = async () => {
    try {
      setLoading(true);
      const res = await adminLeaveTypeService.getAll();
      if (res?.success && Array.isArray(res.data)) {
        setTypes(res.data);
      } else if (Array.isArray(res?.data)) {
        setTypes(res.data);
      }
    } catch {
      toastError('Failed to load leave types');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveTypes();
  }, []);

  const openCreateModal = () => {
    setEditingType(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      annualQuota: 12,
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: 0,
      color: '#4F46E5',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (t: LeaveType) => {
    setEditingType(t);
    setFormData({
      name: t.name,
      code: t.code,
      description: t.description || '',
      annualQuota: t.annualQuota,
      isPaid: t.isPaid,
      isActive: t.isActive,
      carryForwardAllowed: t.carryForwardAllowed,
      maxCarryForwardDays: t.maxCarryForwardDays || 0,
      color: t.color || '#4F46E5',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toastError('Leave category name is required');
      return;
    }

    try {
      setSubmitting(true);
      if (editingType) {
        const id = editingType._id || editingType.id!;
        const res = await adminLeaveTypeService.update(id, formData);
        if (res?.success) {
          success(`Updated leave category '${formData.name}'`);
          setIsModalOpen(false);
          fetchLeaveTypes();
        } else {
          toastError(res?.message || 'Failed to update leave category');
        }
      } else {
        const res = await adminLeaveTypeService.create(formData);
        if (res?.success) {
          success(`Created new leave category '${formData.name}'`);
          setIsModalOpen(false);
          fetchLeaveTypes();
        } else {
          toastError(res?.message || 'Failed to create leave category');
        }
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Error saving leave category');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingType) return;
    try {
      const id = deletingType._id || deletingType.id!;
      const res = await adminLeaveTypeService.delete(id);
      if (res?.success) {
        success(`Deleted leave category '${deletingType.name}'`);
        setDeletingType(null);
        fetchLeaveTypes();
      } else {
        toastError(res?.message || 'Failed to delete leave category');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Error deleting leave category');
    }
  };

  const handleToggleStatus = async (t: LeaveType) => {
    try {
      const id = t._id || t.id!;
      const updatedStatus = !t.isActive;
      const res = await adminLeaveTypeService.update(id, { isActive: updatedStatus });
      if (res?.success) {
        success(`Leave category '${t.name}' set to ${updatedStatus ? 'Active' : 'Inactive'}`);
        setTypes((prev) =>
          prev.map((item) =>
            (item._id === id || item.id === id) ? { ...item, isActive: updatedStatus } : item
          )
        );
      }
    } catch {
      toastError('Failed to toggle status');
    }
  };

  // Metrics
  const totalTypes = types.length;
  const activeTypes = types.filter((t) => t.isActive).length;
  const paidTypes = types.filter((t) => t.isPaid).length;
  const totalDefaultDays = types
    .filter((t) => t.isActive && t.code !== 'unpaid')
    .reduce((sum, t) => sum + (t.annualQuota || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Categories</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">{totalTypes}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Configured leave types</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Active Leave Types</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">{activeTypes}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Currently available for staff</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Paid Leave Types</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">{paidTypes}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Full salary compensated</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Default Annual Quota</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-2">{totalDefaultDays} Days</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Standard yearly baseline quota</span>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            Leave Categories & Quotas
            <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400">
              {types.length} Types
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Define leave types, set default annual days, determine paid status, and manage active availability.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchLeaveTypes}
            disabled={loading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
          >
            Add Leave Category
          </Button>
        </div>
      </div>

      {/* Leave Types Table / Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {types.map((type) => {
          return (
            <div
              key={type._id || type.id || type.code}
              className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border transition-all hover:shadow-md flex flex-col justify-between ${
                type.isActive
                  ? 'border-slate-200/80 dark:border-slate-800'
                  : 'border-slate-200/40 dark:border-slate-800/40 opacity-70 bg-slate-50/50 dark:bg-slate-900/40'
              }`}
            >
              <div>
                {/* Header line */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold text-sm shadow-xs shrink-0"
                      style={{ backgroundColor: type.color || '#4F46E5' }}
                    >
                      {type.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        {type.name}
                      </h3>
                      <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                        CODE: {type.code}
                      </span>
                    </div>
                  </div>

                  {/* Active / Inactive Badge */}
                  <button
                    onClick={() => handleToggleStatus(type)}
                    title={`Click to ${type.isActive ? 'deactivate' : 'activate'}`}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                      type.isActive
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'
                    }`}
                  >
                    {type.isActive ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" />
                        Active
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3 h-3" />
                        Inactive
                      </>
                    )}
                  </button>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[32px] mb-4">
                  {type.description || 'No description provided for this leave category.'}
                </p>

                {/* Details Pills */}
                <div className="space-y-2 py-3 border-t border-b border-slate-100 dark:border-slate-800/80 mb-4 text-xs">
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      Default Annual Quota
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-slate-100">
                      {type.annualQuota} Days / yr
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Coins className="w-3.5 h-3.5 text-amber-500" />
                      Remuneration Status
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                        type.isPaid
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                      }`}
                    >
                      {type.isPaid ? 'Paid Leave' : 'Unpaid (Loss of Pay)'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-purple-500" />
                      Carry-Forward
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {type.carryForwardAllowed
                        ? `Allowed (${type.maxCarryForwardDays || type.annualQuota} max)`
                        : 'Lapses at Year-End'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => openEditModal(type)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-xl transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit Category
                </button>

                <button
                  onClick={() => setDeletingType(type)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: formData.color }}
                >
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    {editingType ? 'Edit Leave Category' : 'Create Leave Category'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Configure quota, description, and compliance rules
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 flex-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Wellness Leave, Bereavement Leave"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {!editingType && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    System Identifier Code (Optional - auto-generated if blank)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. wellness, bereavement"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-mono focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description / Eligibility Policy
                </label>
                <textarea
                  rows={2}
                  placeholder="Details explaining when and who can avail this leave category..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Default Annual Quota (Days) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    required
                    value={formData.annualQuota}
                    onChange={(e) => setFormData({ ...formData, annualQuota: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-bold focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Badge Color Theme
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-10 h-8 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-700"
                    />
                    <span className="text-xs font-mono text-slate-500">{formData.color}</span>
                  </div>
                </div>
              </div>

              {/* Status & Options Toggles */}
              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded-sm focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Active Status
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      When checked, employees can apply for this leave category
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPaid}
                    onChange={(e) => setFormData({ ...formData, isPaid: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded-sm focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Paid Leave
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      Employees receive full salary without deductions when this leave is approved
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.carryForwardAllowed}
                    onChange={(e) => setFormData({ ...formData, carryForwardAllowed: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 rounded-sm focus:ring-indigo-500"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                      Eligible for Year-End Carry-Forward
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      Unused days can roll over into the following year
                    </span>
                  </div>
                </label>

                {formData.carryForwardAllowed && (
                  <div className="pl-6 pt-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Max Rollover Cap (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.maxCarryForwardDays}
                      onChange={(e) =>
                        setFormData({ ...formData, maxCarryForwardDays: parseInt(e.target.value, 10) || 0 })
                      }
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>

              <div className="pt-3">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={submitting}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 rounded-xl"
                >
                  {submitting
                    ? 'Saving...'
                    : editingType
                    ? 'Save Category Changes'
                    : 'Create Leave Category'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-sm p-6 text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Delete '{deletingType.name}'?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Are you sure you want to remove this leave category? Existing balance allocations will remain preserved in historical records.
            </p>
            <div className="grid grid-cols-2 gap-3 mt-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeletingType(null)}
                className="rounded-xl font-semibold"
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDelete}
                className="bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold"
              >
                Confirm Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
