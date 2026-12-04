import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, Calendar, Filter } from 'lucide-react';
import { Button } from '@/components/common/Button';

interface ReportExportToolsProps {
  onExport: (type: string, format: 'csv' | 'pdf') => void;
  className?: string;
}

export const ReportExportTools: React.FC<ReportExportToolsProps> = ({
  onExport,
  className = '',
}) => {
  const [reportType, setReportType] = useState('attendance');
  const [month, setMonth] = useState('10');
  const [year, setYear] = useState('2026');

  return (
    <div className={`p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Export Automated Compliance & Audit Reports
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Generate auditor-grade CSV and PDF reports formatted to statutory compliance mandates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="attendance">Daily Attendance Log Report</option>
            <option value="leaves">Monthly Leave Register</option>
            <option value="payroll">Payroll Wage & Payslip Register</option>
            <option value="headcount">Department Workforce Demographics</option>
          </select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onExport(reportType, 'csv')}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => onExport(reportType, 'pdf')}
            icon={<FileText className="w-3.5 h-3.5" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            Download PDF
          </Button>
        </div>
      </div>
    </div>
  );
};
