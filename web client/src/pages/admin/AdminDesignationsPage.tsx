import React, { useState, useEffect, useMemo } from 'react';
import {
  Ribbon,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Briefcase,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/contexts/ToastContext';
import api from '@/services/api';

interface Designation {
  _id: string;
  title: string;
  description: string;
  department: string;
  level: string;
  applicableRoles: string[];
  isActive: boolean;
}

const LEVELS = ['Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Executive', 'Other'];

export const AdminDesignationsPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [loading, setLoading] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Designation | null>(null);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [level, setLevel] = useState('Mid');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchDesignations = async () => {
    try {
      setLoading(true);
      const res = await api.get('/designations');
      const list = res?.data?.data || [];
      if (Array.isArray(list)) {
        setDesignations(list);
      }
    } catch (err: any) {
      console.warn('Failed to load designations:', err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDesignations();
  }, []);

  const departments = useMemo(() => {
    return ['All', ...new Set(designations.map((d) => d.department).filter(Boolean))];
  }, [designations]);

  const filtered = useMemo(() => {
    return designations.filter((d) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !search.trim() ||
        d.title.toLowerCase().includes(q) ||
        d.department.toLowerCase().includes(q) ||
        d.level.toLowerCase().includes(q);
      const matchesDept = selectedDept === 'All' || d.department === selectedDept;
      return matchesSearch && matchesDept;
    });
  }, [designations, search, selectedDept]);

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setDepartment('Engineering');
    setLevel('Mid');
    setDescription('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: Designation) => {
    setEditingItem(item);
    setTitle(item.title);
    setDepartment(item.department || 'General');
    setLevel(item.level || 'Mid');
    setDescription(item.description || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toastError('Designation title is required');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        title: title.trim(),
        department: department.trim() || 'General',
        level,
        description: description.trim(),
        applicableRoles: level === 'Manager' || level === 'Lead' ? ['manager', 'employee'] : ['employee'],
      };

      if (editingItem) {
        await api.put(`/designations/${editingItem._id}`, payload);
        success(`Designation "${title}" updated successfully!`);
      } else {
        await api.post('/designations', payload);
        success(`Designation "${title}" created successfully!`);
      }

      setIsModalOpen(false);
      fetchDesignations();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to save designation');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: Designation) => {
    if (!window.confirm(`Are you sure you want to delete designation "${item.title}"?`)) {
      return;
    }

    try {
      await api.delete(`/designations/${item._id}`);
      success(`Designation "${item.title}" removed!`);
      setDesignations((prev) => prev.filter((d) => d._id !== item._id));
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to delete designation');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Job Titles & Designations
            </h1>
            <Badge variant="indigo" size="sm">
              Admin Master Data
            </Badge>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage company-wide job titles and levels used by HR during employee creation
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchDesignations}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={openCreateModal}
            className="flex items-center gap-2 shadow-sm shadow-indigo-600/30"
          >
            <Plus className="w-4 h-4" />
            <span>Add Designation</span>
          </Button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search designation title, department or level..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Department Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {departments.map((dept) => (
            <button
              key={dept}
              onClick={() => setSelectedDept(dept)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedDept === dept
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Designations Grid */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center">
          <Briefcase className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No Designations Found
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {search
              ? 'No titles match your search criteria. Try a different query.'
              : 'Add your first job designation using the "Add Designation" button above.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item._id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Ribbon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                        {item.department}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider ${
                      item.level === 'Lead' || item.level === 'Manager'
                        ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                        : item.level === 'Executive'
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.level}
                  </span>
                </div>

                {item.description ? (
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 dark:text-slate-500 italic mt-3">
                    No role description provided
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80">
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Active in HR Form
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(item)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                    title="Edit Designation"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                    title="Delete Designation"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'Edit Designation' : 'Create Job Designation'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Designation Title *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Senior Software Engineer"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Department *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Engineering"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Hierarchy Level *
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Role Description (Optional)
            </label>
            <textarea
              rows={3}
              placeholder="Summary of responsibilities and scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={submitting}
              className="min-w-24"
            >
              {submitting ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Title'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
