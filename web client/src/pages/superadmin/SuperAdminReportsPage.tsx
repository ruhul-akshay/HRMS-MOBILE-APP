import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  TrendingUp,
  CreditCard,
  Users,
  Building2,
  CalendarCheck2,
  ShieldAlert,
  Sparkles,
  Download,
  Filter,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Layers,
  ArrowUpRight,
  MapPin,
  Fingerprint,
  Globe,
  Activity,
  Calendar,
  Wallet,
  FileText,
  UserCheck,
  Star,
  Search,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { superAdminService, companyService } from '@/services/superadmin.service';
import type { Company } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';

export const SuperAdminReportsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as any) || 'overview';
  const validTabs = ['overview', 'revenue', 'licenses', 'attendance', 'features', 'audit'];

  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<'7d' | '30d' | 'quarter' | 'year'>('30d');
  const [selectedClientId, setSelectedClientId] = useState<string>('all');
  const [activeTab, setActiveTabState] = useState<'overview' | 'revenue' | 'licenses' | 'attendance' | 'features' | 'audit'>(
    validTabs.includes(initialTab) ? initialTab : 'overview'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [auditSearch, setAuditSearch] = useState('');

  const setActiveTab = (tab: 'overview' | 'revenue' | 'licenses' | 'attendance' | 'features' | 'audit') => {
    setActiveTabState(tab);
    setSearchParams(tab === 'overview' ? {} : { tab }, { replace: true });
  };

  useEffect(() => {
    const paramTab = searchParams.get('tab') as any;
    if (paramTab && validTabs.includes(paramTab) && paramTab !== activeTab) {
      setActiveTabState(paramTab);
    }
  }, [searchParams]);

  // Report Data
  const [reportData, setReportData] = useState<any>(null);
  const [clientList, setClientList] = useState<Company[]>([]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const [repRes, compRes] = await Promise.allSettled([
        superAdminService.getReports({
          range,
          clientId: selectedClientId !== 'all' ? selectedClientId : undefined,
        }),
        companyService.getAll({ limit: 100 }),
      ]);

      if (repRes.status === 'fulfilled' && repRes.value?.data) {
        setReportData(repRes.value.data);
      }

      if (compRes.status === 'fulfilled' && compRes.value?.data) {
        const payload = compRes.value.data;
        const list = payload.companies || (Array.isArray(payload) ? payload : []);
        setClientList(list);
      }
    } catch (err) {
      console.error('Failed to load superadmin reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [range, selectedClientId]);

  // Export CSV handler
  const handleExportCSV = () => {
    if (!reportData) return;

    let csvContent = 'data:text/csv;charset=utf-8,';
    if (activeTab === 'licenses') {
      csvContent += 'Client Name,Plan,Operating Status,Enrolled Employees,Max Seats,Utilization Rate,Health Status\n';
      (reportData.licenseReport?.clientLicenses || []).forEach((c: any) => {
        csvContent += `"${c.name}","${c.plan}","${c.status}",${c.currentEmployees},${c.maxEmployees},"${c.utilizationRate}%","${c.healthStatus}"\n`;
      });
    } else if (activeTab === 'revenue') {
      csvContent += 'Month,Clients Enrolled,Monthly Recurring Revenue (MRR)\n';
      (reportData.revenueReport?.monthlyGrowth || []).forEach((g: any) => {
        csvContent += `"${g.month}",${g.clients},${g.revenue}\n`;
      });
    } else {
      csvContent += 'Metric,Value\n';
      csvContent += `Total Clients,${reportData.summary?.totalClients || 0}\n`;
      csvContent += `Active Clients,${reportData.summary?.activeClients || 0}\n`;
      csvContent += `Total Employees,${reportData.summary?.totalEmployees || 0}\n`;
      csvContent += `Total MRR,${reportData.summary?.totalMRR || 0}\n`;
      csvContent += `Total ARR,${reportData.summary?.totalARR || 0}\n`;
      csvContent += `Provisioned Seats,${reportData.summary?.totalProvisionedSeats || 0}\n`;
      csvContent += `Utilized Seats,${reportData.summary?.totalUtilizedSeats || 0}\n`;
      csvContent += `Overall Seat Utilization,"${reportData.summary?.overallSeatUtilization || 0}%"\n`;
    }

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `superadmin_${activeTab}_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const summary = reportData?.summary || {
    totalClients: 0,
    activeClients: 0,
    totalEmployees: 0,
    totalMRR: 0,
    totalARR: 0,
    avgRevenuePerClient: 0,
    totalProvisionedSeats: 0,
    totalUtilizedSeats: 0,
    overallSeatUtilization: 0,
  };

  const licenseReport = reportData?.licenseReport || { clientLicenses: [] };
  const revenueReport = reportData?.revenueReport || { planRevenueBreakdown: {}, monthlyGrowth: [] };
  const workforceAttendance = reportData?.workforceAttendance || {
    todayPresents: 0,
    todayLate: 0,
    todayOnLeave: 0,
    attendanceRate: 0,
    punchChannels: {},
  };
  const featureAdoption = reportData?.featureAdoption || [];
  const recentAuditLogs = reportData?.recentAuditLogs || [];

  const filteredLicenses = (licenseReport.clientLicenses || []).filter((c: any) =>
    (c.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.plan || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-1">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Platform Intelligence & Executive Telemetry</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            System & Client Reports
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time analytics on client growth, MRR recurring billing, license capacity, workforce attendance, and module adoption.
          </p>
        </div>

        {/* Global Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Client Filter */}
          <select
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Clients (Platform-wide)</option>
            {clientList.map((c) => (
              <option key={c._id || c.id} value={c._id || c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Date Range Selector */}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value as any)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="quarter">This Quarter</option>
            <option value="year">Full Year (2026)</option>
          </select>

          {/* Export Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCSV}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>

          {/* Refresh Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={fetchReports}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 5 Executive Telemetry Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Card 1: MRR */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Monthly Recurring (MRR)
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">
            {formatCurrency(summary.totalMRR)}
          </div>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1 flex items-center gap-1">
            <ArrowUpRight className="w-3 h-3" />
            ARR: {formatCurrency(summary.totalARR)}
          </p>
        </div>

        {/* Card 2: Clients */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Enrolled Clients
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">
            {summary.totalClients} Clients
          </div>
          <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium mt-1">
            {summary.activeClients} Active • {summary.totalClients - summary.activeClients} Suspended
          </p>
        </div>

        {/* Card 3: Platform Workforce */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Platform Workforce
            </span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">
            {summary.totalEmployees} Members
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1">
            Across {summary.totalClients} organizations
          </p>
        </div>

        {/* Card 4: Seat Capacity Utilization */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              License Utilization
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">
            {summary.overallSeatUtilization}%
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                summary.overallSeatUtilization >= 90
                  ? 'bg-rose-500'
                  : summary.overallSeatUtilization >= 70
                  ? 'bg-amber-500'
                  : 'bg-indigo-600'
              }`}
              style={{ width: `${Math.min(summary.overallSeatUtilization, 100)}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400 mt-1">
            {summary.totalUtilizedSeats} of {summary.totalProvisionedSeats} seats
          </p>
        </div>

        {/* Card 5: Today's Attendance Rate */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Today's Attendance
            </span>
            <div className="p-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400">
              <CalendarCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-slate-100">
            {workforceAttendance.attendanceRate}%
          </div>
          <p className="text-[11px] text-teal-600 dark:text-teal-400 font-medium mt-1">
            {workforceAttendance.todayPresents} Present • {workforceAttendance.todayLate} Late
          </p>
        </div>
      </div>

      {/* Interactive Report Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          Executive Overview
        </button>

        <button
          onClick={() => setActiveTab('licenses')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'licenses'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Seat Capacity & Licenses
        </button>

        <button
          onClick={() => setActiveTab('revenue')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'revenue'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          MRR & Billing Analytics
        </button>

        <button
          onClick={() => setActiveTab('attendance')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'attendance'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CalendarCheck2 className="w-3.5 h-3.5" />
          Workforce & Channels
        </button>

        <button
          onClick={() => setActiveTab('features')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'features'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Module Feature Adoption
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === 'audit'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          Security Audit Trail
        </button>
      </div>

      {/* TAB 1: EXECUTIVE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Monthly Growth Trend */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Client Onboarding & Growth Velocity
                  </h3>
                  <p className="text-xs text-slate-500">Historical trend of provisioned client organizations</p>
                </div>
                <Badge variant="indigo" size="sm">
                  {range === 'year' ? 'Last 12 Months' : range === 'quarter' ? 'Last 3 Months' : 'Last 6 Months'}
                </Badge>
              </div>

              <div className="space-y-3">
                {(revenueReport.monthlyGrowth || []).length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No client organizations onboarded yet. Growth velocity will populate once clients are added.
                  </div>
                ) : (
                  (revenueReport.monthlyGrowth || []).map((g: any, idx: number) => {
                    const maxClients = Math.max(...(revenueReport.monthlyGrowth || []).map((m: any) => m.clients), 1);
                    const pct = g.clients > 0 ? Math.max(4, Math.round((g.clients / maxClients) * 100)) : 0;
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">{g.month}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-slate-400">
                              {g.clients} total{g.newClients ? ` (+${g.newClients} new)` : ''}
                            </span>
                            <span className="font-bold text-slate-900 dark:text-slate-100">{formatCurrency(g.revenue)}/mo</span>
                          </div>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 to-violet-600 rounded-full transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Plan Revenue Distribution */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Subscription Revenue by Tier
                  </h3>
                  <p className="text-xs text-slate-500">MRR contribution from each pricing plan</p>
                </div>
                <Badge variant="success" size="sm">Active Subscriptions</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                {Object.keys(revenueReport.planRevenueBreakdown || {}).length === 0 ? (
                  <div className="sm:col-span-3 py-6 text-center text-xs text-slate-400">
                    No active subscription revenue recorded yet.
                  </div>
                ) : (
                  Object.entries(revenueReport.planRevenueBreakdown || {}).map(([plan, rev]: [string, any]) => (
                    <div key={plan} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
                      <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400">
                        {plan} Plan
                      </span>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
                        {formatCurrency(rev)}
                      </div>
                      <span className="text-[10px] text-slate-400">Recurring Monthly</span>
                    </div>
                  ))
                )}
              </div>

              {/* Industry Distribution */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-2">
                  Client Industry Distribution
                </h4>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(reportData?.industryDistribution || {}).length === 0 ? (
                    <span className="text-xs text-slate-400">No industry data recorded yet.</span>
                  ) : (
                    Object.entries(reportData?.industryDistribution || {}).map(([ind, count]: [string, any]) => (
                      <span
                        key={ind}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-1.5"
                      >
                        <Building2 className="w-3 h-3 text-slate-400" />
                        <span>{ind}:</span>
                        <strong className="text-indigo-600 dark:text-indigo-400">{count}</strong>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SEAT CAPACITY & LICENSE REPORT */}
      {activeTab === 'licenses' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search clients by name or plan..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="text-xs text-slate-500">
              Showing <strong>{filteredLicenses.length}</strong> client license allocations
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                  <th className="py-3 px-4 font-semibold">Client Organization</th>
                  <th className="py-3 px-4 font-semibold">Plan Tier</th>
                  <th className="py-3 px-4 font-semibold">Seat Utilization</th>
                  <th className="py-3 px-4 font-semibold">Enrolled / Max</th>
                  <th className="py-3 px-4 font-semibold">Capacity Status</th>
                  <th className="py-3 px-4 font-semibold">Account State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredLicenses.map((c: any) => (
                  <tr key={c.companyId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {c.name}
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold text-[11px]">
                        {c.plan}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold w-9">{c.utilizationRate}%</span>
                        <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              c.utilizationRate >= 90
                                ? 'bg-rose-500'
                                : c.utilizationRate >= 70
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(c.utilizationRate, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 font-medium">
                      <strong>{c.currentEmployees}</strong> / {c.maxEmployees} seats
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          c.healthStatus === 'Near Capacity'
                            ? 'danger'
                            : c.healthStatus === 'Under-utilized'
                            ? 'warning'
                            : 'success'
                        }
                        size="sm"
                      >
                        {c.healthStatus}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={c.status === 'active' ? 'success' : 'danger'} size="sm">
                        {c.status?.toUpperCase()}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: REVENUE & BILLING */}
      {activeTab === 'revenue' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 uppercase font-semibold">Total Monthly Run-Rate</span>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {formatCurrency(summary.totalMRR)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Based on active contracted client subscriptions</p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 uppercase font-semibold">Annual Projected ARR</span>
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
                {formatCurrency(summary.totalARR)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Calculated as (12 × MRR) annualized run rate</p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 uppercase font-semibold">Average Revenue Per Client</span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {formatCurrency(summary.avgRevenuePerClient)}
              </div>
              <p className="text-xs text-slate-500 mt-1">Average contract yield across active accounts</p>
            </div>
          </div>

          {/* Billing Plan Matrix */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
              Plan Subscription Performance
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Object.entries(revenueReport.planRevenueBreakdown || {}).map(([plan, amount]: [string, any]) => (
                <div key={plan} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs uppercase text-slate-900 dark:text-slate-100">{plan} Tier</span>
                    <Badge variant="indigo" size="sm">Active</Badge>
                  </div>
                  <div className="text-lg font-black text-slate-900 dark:text-slate-100">
                    {formatCurrency(amount)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">Disbursed per monthly billing cycle</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: WORKFORCE & CHANNELS */}
      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-xs font-semibold">Today's Total Presents</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {workforceAttendance.todayPresents}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Employees checked in across platform</p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 mb-1">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-xs font-semibold">Late Arrivals</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {workforceAttendance.todayLate}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Arrived after company grace window</p>
            </div>

            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
              <div className="flex items-center gap-2 text-sky-600 dark:text-sky-400 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-xs font-semibold">On Approved Leave</span>
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100">
                {workforceAttendance.todayOnLeave}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Scheduled paid or medical leaves</p>
            </div>
          </div>

          {/* Punching Channels */}
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3">
              Attendance Verification Channels
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-600">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Mobile Geo-Fencing</span>
                  <div className="text-base font-extrabold text-slate-800 dark:text-slate-200">
                    {workforceAttendance.punchChannels?.geoFenceMobile || 0} punches
                  </div>
                  <span className="text-[10px] text-slate-400">GPS validated location</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-600">
                  <Fingerprint className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Biometric Hardware</span>
                  <div className="text-base font-extrabold text-slate-800 dark:text-slate-200">
                    {workforceAttendance.punchChannels?.biometricHardware || 0} punches
                  </div>
                  <span className="text-[10px] text-slate-400">Scanner hardware sync</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Web Dashboard</span>
                  <div className="text-base font-extrabold text-slate-800 dark:text-slate-200">
                    {workforceAttendance.punchChannels?.webPortal || 0} punches
                  </div>
                  <span className="text-[10px] text-slate-400">Browser authenticated</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: MODULE FEATURE ADOPTION */}
      {activeTab === 'features' && (
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Module & Feature Adoption Matrix
            </h3>
            <p className="text-xs text-slate-500">Percentage of active client organizations utilizing each platform capability</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {featureAdoption.map((f: any) => (
              <div key={f.feature} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <span className="capitalize">{f.feature.replace(/([A-Z])/g, ' $1')}</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">{f.percentage}% ({f.count} clients)</span>
                </div>
                <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full"
                    style={{ width: `${Math.min(f.percentage, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: SECURITY AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Platform Administrative Audit Trail
                </h3>
                <p className="text-xs text-slate-500">
                  Live database records of security, tenant, plan, and authentication operations
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  placeholder="Filter actor, action, module..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {recentAuditLogs.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No audit events recorded in the selected range.
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentAuditLogs
                  .filter((log: any) => {
                    const q = auditSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (log.action || '').toLowerCase().includes(q) ||
                      (log.actorName || '').toLowerCase().includes(q) ||
                      (log.targetDescription || '').toLowerCase().includes(q) ||
                      (log.module || '').toLowerCase().includes(q)
                    );
                  })
                  .map((log: any, idx: number) => (
                  <div
                    key={log._id || idx}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="w-2 h-2 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-900 dark:text-slate-100">
                            {log.actorName || log.actor?.firstName || 'System'}
                          </span>
                          <span className="text-slate-400">•</span>
                          <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                            {(log.action || 'EVENT').replace(/_/g, ' ')}
                          </span>
                          {log.companyId?.name && (
                            <span className="text-[11px] text-slate-500">
                              ({log.companyId.name})
                            </span>
                          )}
                        </div>
                        {log.targetDescription && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {log.targetDescription}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-slate-400 text-[11px] shrink-0">
                      <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
                        {log.module || 'system'}
                      </span>
                      {log.ipAddress && <span className="font-mono">{log.ipAddress}</span>}
                      <span>{formatDate(log.createdAt || new Date().toISOString())}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminReportsPage;
