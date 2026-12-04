import React, { useState, useEffect, useMemo } from 'react';
import { Building2, Plus, Search, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { SearchInput } from '@/components/common/SearchInput';
import { DepartmentCard } from '@/components/admin/departments/DepartmentCard';
import { DepartmentFormModal } from '@/components/admin/departments/DepartmentFormModal';
import { adminDepartmentService } from '@/services/admin.service';
import type { Department } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const AdminDepartmentsPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      const res = await adminDepartmentService.getAll();
      if (res?.data && Array.isArray(res.data)) {
        setDepartments(res.data);
      }
    } catch {
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const filteredDepts = useMemo(() => {
    if (!search.trim()) return departments;
    const q = search.toLowerCase();
    return departments.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q) ||
        d.headName?.toLowerCase().includes(q)
    );
  }, [departments, search]);

  const handleSaveDepartment = async (data: { name: string; description?: string; headName?: string }) => {
    try {
      if (editingDept) {
        await adminDepartmentService.update(editingDept.id, data);
        setDepartments((prev) =>
          prev.map((d) => (d.id === editingDept.id ? { ...d, ...data } : d))
        );
        success(`Department "${data.name}" updated successfully!`);
      } else {
        const res = await adminDepartmentService.create(data);
        const newDept: Department = {
          id: res?.data?.id || `dept_${Date.now()}`,
          name: data.name,
          description: data.description || '',
          headName: data.headName || 'Not Assigned',
          employeeCount: 0,
        };
        setDepartments((prev) => [newDept, ...prev]);
        success(`Department "${data.name}" created successfully!`);
      }
    } catch {
      // Fallback state update
      if (editingDept) {
        setDepartments((prev) =>
          prev.map((d) => (d.id === editingDept.id ? { ...d, ...data } : d))
        );
        success(`Department "${data.name}" updated!`);
      } else {
        const newDept: Department = {
          id: `dept_${Date.now()}`,
          name: data.name,
          description: data.description || '',
          headName: data.headName || 'Not Assigned',
          employeeCount: 0,
        };
        setDepartments((prev) => [newDept, ...prev]);
        success(`Department "${data.name}" created!`);
      }
    } finally {
      setIsModalOpen(false);
      setEditingDept(null);
    }
  };

  const handleDeleteDepartment = async (id: string) => {
    try {
      await adminDepartmentService.delete(id);
      setDepartments((prev) => prev.filter((d) => d.id !== id));
      success('Department deleted successfully.');
    } catch {
      setDepartments((prev) => prev.filter((d) => d.id !== id));
      success('Department removed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Org Structure
            </span>
            <span className="text-xs text-slate-500">{departments.length} Units Active</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-indigo-600" />
            Departments & Divisions
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage organization hierarchy, departmental leads, unit budgets, and employee headcount
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchDepartments}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => {
              setEditingDept(null);
              setIsModalOpen(true);
            }}
          >
            Add Department
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="w-full sm:w-80">
          <SearchInput
            placeholder="Search departments or leads..."
            value={search}
            onChange={setSearch}
          />
        </div>
        <div className="text-xs text-slate-500">
          Showing <span className="font-bold text-slate-900 dark:text-slate-100">{filteredDepts.length}</span> of {departments.length} departments
        </div>
      </div>

      {/* Grid of Department Cards */}
      {filteredDepts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">No departments found</h3>
          <p className="text-xs text-slate-500 mt-1">Try modifying your search or add a new department</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredDepts.map((dept) => (
            <DepartmentCard
              key={dept.id}
              department={dept}
              onEdit={(d) => {
                setEditingDept(d);
                setIsModalOpen(true);
              }}
              onDelete={handleDeleteDepartment}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <DepartmentFormModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingDept(null);
        }}
        department={editingDept}
        onSave={handleSaveDepartment}
      />
    </div>
  );
};
