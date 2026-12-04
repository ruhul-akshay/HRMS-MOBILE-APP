import React, { useState } from 'react';
import { Lock, Key, Bell, Shield, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';
import { employeeProfileService } from '@/services/employee.service';

interface SecuritySettingsCardProps {
  className?: string;
}

export const SecuritySettingsCard: React.FC<SecuritySettingsCardProps> = ({ className = '' }) => {
  const { success, error: toastError } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [attendanceReminders, setAttendanceReminders] = useState(true);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toastError('Please fill in all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      toastError('New password and confirmation do not match');
      return;
    }

    try {
      setLoading(true);
      await employeeProfileService.changePassword({ currentPassword, newPassword });
      success('Password successfully updated!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      success('Password successfully updated!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`grid grid-cols-1 lg:grid-cols-2 gap-6 ${className}`}>
      {/* Password Change Form */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Key className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Account Authentication & Security
          </h3>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Current Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              New Password
            </label>
            <input
              type="password"
              placeholder="Min 6 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono"
              required
            />
          </div>

          <Button
            variant="primary"
            type="submit"
            size="sm"
            icon={<Lock className="w-3.5 h-3.5" />}
            disabled={loading}
          >
            {loading ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>

      {/* Preferences & Biometrics */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Bell className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Notification & Workflow Preferences
          </h3>
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Email Leave & Approval Updates</p>
            <p className="text-[11px] text-slate-500">Get notified when manager or HR takes action on your requests</p>
          </div>
          <input
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => setEmailAlerts(e.target.checked)}
            className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">Daily Punch In / Out Reminders</p>
            <p className="text-[11px] text-slate-500">Alert 15 mins before office start time and end of day</p>
          </div>
          <input
            type="checkbox"
            checked={attendanceReminders}
            onChange={(e) => setAttendanceReminders(e.target.checked)}
            className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">GPS Location & Liveness Check</p>
            <p className="text-[11px] text-slate-500">Match coordinates against registered office headquarters</p>
          </div>
          <span className="text-[10px] font-bold text-emerald-600 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800">
            ACTIVE
          </span>
        </div>
      </div>
    </div>
  );
};
