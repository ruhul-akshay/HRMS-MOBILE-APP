import React, { useState, useEffect } from 'react';
import {
  Clock,
  MapPin,
  Camera,
  CheckCircle2,
  AlertCircle,
  Building2,
  Home,
  Briefcase,
  Play,
  Square,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { formatTime } from '@/utils/formatters';

interface AttendancePunchCardProps {
  isCheckedIn: boolean;
  checkInTime?: string;
  onPunchToggle: (status: boolean, workMode: string, selfie?: string) => Promise<void>;
  officeAddress?: string;
  className?: string;
}

export const AttendancePunchCard: React.FC<AttendancePunchCardProps> = ({
  isCheckedIn,
  checkInTime,
  onPunchToggle,
  officeAddress = 'ASTPL HQ, Corporate Tower, Sector 62',
  className = '',
}) => {
  const [workMode, setWorkMode] = useState<'office' | 'wfh' | 'client_visit'>('office');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isSelfieModalOpen, setIsSelfieModalOpen] = useState(false);
  const [mockSelfie, setMockSelfie] = useState<string | null>(null);

  // Live Clock updater
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Live Working Hours counter since check-in
  useEffect(() => {
    if (!isCheckedIn) {
      setElapsedSeconds(0);
      return;
    }
    const startTime = checkInTime ? new Date(checkInTime).getTime() : Date.now() - 3.5 * 3600 * 1000;
    const interval = setInterval(() => {
      const now = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((now - startTime) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [isCheckedIn, checkInTime]);

  const formatElapsed = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleAction = async () => {
    try {
      setLoading(true);
      await onPunchToggle(!isCheckedIn, workMode, mockSelfie || undefined);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-md ${className}`}>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Live Clock & Real-time Duration */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
            <Badge variant={isCheckedIn ? 'success' : 'neutral'} size="sm">
              {isCheckedIn ? 'PUNCHED IN' : 'NOT CHECKED IN'}
            </Badge>
          </div>

          <div className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight font-mono">
            {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>

          {isCheckedIn && (
            <div className="mt-2 flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
              <Clock className="w-4 h-4 animate-spin text-indigo-500" style={{ animationDuration: '6s' }} />
              <span>Current Session Elapsed: </span>
              <span className="font-mono font-bold text-sm text-slate-900 dark:text-slate-100">
                {formatElapsed(elapsedSeconds)}
              </span>
            </div>
          )}
        </div>

        {/* Center: Work Mode Selector & Geofencing status */}
        <div className="flex flex-col gap-3">
          <span className="text-xs font-semibold text-slate-500">Select Working Mode</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWorkMode('office')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                workMode === 'office'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-300 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Office HQ</span>
            </button>
            <button
              onClick={() => setWorkMode('wfh')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                workMode === 'wfh'
                  ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800 text-purple-600 dark:text-purple-300 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Work from Home</span>
            </button>
            <button
              onClick={() => setWorkMode('client_visit')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                workMode === 'client_visit'
                  ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-300 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Client Site</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
            <span className="truncate max-w-xs">{officeAddress} • (18m away, Inside perimeter)</span>
          </div>
        </div>

        {/* Right: Big Interactive Action Button */}
        <div className="flex items-center gap-3">
          <Button
            variant={isCheckedIn ? 'danger' : 'primary'}
            size="lg"
            className="px-6 py-4 rounded-2xl shadow-lg cursor-pointer flex items-center gap-2 font-bold"
            icon={isCheckedIn ? <Square className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            onClick={handleAction}
            disabled={loading}
          >
            {loading ? 'Recording...' : isCheckedIn ? 'Punch Out' : 'Punch In Now'}
          </Button>
        </div>
      </div>
    </div>
  );
};
