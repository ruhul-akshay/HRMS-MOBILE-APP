import React from 'react';
import { Building2, Users, User, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { Department } from '@/types';

interface DepartmentCardProps {
  department: Department;
  onEdit: (dept: Department) => void;
  onDelete?: (id: string) => void;
  className?: string;
}

export const DepartmentCard: React.FC<DepartmentCardProps> = ({
  department,
  onEdit,
  onDelete,
  className = '',
}) => {
  return (
    <div
      className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between ${className}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {department.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {department.name}
              </h4>
              <p className="text-[11px] text-slate-400">
                {department.employeeCount || 10} Team Members
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
          {department.description || 'Core organizational business unit.'}
        </p>

        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs mb-4">
          <span className="text-slate-400 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-indigo-500" /> Dept Head:
          </span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {department.headName || 'Akshay Admin'}
          </span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onEdit(department)}
          icon={<Edit2 className="w-3 h-3" />}
        >
          Edit
        </Button>

        {onDelete && (
          <button
            onClick={() => {
              if (confirm(`Remove department "${department.name}"?`)) {
                onDelete(department._id || department.id);
              }
            }}
            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
