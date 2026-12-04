import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Calendar,
  Layers,
  Edit3,
  PlusCircle,
  Sparkles,
  RefreshCw,
  UserCheck,
  Building2,
  Briefcase,
  PieChart,
  Sliders,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { adminLeaveBalanceService, adminDepartmentService } from '@/services/admin.service';
import type { EmployeeLeaveBalanceRecord, Department } from '@/types';
import { ManageEmployeeBalanceModal } from './ManageEmployeeBalanceModal';
import { BulkLeaveBalanceModal } from './BulkLeaveBalanceModal';
import { useToast } from '@/contexts/ToastContext';

export const EmployeeBalanceList: React.FC = () => {
  const { error: toastError } = useToast();
  const currentYear = new Date().getFullYear();

  const [balances, setBalances] = useState<EmployeeLeaveBalanceRecord[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedDesignation, setSelectedDesignation] = useState<string>('');

  // Modals
  const [selectedRecord, setSelectedRecord] = useState<EmployeeLeaveBalanceRecord | null>(null);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [balRes, deptRes] = await Promise.allSettled([
        adminLeaveBalanceService.getAll({
          year: selectedYear,
          department: selectedDept || undefined,
          search: searchQuery || undefined,
        }),
        adminDepartmentService.getAll(),
      ]);

      if (balRes.status === 'fulfilled' && balRes.value?.success && Array.isArray(balRes.value.data)) {
        setBalances(balRes.value.data);
      }
      if (deptRes.status === 'fulfilled' && Array.isArray((deptRes.value as any)?.data)) {
        setDepartments((deptRes.value as any).data);
      }
    } catch {
      toastError('Failed to load leave balances');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedYear, selectedDept]);

  // Handle search with enter or button
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleOpenEdit = (record: EmployeeLeaveBalanceRecord) => {
    setSelectedRecord(record);
    setIsManageModalOpen(true);
  };

  // Metrics calculations
  const totalEmployees = balances.length;
  let totalAllocatedSum = 0;
  let totalUsedSum = 0;
  let totalCarryForwardSum = 0;

  balances.forEach((b) => {
    totalCarryForwardSum += b.carryForward || 0;
    const cl = b.balances?.casual;
    const sl = b.balances?.sick;
    const el = b.balances?.earned;
    const wfh = b.balances?.wfh;
    totalAllocatedSum += (cl?.allocated || 0) + (sl?.allocated || 0) + (el?.allocated || 0) + (wfh?.allocated || 0);
    totalUsedSum += (cl?.used || 0) + (sl?.used || 0) + (el?.used || 0) + (wfh?.used || 0);
  });

  const uniqueDesignations = Array.from(
    new Set(balances.map((b) => b.user?.designation).filter(Boolean))
  ) as string[];

  const filteredBalances = balances.filter((b) => {
    if (selectedDesignation && b.user?.designation !== selectedDesignation) {
      return false;
    }
    return true;
  });

  const totalRemainingSum = Math.max(0, totalAllocatedSum - totalUsedSum);
  const utilizationRate = totalAllocatedSum > 0 ? Math.round((totalUsedSum / totalAllocatedSum) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Workforce</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">
            {totalEmployees} <span className="text-xs font-medium text-slate-400">Staff Members</span>
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Active roster for year {selectedYear}</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Quota Remaining</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">
            {totalRemainingSum} <span className="text-xs font-medium text-slate-400">Days</span>
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Out of {totalAllocatedSum} allocated days</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Carry-Forward</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-2">
            {totalCarryForwardSum} <span className="text-xs font-medium text-slate-400">Days</span>
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Accumulated from previous years</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Leave Utilization</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <PieChart className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">
            {utilizationRate}%
          </p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">{totalUsedSum} days consumed across team</span>
        </div>
      </div>

      {/* Filter & Action Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Year selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
              className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-hidden"
            >
              {[currentYear + 1, currentYear, currentYear - 1, currentYear - 2].map((yr) => (
                <option key={yr} value={yr}>
                  Year {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Department selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs">
            <Building2 className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="bg-transparent font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden max-w-[140px]"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id || d.id} value={d._id || d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Designation selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs">
            <Briefcase className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedDesignation}
              onChange={(e) => setSelectedDesignation(e.target.value)}
              className="bg-transparent font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden max-w-[140px]"
            >
              <option value="">All Designations</option>
              {uniqueDesignations.map((desig) => (
                <option key={desig} value={desig}>
                  {desig}
                </option>
              ))}
            </select>
          </div>

          {/* Search form */}
          <form onSubmit={handleSearch} className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search employee, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
            />
          </form>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsBulkModalOpen(true)}
            icon={<Layers className="w-4 h-4" />}
            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold"
          >
            Bulk Operations
          </Button>
        </div>
      </div>

      {/* Employees Balance Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-5">Employee</th>
                <th className="py-3.5 px-3 text-center">Casual (CL)</th>
                <th className="py-3.5 px-3 text-center">Sick (SL)</th>
                <th className="py-3.5 px-3 text-center">Earned (EL)</th>
                <th className="py-3.5 px-3 text-center">WFH</th>
                <th className="py-3.5 px-3 text-center">Carry-Forward</th>
                <th className="py-3.5 px-4 text-center">Total Remaining</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {filteredBalances.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    {loading ? 'Loading leave balances...' : 'No employee leave records found.'}
                  </td>
                </tr>
              ) : (
                filteredBalances.map((record) => {
                  const emp = record.user || ({} as any);
                  const name = `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Employee';
                  const empId = emp.employeeId || 'N/A';
                  const dept = typeof emp.department === 'object' && emp.department !== null
                    ? (emp.department as any)?.name
                    : emp.department || 'General';

                  const cl = record.balances?.casual || { allocated: 0, used: 0 };
                  const sl = record.balances?.sick || { allocated: 0, used: 0 };
                  const el = record.balances?.earned || { allocated: 0, used: 0 };
                  const wfh = record.balances?.wfh || { allocated: 0, used: 0 };

                  const totalAllocated =
                    (cl.allocated || 0) + (sl.allocated || 0) + (el.allocated || 0) + (wfh.allocated || 0);
                  const totalUsed = (cl.used || 0) + (sl.used || 0) + (el.used || 0) + (wfh.used || 0);
                  const totalRemaining = Math.max(0, totalAllocated - totalUsed);

                  return (
                    <tr
                      key={record._id || record.id || emp._id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Employee details */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                            {name.charAt(0)}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-slate-100 block text-xs">
                              {name}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {empId} &bull; {dept}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Casual */}
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {Math.max(0, cl.allocated - cl.used)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">/ {cl.allocated} d</span>
                      </td>

                      {/* Sick */}
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {Math.max(0, sl.allocated - sl.used)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">/ {sl.allocated} d</span>
                      </td>

                      {/* Earned */}
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {Math.max(0, el.allocated - el.used)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">/ {el.allocated} d</span>
                      </td>

                      {/* WFH */}
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {Math.max(0, wfh.allocated - wfh.used)}
                        </span>
                        <span className="text-[10px] text-slate-400 block">/ {wfh.allocated} d</span>
                      </td>

                      {/* Carry Forward */}
                      <td className="py-3.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/40">
                          <Sparkles className="w-2.5 h-2.5" />
                          {record.carryForward || 0} d
                        </span>
                      </td>

                      {/* Total Remaining */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-1 rounded-full font-bold text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {totalRemaining} Days
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(record)}
                            icon={<Sliders className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                            className="text-xs py-1 px-2.5"
                          >
                            Manage
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Employee Manage Modal */}
      {selectedRecord && (
        <ManageEmployeeBalanceModal
          isOpen={isManageModalOpen}
          onClose={() => {
            setIsManageModalOpen(false);
            setSelectedRecord(null);
          }}
          balanceRecord={selectedRecord}
          onSaved={fetchData}
        />
      )}

      {/* Bulk Operation Modal */}
      <BulkLeaveBalanceModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        departments={departments}
        totalEmployeesCount={balances.length}
        year={selectedYear}
        onSuccess={fetchData}
      />
    </div>
  );
};
