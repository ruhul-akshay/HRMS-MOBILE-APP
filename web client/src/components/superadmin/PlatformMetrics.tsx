import React from 'react';
import { Building2, CreditCard, Users, TrendingUp } from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';
import { formatCurrency } from '@/utils/formatters';

interface PlatformMetricsProps {
  stats: {
    totalCompanies: number;
    activeCompanies: number;
    inactiveCompanies: number;
    totalUsers: number;
    totalAdmins?: number;
    activePlans?: number;
    totalPlans?: number;
    totalMRR?: number;
    totalARR?: number;
    totalProvisionedSeats?: number;
    totalUtilizedSeats?: number;
    seatUtilizationPercent?: number;
    newCompaniesThisMonth?: number;
  };
  onNavigateToCompanies?: () => void;
  onNavigateToPlans?: () => void;
  onNavigateToReports?: () => void;
}

export const PlatformMetrics: React.FC<PlatformMetricsProps> = ({
  stats,
  onNavigateToCompanies,
  onNavigateToPlans,
  onNavigateToReports,
}) => {
  const activeRate =
    stats.totalCompanies > 0
      ? Math.round((stats.activeCompanies / stats.totalCompanies) * 100)
      : 0;

  const newThisMonth = stats.newCompaniesThisMonth ?? 0;
  const activePlans = stats.activePlans ?? 0;
  const totalPlans = stats.totalPlans ?? activePlans;
  const seatPct = stats.seatUtilizationPercent ?? 0;
  const totalMRR = stats.totalMRR ?? 0;
  const totalARR = stats.totalARR ?? totalMRR * 12;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        className="cursor-pointer transition-transform hover:-translate-y-0.5"
        onClick={onNavigateToCompanies}
      >
        <StatCard
          title="Total Tenants"
          value={stats.totalCompanies.toString()}
          change={newThisMonth > 0 ? `+${newThisMonth} this month` : `${stats.activeCompanies} active`}
          isPositive={true}
          icon={<Building2 className="w-5 h-5" />}
          variant="purple"
          subtitle={`${stats.inactiveCompanies} inactive / trial · ${activeRate}% active`}
        />
      </div>

      <div
        className="cursor-pointer transition-transform hover:-translate-y-0.5"
        onClick={onNavigateToPlans}
      >
        <StatCard
          title="Active Plans"
          value={activePlans.toString()}
          change={`${totalPlans} total tiers`}
          isPositive={activePlans > 0}
          icon={<CreditCard className="w-5 h-5" />}
          variant="emerald"
          subtitle={`${stats.activeCompanies} subscribed organizations`}
        />
      </div>

      <div
        className="cursor-pointer transition-transform hover:-translate-y-0.5"
        onClick={onNavigateToReports}
      >
        <StatCard
          title="Platform Workforce"
          value={stats.totalUsers.toLocaleString()}
          change={`${seatPct}% seats used`}
          isPositive={true}
          icon={<Users className="w-5 h-5" />}
          variant="indigo"
          subtitle={`${stats.totalAdmins ?? 0} org admins · ${stats.totalProvisionedSeats ?? 0} total seats`}
        />
      </div>

      <div
        className="cursor-pointer transition-transform hover:-translate-y-0.5"
        onClick={onNavigateToReports}
      >
        <StatCard
          title="Monthly Run-Rate (MRR)"
          value={formatCurrency(totalMRR)}
          change={`ARR ${formatCurrency(totalARR)}`}
          isPositive={totalMRR >= 0}
          icon={<TrendingUp className="w-5 h-5" />}
          variant="amber"
          subtitle="Live from active tenant plans"
        />
      </div>
    </div>
  );
};
