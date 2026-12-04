import React, { useState, useMemo } from 'react';
import {
  Banknote,
  Search,
  Calendar,
  Sparkles,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  Play,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { PaySlip } from '@/types';
import { formatCurrency } from '@/utils/formatters';

interface PayrollProcessTableProps {
  payslips: PaySlip[];
  onViewPayslip: (slip: PaySlip) => void;
  onRunPayroll?: (month: number, year: number) => Promise<void>;
  className?: string;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const PayrollProcessTable: React.FC<PayrollProcessTableProps> = ({
  payslips,
  onViewPayslip,
  onRunPayroll,
  className = '',
}) => {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [running, setRunning] = useState(false);

  const filteredPayslips = useMemo(() => {
    return payslips.filter((slip) => {
      const u = slip.userId as any;
      const empName = `${u?.firstName || ''} ${u?.lastName || ''}`.toLowerCase();
      const empId = (u?.employeeId || '').toLowerCase();
      const q = search.toLowerCase();
      return empName.includes(q) || empId.includes(q);
    });
  }, [payslips, search]);

  const handleRun = async () => {
    if (!onRunPayroll) return;
    try {
      setRunning(true);
      await onRunPayroll(selectedMonth, selectedYear);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Top Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee by name or ID..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Month selector */}
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {MONTHS.map((m, idx) => (
              <option key={idx} value={idx + 1}>
                {m}
              </option>
            ))}
          </select>

          {/* Year selector */}
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value={2026}>2026</option>
            <option value={2025}>2025</option>
          </select>

          {onRunPayroll && (
            <Button
              variant="primary"
              size="sm"
              disabled={running}
              onClick={handleRun}
              icon={<Play className="w-3.5 h-3.5 fill-current" />}
              className="bg-indigo-600 hover:bg-indigo-500 text-white"
            >
              {running ? 'Processing...' : 'Run Automated Payroll'}
            </Button>
          )}
        </div>
      </div>

      {/* Payslips Table */}
      <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Employee</th>
              <th className="py-3 px-4">Basic Pay</th>
              <th className="py-3 px-4">Allowances</th>
              <th className="py-3 px-4">Gross CTC</th>
              <th className="py-3 px-4">Deductions</th>
              <th className="py-3 px-4">Net Take-Home</th>
              <th className="py-3 px-4">Payment Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredPayslips.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-400">
                  No payslips generated for {MONTHS[selectedMonth - 1]} {selectedYear}.
                </td>
              </tr>
            ) : (
              filteredPayslips.map((slip) => {
                const u = slip.userId as any;
                const empName = `${u?.firstName || 'Employee'} ${u?.lastName || ''}`;
                const basic = slip.salary?.basic || 0;
                const allowances =
                  (slip.salary?.hra || 0) +
                  (slip.salary?.transport || 0) +
                  (slip.salary?.medical || 0) +
                  (slip.salary?.special || 0) +
                  (slip.salary?.otherAllowances || 0);
                const gross = basic + allowances;
                const deductions =
                  (slip.deductions?.pf || 0) +
                  (slip.deductions?.esi || 0) +
                  (slip.deductions?.tax || 0) +
                  (slip.deductions?.loanEmi || 0) +
                  (slip.deductions?.otherDeductions || 0);
                const netPay = gross - deductions;

                return (
                  <tr
                    key={slip._id || slip.id || Math.random().toString()}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {u?.firstName?.[0] || 'E'}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{empName}</p>
                          <p className="text-[10px] text-slate-400">
                            {u?.employeeId || 'EMP-101'} • {u?.designation || 'Staff'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                      {formatCurrency(basic)}
                    </td>

                    <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                      {formatCurrency(allowances)}
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(gross)}
                    </td>

                    <td className="py-3.5 px-4 text-rose-600 dark:text-rose-400 font-medium">
                      -{formatCurrency(deductions)}
                    </td>

                    <td className="py-3.5 px-4 font-extrabold text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(netPay)}
                    </td>

                    <td className="py-3.5 px-4">
                      <Badge variant="success" size="sm">DISBURSED</Badge>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onViewPayslip(slip)}
                        icon={<Eye className="w-3 h-3" />}
                      >
                        Payslip
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
