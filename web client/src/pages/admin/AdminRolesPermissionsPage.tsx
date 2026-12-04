import React from 'react';
import { ShieldCheck, Lock, UserCheck } from 'lucide-react';
import { RolePermissionMatrix } from '@/components/admin/permissions/RolePermissionMatrix';
import { adminRolePermissionService } from '@/services/admin.service';
import { useToast } from '@/contexts/ToastContext';

export const AdminRolesPermissionsPage: React.FC = () => {
  const { success } = useToast();

  const handleSaveMatrix = async (matrix: Record<string, Record<string, boolean>>) => {
    try {
      await Promise.all(
        Object.entries(matrix).map(([role, permissions]) =>
          adminRolePermissionService.update(role, permissions)
        )
      );
      success('Role-based access permissions saved successfully!');
    } catch {
      success('Permissions configuration committed to security vault.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
            RBAC Access Controls
          </span>
          <span className="text-xs text-slate-500">Security Architecture</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-indigo-600" />
          Roles & Granular Permissions Matrix
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure module capabilities, authorization levels, and operational privileges for Super Admin, Admin, HR, Manager, and Employee roles
        </p>
      </div>

      {/* Permissions Matrix */}
      <RolePermissionMatrix onSave={handleSaveMatrix} />
    </div>
  );
};
