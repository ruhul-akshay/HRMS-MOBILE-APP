import React from 'react';
import { Briefcase, Building2, Calendar, Shield, UserCheck } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { formatDate } from '@/utils/formatters';
import type { User } from '@/types';

interface ProfileJobCardProps {
  user: User | null;
  className?: string;
}

export const ProfileJobCard: React.FC<ProfileJobCardProps> = ({ user, className = '' }) => {
  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600" />
            Organizational Role & Employment Profile
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Corporate hierarchy, designations, and department</p>
        </div>

        <Badge variant="success" size="md">FULL-TIME REGULAR</Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
        <div>
          <span className="text-slate-400 block mb-1">Employee ID</span>
          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
            {user?.employeeId || 'EMP-2024-0042'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Job Designation</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {user?.designation || 'Senior Software Engineer'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Assigned Department</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {typeof user?.department === 'object' ? user?.department?.name : user?.department || 'Engineering & Technology'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Reporting Manager (Step 1)</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {user?.reportingManagerName ||
              (typeof user?.reportingManager === 'object' && user?.reportingManager
                ? `${user.reportingManager.firstName || ''} ${user.reportingManager.lastName || ''} (${user.reportingManager.email || ''})`.trim()
                : user?.reportingManager || 'Management Office / Direct to Admin')}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Date of Joining</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {formatDate(user?.dateOfJoining || '2024-01-15')}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Work Location</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            ASTPL Corporate Office HQ, Noida
          </span>
        </div>
      </div>
    </div>
  );
};
