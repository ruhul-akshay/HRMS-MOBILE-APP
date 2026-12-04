import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Camera,
  CheckCircle2,
  AlertCircle,
  Building2,
  Home,
  Briefcase,
  Clock,
  Sparkles,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatTime } from '@/utils/formatters';

interface PunchModalProps {
  isOpen: boolean;
  onClose: () => void;
  isCheckedIn: boolean;
  onPunchToggle: (status: boolean, workMode?: string) => void;
}

export const PunchModal: React.FC<PunchModalProps> = ({
  isOpen,
  onClose,
  isCheckedIn,
  onPunchToggle,
}) => {
  const { success } = useToast();
  const { user } = useAuth();
  const assignedMode: 'office' | 'wfh' | 'client_visit' =
    user?.workMode === 'wfh' ? 'wfh' : user?.workMode === 'remote' ? 'client_visit' : 'office';
  const [workMode, setWorkMode] = useState<'office' | 'wfh' | 'client_visit'>(assignedMode);
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [workingSeconds, setWorkingSeconds] = useState(4 * 3600 + 48 * 60 + 12); // ~4h 48m

  useEffect(() => {
    if (user?.workMode) {
      setWorkMode(user.workMode === 'wfh' ? 'wfh' : user.workMode === 'remote' ? 'client_visit' : 'office');
    }
  }, [user?.workMode]);

  useEffect(() => {
    let timer: any;
    if (isCheckedIn && isOpen) {
      timer = setInterval(() => {
        setWorkingSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isCheckedIn, isOpen]);

  const hours = Math.floor(workingSeconds / 3600);
  const minutes = Math.floor((workingSeconds % 3600) / 60);
  const seconds = workingSeconds % 60;
  const timerDisplay = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(
    seconds
  ).padStart(2, '0')}`;

  const handleAction = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      const newStatus = !isCheckedIn;
      onPunchToggle(newStatus, workMode);
      if (newStatus) {
        success('Successfully punched in! Working timer started.');
      } else {
        success('Successfully punched out! Daily working hours recorded.');
      }
      onClose();
    }, 900);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isCheckedIn ? 'Daily Attendance Status' : 'Punch Attendance'}
      description="GPS Geofenced & Live Verified Attendance"
      size="md"
    >
      <div className="space-y-6">
        {/* Working Hours Live Counter */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white text-center shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Clock className="w-32 h-32" />
          </div>

          <div className="relative z-10">
            <span className="text-xs font-semibold tracking-wider uppercase text-indigo-300">
              {isCheckedIn ? 'Live Working Time' : 'Ready to Punch'}
            </span>
            <div className="text-4xl sm:text-5xl font-mono font-bold tracking-wider my-2">
              {isCheckedIn ? timerDisplay : '00:00:00'}
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>Shift: 09:30 AM – 06:30 PM (9.0 Hrs)</span>
            </div>
          </div>
        </div>

        {/* Work Mode Display (Auto-selected by HR) */}
        {!isCheckedIn && (
          <div className="p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/40 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                {workMode === 'wfh' ? (
                  <Home className="w-4 h-4" />
                ) : workMode === 'client_visit' ? (
                  <Briefcase className="w-4 h-4" />
                ) : (
                  <Building2 className="w-4 h-4" />
                )}
              </div>
              <div>
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
                  Assigned by HR
                </span>
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {workMode === 'wfh'
                    ? 'Work From Home'
                    : workMode === 'client_visit'
                    ? 'Remote / Field'
                    : 'Work From Office'}
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              Auto-Selected
            </span>
          </div>
        )}

        {/* Geofence & Location Card */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <MapPin className="w-4 h-4 text-emerald-500" />
              <span>Office Geofence Status</span>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              VERIFIED WITHIN 25m
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ASTPL Tower, Outer Ring Road, Bengaluru (Radius: 300m)
          </p>
        </div>

        {/* Live Selfie Verification */}
        {!isCheckedIn && (
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Live Selfie Verification
                </h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {selfieCaptured ? 'Selfie captured successfully' : 'Capture photo to verify identity'}
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant={selfieCaptured ? 'success' : 'outline'}
              size="sm"
              onClick={() => setSelfieCaptured(!selfieCaptured)}
            >
              {selfieCaptured ? 'Captured ✓' : 'Take Selfie'}
            </Button>
          </div>
        )}

        {/* Action Button */}
        <Button
          onClick={handleAction}
          variant={isCheckedIn ? 'danger' : 'primary'}
          size="lg"
          className="w-full text-base font-semibold py-3.5"
          isLoading={isVerifying}
        >
          {isCheckedIn ? 'Punch Out Now' : 'Punch In Now'}
        </Button>
      </div>
    </Modal>
  );
};
