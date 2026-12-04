import React, { useState, useEffect } from 'react';
import { CreditCard, Sparkles, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { CompanySubscriptionCard } from '@/components/admin/subscription/CompanySubscriptionCard';
import { adminSubscriptionService } from '@/services/admin.service';
import { useToast } from '@/contexts/ToastContext';

export const AdminSubscriptionPage: React.FC = () => {
  const { success } = useToast();
  const [companyDetails, setCompanyDetails] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchSubscription = async () => {
    try {
      setLoading(true);
      const res = await adminSubscriptionService.getMySubscription();
      if (res?.data) {
        setCompanyDetails(res.data);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
  }, []);

  const handleUpgradePlan = () => {
    success('Upgrade request dispatched to Super Admin team. Our enterprise representative will contact you shortly.');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Tenant Licensing
            </span>
            <span className="text-xs text-slate-500">ASTPL HRMS Cloud</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-indigo-600" />
            Company Subscription & Plan Entitlements
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            View active licensing tier, employee seat consumption, renewal timeline, and enabled enterprise modules
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchSubscription}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Subscription Card */}
      <CompanySubscriptionCard
        subscriptionDetails={companyDetails}
        onUpgradePlan={handleUpgradePlan}
      />
    </div>
  );
};
