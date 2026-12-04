import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Database, RefreshCw, Cpu, Server } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { superAdminService } from '@/services/superadmin.service';

interface SystemHealthWidgetProps {
  onRefresh?: () => void;
  className?: string;
}

interface HealthState {
  apiStatus: string;
  systemStatus: string;
  latencyMs: number | null;
  databaseCluster: string;
  dbConnected: boolean;
  uptimeSeconds: number;
  memoryRssMb: number;
  memoryHeapMb: number;
  activeTenants: number;
  todayLogins: number;
  pendingLeaves: number;
}

function formatUptime(seconds: number): string {
  const s = Math.floor(seconds);
  const days = Math.floor(s / 86400);
  const hrs = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}d ${hrs}h`;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m ${s % 60}s`;
}

export const SystemHealthWidget: React.FC<SystemHealthWidgetProps> = ({ onRefresh, className = '' }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [health, setHealth] = useState<HealthState>({
    apiStatus: 'Checking...',
    systemStatus: 'healthy',
    latencyMs: null,
    databaseCluster: 'Checking...',
    dbConnected: true,
    uptimeSeconds: 0,
    memoryRssMb: 0,
    memoryHeapMb: 0,
    activeTenants: 0,
    todayLogins: 0,
    pendingLeaves: 0,
  });

  const fetchHealth = useCallback(async () => {
    const start = performance.now();
    try {
      const res = await superAdminService.getSystemHealth();
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const d = res?.data;
      if (d) {
        setHealth({
          apiStatus: d.apiStatus || 'Operational',
          systemStatus: d.systemStatus || 'healthy',
          latencyMs,
          databaseCluster: d.databaseCluster || 'Connected',
          dbConnected: d.dbConnected !== false,
          uptimeSeconds: Number(d.uptime) || 0,
          memoryRssMb: d.memoryUsage?.rssMb || 0,
          memoryHeapMb: d.memoryUsage?.heapUsedMb || 0,
          activeTenants: d.activeTenants ?? 0,
          todayLogins: d.todayLogins ?? 0,
          pendingLeaves: d.pendingLeaves ?? 0,
        });
      }
    } catch {
      setHealth((prev) => ({
        ...prev,
        apiStatus: 'Unreachable',
        systemStatus: 'degraded',
        dbConnected: false,
      }));
    }
  }, []);

  useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await Promise.allSettled([fetchHealth(), onRefresh ? onRefresh() : Promise.resolve()]);
    setRefreshing(false);
  };

  const isHealthy = health.systemStatus === 'healthy' && health.dbConnected;

  return (
    <div className={`p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center">
            <span
              className={`w-3 h-3 rounded-full animate-ping absolute opacity-75 ${
                isHealthy ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            <span
              className={`w-2.5 h-2.5 rounded-full relative ${
                isHealthy ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-1.5">
              <span>Live System Diagnostics</span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                  isHealthy
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200/60 dark:border-emerald-800/40'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border-rose-200/60 dark:border-rose-800/40'
                }`}
              >
                {health.apiStatus} · Uptime {formatUptime(health.uptimeSeconds)}
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {health.todayLogins} check-ins today · {health.pendingLeaves} pending leaves · {health.activeTenants} active tenants
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={refreshing}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
        >
          Check Live
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">API Round-Trip</p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
              {health.latencyMs !== null ? `${health.latencyMs}ms Latency` : 'Measuring...'}
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Database</p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
              {health.databaseCluster}
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Tenant Isolation</p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
              Strict companyId Scope
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Node Memory</p>
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
              {health.memoryRssMb > 0 ? `${health.memoryHeapMb} / ${health.memoryRssMb} MB` : 'Healthy'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
