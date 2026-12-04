import React, { useState, useEffect } from 'react';
import { Banknote, Download, Eye, RefreshCw, Wallet, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { PayslipModal } from '@/components/payroll/PayslipModal';
import { employeePayrollService } from '@/services/employee.service';
import { formatCurrency } from '@/utils/formatters';
import type { PaySlip } from '@/types';

export const EmployeePayslipsPage: React.FC = () => {
  const [payslips, setPayslips] = useState<PaySlip[]>([]);
  const [selectedPayslip, setSelectedPayslip] = useState<PaySlip | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchPayslips = async () => {
    try {
      setLoading(true);
      const res = await employeePayrollService.getMyPayslips();
      if (res?.data && Array.isArray(res.data)) {
        setPayslips(res.data);
      }
    } catch {
      setPayslips([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayslips();
  }, []);

  const latestSlip = payslips[0];
  const annualizedCtc = latestSlip?.grossSalary ? latestSlip.grossSalary * 12 : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 uppercase tracking-wider">
              Statutory Compensation
            </span>
            <span className="text-xs text-slate-500">Tax & EPF Compliant</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <Banknote className="w-6 h-6 text-emerald-600" />
            My Salary Statements & Payslips
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Inspect monthly salary disbursements, EPF/ESI statutory contributions, allowances, and download official vouchers
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchPayslips}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Annual Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
            Annual Total CTC
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {annualizedCtc > 0 ? formatCurrency(annualizedCtc) : '—'}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Annualized cost to company</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider block mb-1">
            Latest Month Net Take-Home
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">
            {latestSlip ? formatCurrency(latestSlip.netPay) : '—'}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Credited to salary account</span>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
            Monthly Statutory Deductions
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-slate-100">
            {formatCurrency(latestSlip?.totalDeductions || 10830)}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">EPF + ESIC + Professional Tax</span>
        </div>
      </div>

      {/* Monthly Payslips Cards / Table */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4">
          Published Salary Vouchers
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 -my-2">
          {payslips.map((ps) => (
            <div key={ps.id || ps._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                      Month {ps.month}, {ps.year}
                    </span>
                    <Badge variant="success" size="sm">DISBURSED</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Gross: {formatCurrency(ps.grossSalary)} • Deductions: -{formatCurrency(ps.totalDeductions)}
                  </p>
                  <p className="text-xs font-mono font-bold text-emerald-600 mt-1">
                    Net Credited: {formatCurrency(ps.netPay)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Eye className="w-3.5 h-3.5" />}
                  onClick={() => setSelectedPayslip(ps)}
                >
                  View Details
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payslip Modal */}
      <PayslipModal
        isOpen={!!selectedPayslip}
        onClose={() => setSelectedPayslip(null)}
        payslip={selectedPayslip}
      />
    </div>
  );
};
