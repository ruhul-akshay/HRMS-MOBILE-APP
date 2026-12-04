import React, { useState } from 'react';
import { ShieldCheck, Save, CheckCircle2, Lock } from 'lucide-react';
import { Button } from '@/components/common/Button';

interface RolePermissionMatrixProps {
  onSave?: (matrix: Record<string, Record<string, boolean>>) => Promise<void>;
  className?: string;
}

const MODULES = [
  { key: 'attendance_view', label: 'View Attendance Logs' },
  { key: 'attendance_manage', label: 'Adjust Punches & Geofencing Rules' },
  { key: 'leaves_apply', label: 'Apply for Leaves & WFH' },
  { key: 'leaves_manage_types', label: 'Create & Manage Leave Types' },
  { key: 'leaves_manage_balances', label: 'Allocate & Adjust Employee Leave Balances' },
  { key: 'leaves_approve_manager', label: 'Step 1 Manager Leave Approvals' },
  { key: 'leaves_approve_hr', label: 'Step 2 HR Final Leave Clearance' },
  { key: 'payroll_view', label: 'View Employee Payslips' },
  { key: 'payroll_manage', label: 'Run & Disburse Monthly Payroll' },
  { key: 'employees_manage', label: 'Onboard & Edit Employees' },
  { key: 'departments_manage', label: 'Create & Manage Departments' },
  { key: 'announcements_post', label: 'Broadcast Official Announcements' },
  { key: 'helpdesk_manage', label: 'Respond & Resolve Support Tickets' },
  { key: 'reports_export', label: 'Export Workforce & Compliance Audits' },
];

export const RolePermissionMatrix: React.FC<RolePermissionMatrixProps> = ({
  onSave,
  className = '',
}) => {
  const [matrix, setMatrix] = useState<Record<string, Record<string, boolean>>>({
    admin: {
      attendance_view: true,
      attendance_manage: true,
      leaves_apply: true,
      leaves_manage_types: true,
      leaves_manage_balances: true,
      leaves_approve_manager: true,
      leaves_approve_hr: true,
      payroll_view: true,
      payroll_manage: true,
      employees_manage: true,
      departments_manage: true,
      announcements_post: true,
      helpdesk_manage: true,
      reports_export: true,
    },
    hr: {
      attendance_view: true,
      attendance_manage: true,
      leaves_apply: true,
      leaves_manage_types: true,
      leaves_manage_balances: true,
      leaves_approve_manager: false,
      leaves_approve_hr: true,
      payroll_view: true,
      payroll_manage: true,
      employees_manage: true,
      departments_manage: true,
      announcements_post: true,
      helpdesk_manage: true,
      reports_export: true,
    },
    manager: {
      attendance_view: true,
      attendance_manage: false,
      leaves_apply: true,
      leaves_approve_manager: true,
      leaves_approve_hr: false,
      payroll_view: false,
      payroll_manage: false,
      employees_manage: false,
      departments_manage: false,
      announcements_post: true,
      helpdesk_manage: false,
      reports_export: true,
    },
    employee: {
      attendance_view: true,
      attendance_manage: false,
      leaves_apply: true,
      leaves_approve_manager: false,
      leaves_approve_hr: false,
      payroll_view: true,
      payroll_manage: false,
      employees_manage: false,
      departments_manage: false,
      announcements_post: false,
      helpdesk_manage: false,
      reports_export: false,
    },
  });

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleToggle = (role: string, permKey: string) => {
    if (role === 'admin') return; // Admin always retains full privileges
    setMatrix((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [permKey]: !prev[role]?.[permKey],
      },
    }));
  };

  const handleSave = async () => {
    if (!onSave) return;
    try {
      setSaving(true);
      await onSave(matrix);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Role permission access matrix updated and enforced platform-wide!</span>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Granular Role & Module Access Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Control capability permissions for Organization Admin, HR Manager, Team Manager, and Employee roles.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={handleSave}
            disabled={saving}
            icon={<Save className="w-3.5 h-3.5" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            {saving ? 'Saving...' : 'Save Matrix'}
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold bg-slate-50/50 dark:bg-slate-800/40">
                <th className="py-3 px-4">Module Permission</th>
                <th className="py-3 px-4 text-center">Company Admin</th>
                <th className="py-3 px-4 text-center">HR Executive</th>
                <th className="py-3 px-4 text-center">Team Manager</th>
                <th className="py-3 px-4 text-center">Employee Self-Service</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MODULES.map((mod) => (
                <tr key={mod.key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {mod.label}
                  </td>

                  {/* Admin (Fixed) */}
                  <td className="py-3 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={true}
                      disabled
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300 dark:border-slate-700 opacity-60 cursor-not-allowed"
                    />
                  </td>

                  {/* HR */}
                  <td className="py-3 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={!!matrix.hr?.[mod.key]}
                      onChange={() => handleToggle('hr', mod.key)}
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300 dark:border-slate-700 cursor-pointer focus:ring-indigo-500"
                    />
                  </td>

                  {/* Manager */}
                  <td className="py-3 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={!!matrix.manager?.[mod.key]}
                      onChange={() => handleToggle('manager', mod.key)}
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300 dark:border-slate-700 cursor-pointer focus:ring-indigo-500"
                    />
                  </td>

                  {/* Employee */}
                  <td className="py-3 px-4 text-center">
                    <input
                      type="checkbox"
                      checked={!!matrix.employee?.[mod.key]}
                      onChange={() => handleToggle('employee', mod.key)}
                      className="w-4 h-4 rounded text-indigo-600 border-slate-300 dark:border-slate-700 cursor-pointer focus:ring-indigo-500"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
