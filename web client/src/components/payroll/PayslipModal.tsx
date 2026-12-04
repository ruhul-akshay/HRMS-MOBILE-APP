import React from 'react';
import { Printer, Download, Sparkles } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import type { PaySlip, User } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';

interface PayslipModalProps {
  isOpen: boolean;
  onClose: () => void;
  payslip: PaySlip | null;
  companyName?: string;
}

export const PayslipModal: React.FC<PayslipModalProps> = ({
  isOpen,
  onClose,
  payslip,
  companyName,
}) => {
  if (!payslip) return null;

  const emp = (typeof payslip.userId === 'object' ? payslip.userId : {}) as Partial<User>;
  const monthNames = [
    '', 'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Payslip - ${monthNames[payslip.month]} ${payslip.year}`}
      description="Official Salary Statement & Earnings Voucher"
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs text-slate-500">
            System Generated • Reference ID: {payslip.id || payslip._id}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" icon={<Printer className="w-4 h-4" />} onClick={handlePrint}>
              Print
            </Button>
            <Button variant="primary" size="sm" icon={<Download className="w-4 h-4" />} onClick={handlePrint}>
              Download PDF
            </Button>
          </div>
        </div>
      }
    >
      <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs space-y-6 print:border-none print:shadow-none print:p-0">
        {/* Company Header */}
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-indigo-600/30">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {companyName || (payslip as any)?.company?.name || 'Akshay HRMS Organization'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official Salary Statement · Verified Payroll Record
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              {payslip.status}
            </span>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-1">
              Pay Period: {monthNames[payslip.month]} {payslip.year}
            </p>
          </div>
        </div>

        {/* Employee Summary Card */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Employee Name</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {emp.firstName} {emp.lastName}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Employee ID</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {emp.employeeId || 'EMP00123'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Designation</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {emp.designation || 'Software Engineer'}
            </span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400 block mb-0.5">Bank / Account</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              HDFC Bank (ending 291)
            </span>
          </div>
        </div>

        {/* Attendance Days Matrix */}
        <div className="grid grid-cols-4 gap-2 text-center text-xs">
          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <span className="text-slate-500 block">Working Days</span>
            <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{payslip.attendance?.workingDays || 22}</span>
          </div>
          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <span className="text-slate-500 block">Present Days</span>
            <span className="font-bold text-sm text-emerald-600">{payslip.attendance?.presentDays || 21}</span>
          </div>
          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <span className="text-slate-500 block">Leaves Taken</span>
            <span className="font-bold text-sm text-indigo-600">{payslip.attendance?.leaveDays || 1}</span>
          </div>
          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <span className="text-slate-500 block">Loss of Pay (LOP)</span>
            <span className="font-bold text-sm text-rose-600">{payslip.attendance?.lopDays || 0}</span>
          </div>
        </div>

        {/* Earnings & Deductions Tables */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          {/* Earnings */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 font-bold text-slate-800 dark:text-slate-200 flex justify-between">
              <span>Earnings Component</span>
              <span>Amount</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-1">
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Basic Salary</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.salary.basic)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">House Rent Allowance (HRA)</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.salary.hra)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Conveyance / Transport</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.salary.transport)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Medical Allowance</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.salary.medical)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Special Allowance</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.salary.special)}</span>
              </div>
            </div>
            <div className="bg-indigo-50/60 dark:bg-indigo-950/40 px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100 flex justify-between border-t border-indigo-100 dark:border-indigo-900">
              <span>Gross Earnings</span>
              <span className="text-indigo-600 dark:text-indigo-400">{formatCurrency(payslip.grossSalary)}</span>
            </div>
          </div>

          {/* Deductions */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 font-bold text-slate-800 dark:text-slate-200 flex justify-between">
              <span>Deductions Component</span>
              <span>Amount</span>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-1">
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Provident Fund (EPF)</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.deductions.pf)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Income Tax (TDS)</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.deductions.tax)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Professional Tax (PT)</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.deductions.otherDeductions)}</span>
              </div>
              <div className="flex justify-between py-1.5 px-2">
                <span className="text-slate-600 dark:text-slate-400">Loan / Advance Deduction</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">{formatCurrency(payslip.deductions.loanEmi)}</span>
              </div>
            </div>
            <div className="bg-rose-50/60 dark:bg-rose-950/40 px-4 py-2.5 font-bold text-slate-900 dark:text-slate-100 flex justify-between border-t border-rose-100 dark:border-rose-900">
              <span>Total Deductions</span>
              <span className="text-rose-600 dark:text-rose-400">{formatCurrency(payslip.totalDeductions)}</span>
            </div>
          </div>
        </div>

        {/* Net Salary Highlight Card */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between shadow-md">
          <div>
            <span className="text-xs uppercase tracking-wider font-semibold opacity-90 block">
              Net Take Home Salary
            </span>
            <span className="text-2xl font-bold tracking-tight">
              {formatCurrency(payslip.netPay)}
            </span>
          </div>
          <div className="text-right text-xs opacity-90">
            <span>Disbursed via {payslip.paymentMode || 'NEFT'}</span>
            <span className="block">{formatDate(payslip.paymentDate)}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
};
