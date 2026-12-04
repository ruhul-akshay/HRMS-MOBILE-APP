import React from 'react';
import { CreditCard, Landmark, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import type { User } from '@/types';

interface ProfileBankCardProps {
  user: User | null;
  className?: string;
}

export const ProfileBankCard: React.FC<ProfileBankCardProps> = ({ user, className = '' }) => {
  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      <div className="flex items-center justify-between mb-6 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Landmark className="w-4 h-4 text-indigo-600" />
            Statutory Banking & Payroll KYC
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">Direct salary disbursement and tax reporting accounts</p>
        </div>

        <Badge variant="indigo" size="sm">KYC VERIFIED</Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-xs">
        <div>
          <span className="text-slate-400 block mb-1">Bank Name</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {user?.bankDetails?.bankName || 'HDFC Bank Ltd.'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Account Number</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {user?.bankDetails?.accountNumber || '•••• •••• •••• 4892'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">IFSC Branch Code</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            {user?.bankDetails?.ifscCode || 'HDFC0001248'}
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">PAN Card Number</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            ABCDE1234F
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">Universal Account Number (UAN / EPF)</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            100984729103
          </span>
        </div>

        <div>
          <span className="text-slate-400 block mb-1">ESIC Insurance Number</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
            31004829100001
          </span>
        </div>
      </div>
    </div>
  );
};
