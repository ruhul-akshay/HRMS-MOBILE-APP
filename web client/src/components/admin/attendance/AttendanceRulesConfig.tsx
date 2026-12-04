import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Camera,
  Fingerprint,
  ShieldAlert,
  Clock,
  Save,
  CheckCircle2,
  Sliders,
  Globe,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { AttendanceConfig } from '@/types';

interface AttendanceRulesConfigProps {
  initialConfig?: AttendanceConfig | null;
  onSave: (config: Partial<AttendanceConfig>) => Promise<void>;
  className?: string;
}

export const AttendanceRulesConfig: React.FC<AttendanceRulesConfigProps> = ({
  initialConfig,
  onSave,
  className = '',
}) => {
  const [simpleCheckInOut, setSimpleCheckInOut] = useState(initialConfig?.simpleCheckInOut || false);
  const [liveImage, setLiveImage] = useState(initialConfig?.liveImage !== false);
  const [location, setLocation] = useState(initialConfig?.location !== false);
  const [locationMatching, setLocationMatching] = useState(initialConfig?.locationMatching !== false);
  const [biometricSync, setBiometricSync] = useState(true);

  // Office Location
  const [lat, setLat] = useState(initialConfig?.officeLocation?.latitude?.toString() || '12.9716');
  const [lng, setLng] = useState(initialConfig?.officeLocation?.longitude?.toString() || '77.5946');
  const [radius, setRadius] = useState(initialConfig?.officeLocation?.radiusMeters?.toString() || '150');
  const [address, setAddress] = useState(
    initialConfig?.officeLocation?.address || '100 Feet Road, Indiranagar, Bangalore, Karnataka 560038'
  );

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (!initialConfig) return;
    setSimpleCheckInOut(Boolean(initialConfig.simpleCheckInOut));
    setLiveImage(initialConfig.liveImage !== false);
    setLocation(initialConfig.location !== false);
    setLocationMatching(initialConfig.locationMatching !== false);
    if (initialConfig.officeLocation) {
      if (initialConfig.officeLocation.latitude !== undefined) setLat(String(initialConfig.officeLocation.latitude));
      if (initialConfig.officeLocation.longitude !== undefined) setLng(String(initialConfig.officeLocation.longitude));
      if (initialConfig.officeLocation.radiusMeters !== undefined) setRadius(String(initialConfig.officeLocation.radiusMeters));
      if (initialConfig.officeLocation.address) setAddress(initialConfig.officeLocation.address);
    }
  }, [initialConfig]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await onSave({
        simpleCheckInOut,
        liveImage,
        location,
        locationMatching,
        officeLocation: {
          latitude: Number(lat) || 12.9716,
          longitude: Number(lng) || 77.5946,
          radiusMeters: Number(radius) || 150,
          address: address.trim(),
        },
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-6 ${className}`}>
      {savedSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Attendance geofence and verification rules updated successfully!</span>
        </div>
      )}

      {/* Geofence Perimeter Config */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Office Geofencing Perimeter
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Define the precise GPS coordinates and meter radius around the company headquarters.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Office HQ Physical Address
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Latitude (°N)
              </label>
              <input
                type="number"
                step="any"
                required
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Longitude (°E)
              </label>
              <input
                type="number"
                step="any"
                required
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Geofence Radius (Meters)
              </label>
              <input
                type="number"
                min={20}
                max={5000}
                required
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Verification Rule Toggles */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center">
            <Sliders className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Check-In Verification Rules
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
          Configure security requirements imposed during employee punch-in on web and mobile devices.
        </p>

        <div className="space-y-3.5 divide-y divide-slate-100 dark:divide-slate-800">
          <label className="flex items-center justify-between pt-2 cursor-pointer select-none">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Live Facial Selfie Verification
              </p>
              <p className="text-[11px] text-slate-500">
                Requires taking a live camera selfie at check-in to prevent proxy punches.
              </p>
            </div>
            <input
              type="checkbox"
              checked={liveImage}
              onChange={(e) => setLiveImage(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
            />
          </label>

          <label className="flex items-center justify-between pt-3.5 cursor-pointer select-none">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Enforce Strict Geofence Matching
              </p>
              <p className="text-[11px] text-slate-500">
                Reject check-in attempts outside the {radius}m radius unless WFH is approved.
              </p>
            </div>
            <input
              type="checkbox"
              checked={locationMatching}
              onChange={(e) => setLocationMatching(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
            />
          </label>

          <label className="flex items-center justify-between pt-3.5 cursor-pointer select-none">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                GPS Location Coordinate Logging
              </p>
              <p className="text-[11px] text-slate-500">
                Save latitude and longitude coordinates with every punch timestamp.
              </p>
            </div>
            <input
              type="checkbox"
              checked={location}
              onChange={(e) => setLocation(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
            />
          </label>

          <label className="flex items-center justify-between pt-3.5 cursor-pointer select-none">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Biometric Cloud Device Sync
              </p>
              <p className="text-[11px] text-slate-500">
                Ingest biometric scanner hardware logs directly into cloud attendance logs.
              </p>
            </div>
            <input
              type="checkbox"
              checked={biometricSync}
              onChange={(e) => setBiometricSync(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
            />
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          variant="primary"
          size="md"
          type="submit"
          disabled={saving}
          icon={<Save className="w-4 h-4" />}
          className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20"
        >
          {saving ? 'Saving Rules...' : 'Save Attendance Policy'}
        </Button>
      </div>
    </form>
  );
};
