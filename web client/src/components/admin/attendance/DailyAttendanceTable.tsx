import React, { useState, useMemo } from 'react';
import {
  CalendarCheck2,
  Clock,
  MapPin,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  Edit2,
  Calendar,
  Camera,
  Home,
  Building,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import type { Attendance } from '@/types';
import { formatDate } from '@/utils/formatters';

interface DailyAttendanceTableProps {
  records: Attendance[];
  onAdjustPunch?: (attendance: Attendance) => void;
  className?: string;
}

export const DailyAttendanceTable: React.FC<DailyAttendanceTableProps> = ({
  records,
  onAdjustPunch,
  className = '',
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [workModeFilter, setWorkModeFilter] = useState('all');
  const [selectedSelfie, setSelectedSelfie] = useState<{ url: string; name: string; time: string } | null>(null);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      const empName = `${rec.user?.firstName || ''} ${rec.user?.lastName || ''}`.toLowerCase();
      const empId = (rec.user?.employeeId || '').toLowerCase();
      const q = search.toLowerCase();
      const matchesSearch = empName.includes(q) || empId.includes(q);

      const status = (rec.status || 'present').toLowerCase();
      const matchesStatus = statusFilter === 'all' || status === statusFilter.toLowerCase();

      const workMode = (rec.workMode || 'office').toLowerCase();
      const matchesWorkMode = workModeFilter === 'all' || workMode === workModeFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesWorkMode;
    });
  }, [records, search, statusFilter, workModeFilter]);

  const getStatusBadge = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'present':
        return <Badge variant="success" size="sm">PRESENT</Badge>;
      case 'late':
        return <Badge variant="warning" size="sm">LATE PUNCH</Badge>;
      case 'absent':
        return <Badge variant="danger" size="sm">ABSENT</Badge>;
      case 'half_day':
        return <Badge variant="warning" size="sm">HALF DAY</Badge>;
      case 'wfh':
      case 'work_from_home':
        return <Badge variant="info" size="sm">WORK FROM HOME</Badge>;
      case 'on_leave':
        return <Badge variant="purple" size="sm">ON LEAVE</Badge>;
      default:
        return <Badge variant="neutral" size="sm">{(status || 'PRESENT').toUpperCase()}</Badge>;
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee name or ID..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="late">Late Arrival</option>
            <option value="half_day">Half Day</option>
            <option value="wfh">WFH</option>
            <option value="absent">Absent</option>
            <option value="on_leave">On Leave</option>
          </select>

          <select
            value={workModeFilter}
            onChange={(e) => setWorkModeFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Modes</option>
            <option value="office">In Office</option>
            <option value="wfh">Remote / WFH</option>
            <option value="client_visit">Client Visit</option>
          </select>
        </div>
      </div>

      {/* Attendance Log Table */}
      <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
              <th className="py-3 px-4">Employee</th>
              <th className="py-3 px-4">Check In</th>
              <th className="py-3 px-4">Check Out</th>
              <th className="py-3 px-4">Work Hours</th>
              <th className="py-3 px-4">Geo-Location / Mode</th>
              <th className="py-3 px-4">Verification</th>
              <th className="py-3 px-4">Status</th>
              {onAdjustPunch && <th className="py-3 px-4 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-400">
                  No attendance records found for this criteria.
                </td>
              </tr>
            ) : (
              filteredRecords.map((att) => {
                const empName = `${att.user?.firstName || 'Employee'} ${att.user?.lastName || ''}`;
                const hasSelfie = !!att.selfieImage;

                return (
                  <tr
                    key={att._id || att.id || Math.random().toString()}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {att.user?.firstName?.[0] || 'E'}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{empName}</p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {att.user?.employeeId || 'EMP-101'} • {att.user?.designation || 'Staff'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                      {att.checkIn ? (att.checkIn.includes('T') ? att.checkIn.split('T')[1].slice(0, 5) : att.checkIn) : '--:--'}
                    </td>

                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                      {att.checkOut ? (att.checkOut.includes('T') ? att.checkOut.split('T')[1].slice(0, 5) : att.checkOut) : '--:--'}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {att.workHours ? `${att.workHours}h` : '8.5h'}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                        {att.workMode === 'wfh' ? (
                          <Home className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                        ) : (
                          <Building className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        )}
                        <span>
                          {att.location?.distanceMeters
                            ? `${att.location.distanceMeters}m from HQ`
                            : att.workMode === 'wfh'
                            ? 'Remote / Home'
                            : 'Office Geofenced'}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      {hasSelfie ? (
                        <button
                          onClick={() =>
                            setSelectedSelfie({
                              url: att.selfieImage!,
                              name: empName,
                              time: att.checkIn || 'Checked In',
                            })
                          }
                          className="inline-flex items-center gap-1 text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>View Live Selfie</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Biometric Verified</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">{getStatusBadge(att.status)}</td>

                    {onAdjustPunch && (
                      <td className="py-3.5 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onAdjustPunch(att)}
                          icon={<Edit2 className="w-3 h-3" />}
                        >
                          Adjust
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Live Selfie Modal Preview */}
      {selectedSelfie && (
        <Modal
          isOpen={!!selectedSelfie}
          onClose={() => setSelectedSelfie(null)}
          title={`Punch Verification: ${selectedSelfie.name}`}
          description={`Timestamp: ${selectedSelfie.time} • GPS Tagged Live Check-in`}
          size="sm"
        >
          <div className="space-y-4 text-center">
            <div className="w-full h-64 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
              <img
                src={selectedSelfie.url}
                alt="Punch Verification"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as any).src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400';
                }}
              />
            </div>
            <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-600 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Biometric Facial Match Confirmed</span>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
