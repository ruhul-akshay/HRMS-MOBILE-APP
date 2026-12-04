import React from 'react';
import { BarChart3, TrendingUp, Users, CalendarCheck2, ShieldCheck, Download } from 'lucide-react';
import { ReportMetricGrid } from '@/components/admin/reports/ReportMetricGrid';
import { ReportExportTools } from '@/components/admin/reports/ReportExportTools';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { useToast } from '@/contexts/ToastContext';

export const AdminReportsPage: React.FC = () => {
  const { success } = useToast();

  const handleExport = (type: string, format: 'csv' | 'pdf') => {
    success(`Generated and downloaded ${type.toUpperCase()} compliance report in .${format.toUpperCase()} format!`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
            Workforce Intelligence
          </span>
          <span className="text-xs text-slate-500">Real-Time Aggregations</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-indigo-600" />
          Analytics & Compliance Reports
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Workforce attendance rates, logged work hours, leave utilization, EPF/ESI statutory calculations, and automated audit exports
        </p>
      </div>

      {/* KPI Metric Grid */}
      <ReportMetricGrid
        attendanceRate={96.4}
        averageHours={8.6}
        totalLeavesTaken={24}
        monthlyPayrollTotal={1245000}
        totalEmployees={48}
      />

      {/* Export Utility Controls */}
      <ReportExportTools onExport={handleExport} />

      {/* Detailed Analytics Breakdown Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Attendance & Punctuality Trends" subtitle="30-day corporate rolling metrics">
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-700 dark:text-slate-300">Engineering & Tech</span>
                <span className="text-indigo-600">98.2% on-time</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                <div className="bg-indigo-600 h-2 rounded-full" style={{ width: '98.2%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-700 dark:text-slate-300">Operations & Logistics</span>
                <span className="text-indigo-600">95.4% on-time</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                <div className="bg-indigo-600 h-2 rounded-full" style={{ width: '95.4%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between font-semibold mb-1">
                <span className="text-slate-700 dark:text-slate-300">Sales & Business Dev</span>
                <span className="text-indigo-600">92.8% on-time</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                <div className="bg-indigo-600 h-2 rounded-full" style={{ width: '92.8%' }} />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center justify-between mt-2">
              <span className="text-slate-500">Average Biometric Punch Distance</span>
              <span className="font-bold text-slate-800 dark:text-slate-200">22.4 meters from Office HQ</span>
            </div>
          </div>
        </Card>

        <Card title="Statutory Labor Compliance Audit" subtitle="EPF, ESI, Gratuity and Minimum Wages Act">
          <div className="space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between">
              <div>
                <p className="font-bold text-emerald-900 dark:text-emerald-200">EPF & EPS Remittance (Form 12A)</p>
                <p className="text-[11px] text-slate-500">12% Employee + 12% Employer Match deposited on 15th</p>
              </div>
              <Badge variant="success">COMPLIANT</Badge>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between">
              <div>
                <p className="font-bold text-emerald-900 dark:text-emerald-200">ESIC Medical Contribution (Form 5)</p>
                <p className="text-[11px] text-slate-500">0.75% Employee + 3.25% Employer filed with ESIC portal</p>
              </div>
              <Badge variant="success">COMPLIANT</Badge>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between">
              <div>
                <p className="font-bold text-emerald-900 dark:text-emerald-200">Professional Tax (PT) State Filing</p>
                <p className="text-[11px] text-slate-500">Deducted according to state labor tax slabs</p>
              </div>
              <Badge variant="success">VERIFIED</Badge>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
