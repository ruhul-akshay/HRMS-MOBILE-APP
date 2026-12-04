import React, { useState, useEffect } from 'react';
import { MapPin, Sliders, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { AttendanceRulesConfig } from '@/components/admin/attendance/AttendanceRulesConfig';
import { adminAttendanceService } from '@/services/admin.service';
import type { AttendanceConfig } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const AdminAttendanceRulesPage: React.FC = () => {
  const [config, setConfig] = useState<AttendanceConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const { success } = useToast();

  const fetchConfig = async () => {
    try {
      setLoading(true);
      const res = await adminAttendanceService.getConfig();
      if (res?.data) {
        setConfig(res.data);
      }
    } catch {
      // Use fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSaveConfig = async (newConfig: Partial<AttendanceConfig>) => {
    await adminAttendanceService.updateConfig(newConfig);
    success('Geofencing rules & attendance policies updated.');
    await fetchConfig();
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-1">
          <MapPin className="w-3.5 h-3.5" />
          <span>Geofence & Security Parameters</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Attendance Rules & Geo-Fencing
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure office GPS perimeter, live selfie authentication, and device check-in restrictions.
        </p>
      </div>

      <AttendanceRulesConfig
        initialConfig={config}
        onSave={handleSaveConfig}
      />
    </div>
  );
};
