import React from 'react';
import {
  CalendarCheck2,
  Clock,
  CalendarRange,
  Banknote,
  Users,
  TrendingUp,
  Award,
} from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';
import { formatCurrency } from '@/utils/formatters';

interface ReportMetricGridProps {
  attendanceRate?: number;
  averageHours?: number;
  totalLeavesTaken?: number;
  monthlyPayrollTotal?: number;
  totalEmployees?: number;
  className?: string;
}

export const ReportMetricGrid: React.FC<ReportMetricGridProps> = ({
  attendanceRate = 96.4,
  averageHours = 8.6,
  totalLeavesTaken = 28,
  monthlyPayrollTotal = 485000,
  totalEmployees = 148,
  className = '',
}) => {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      <StatCard
        title="Workforce Attendance Rate"
        value={`${attendanceRate}%`}
        change="+1.8% vs last month"
        isPositive={true}
        icon={<CalendarCheck2 className="w-5 h-5" />}
        variant="emerald"
        subtitle="Across all shifts"
      />

      <StatCard
        title="Average Daily Productivity"
        value={`${averageHours} hrs`}
        change="Optimal benchmark"
        isPositive={true}
        icon={<Clock className="w-5 h-5" />}
        variant="indigo"
        subtitle="Tracked logged hours"
      />

      <StatCard
        title="Leave Utilization"
        value={`${totalLeavesTaken} Days`}
        change="Under planned quota"
        isPositive={true}
        icon={<CalendarRange className="w-5 h-5" />}
        variant="amber"
        subtitle="Casual & Sick leaves"
      />

      <StatCard
        title="Monthly Payroll Outflow"
        value={formatCurrency(monthlyPayrollTotal)}
        change="Fully balanced"
        isPositive={true}
        icon={<Banknote className="w-5 h-5" />}
        variant="purple"
        subtitle="Gross salary expenditures"
      />
    </div>
  );
};
