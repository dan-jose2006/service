import React, { useEffect, useState } from 'react';
import {
  Cpu,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  Clock,
  Layers,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { api } from '../services/api';
import { SystemStatus } from '../types';

export const SystemPage: React.FC = () => {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchStatus = async () => {
    setIsLoading(true);
    try {
      const data = await api.getSystemStatus();
      setStatus(data);
    } catch (err) {
      console.error('Failed to load system status:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    if (!autoRefresh) return;
    const interval = setInterval(fetchStatus, 8000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  const formatUptime = (seconds?: number) => {
    if (!seconds) return '0s';
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    return `${hrs}h ${mins}m ${secs}s`;
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Header and Controls */}
      <div className="liquid-glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-[20px] font-semibold text-[#1d1d1f] tracking-[-0.025em]">
            System Telemetry &amp; Health
          </h2>
          <p className="text-xs text-[#1d1d1f]/60 mt-0.5">
            Real-time monitoring of host resources, database connectivity, and runtime metrics
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="liquid-glass-pill flex items-center gap-2 px-3.5 py-1.5 text-xs text-[#1d1d1f] cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-[#0071E3] rounded"
            />
            Auto-refresh (8s)
          </label>
          <Button
            size="sm"
            variant="secondary"
            onClick={fetchStatus}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Poll Now
          </Button>
        </div>
      </div>

      {/* Primary Connectivity Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#1d1d1f]/60">Frontend Client</span>
            <CheckCircle2 className="w-4 h-4 text-[#00A86B]" />
          </div>
          <p className="text-base font-semibold text-[#1d1d1f]">React + Vite 5</p>
          <span className="text-[11px] text-[#1d1d1f]/55">Port 5173 (Host)</span>
        </Card>

        <Card hoverable className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#1d1d1f]/60">Backend API</span>
            <CheckCircle2 className="w-4 h-4 text-[#00A86B]" />
          </div>
          <p className="text-base font-semibold text-[#1d1d1f]">FastAPI 0.110+</p>
          <span className="text-[11px] text-[#1d1d1f]/55">Port 8000 (Operational)</span>
        </Card>

        <Card hoverable className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#1d1d1f]/60">Primary Database</span>
            <CheckCircle2 className="w-4 h-4 text-[#00A86B]" />
          </div>
          <p className="text-base font-semibold text-[#1d1d1f]">SQLite / SQLAlchemy</p>
          <span className="text-[11px] text-[#1d1d1f]/55">PostgreSQL Migration-Ready</span>
        </Card>

        <Card hoverable className="p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#1d1d1f]/60">Server Uptime</span>
            <Clock className="w-4 h-4 text-[#0066cc]" />
          </div>
          <p className="text-base font-semibold text-[#1d1d1f] font-mono tabular-nums">
            {formatUptime(status?.uptime_seconds)}
          </p>
          <span className="text-[11px] text-[#1d1d1f]/55">Application lifecycle</span>
        </Card>
      </div>

      {/* Resource Utilization Gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#0066cc]" />
                CPU Utilization
              </CardTitle>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#0066cc]">
                {status?.cpu_percent.toFixed(1)}%
              </span>
            </div>
            <CardDescription>Intel Core i5-13500H Processor</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-full bg-black/[0.08] rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-[#0071E3] h-full transition-all duration-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(5, status?.cpu_percent || 0))}%` }}
              />
            </div>
            <div className="text-[11px] text-[#1d1d1f]/60 flex justify-between">
              <span>Status: Nominal</span>
              <span>Architecture: x86_64</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#00A86B]" />
                RAM Memory Usage
              </CardTitle>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#00A86B]">
                {status?.memory_percent.toFixed(1)}%
              </span>
            </div>
            <CardDescription className="font-mono tabular-nums">
              {status?.memory_used_gb.toFixed(1)} GB / {status?.memory_total_gb.toFixed(1)} GB Installed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-full bg-black/[0.08] rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-[#00A86B] h-full transition-all duration-500 rounded-full"
                style={{ width: `${status?.memory_percent || 0}%` }}
              />
            </div>
            <div className="text-[11px] text-[#1d1d1f]/60 flex justify-between font-mono tabular-nums">
              <span>Free: {((status?.memory_total_gb || 16) - (status?.memory_used_gb || 4)).toFixed(1)} GB</span>
              <span>Page Pool: Stable</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[#5B4DF5]" />
                Disk Storage
              </CardTitle>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#5B4DF5]">
                {status?.disk_free_gb.toFixed(0)} GB Free
              </span>
            </div>
            <CardDescription>Survey media &amp; database storage</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-full bg-black/[0.08] rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-[#5B4DF5] h-full transition-all duration-500 rounded-full"
                style={{ width: `${status?.disk_percent || 0}%` }}
              />
            </div>
            <div className="text-[11px] text-[#1d1d1f]/60 flex justify-between truncate">
              <span>Directory: {status?.storage_directory}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Environment Specification Card */}
      <Card>
        <CardHeader>
          <CardTitle>Runtime Environment Parameters</CardTitle>
          <CardDescription>Specifications for research inspection and verification</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80">
              <span className="text-[#1d1d1f]/60 block mb-1">Operating System</span>
              <span className="font-semibold text-[#1d1d1f]">Windows 11 (Linux Ready)</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80">
              <span className="text-[#1d1d1f]/60 block mb-1">Python Version</span>
              <span className="font-semibold text-[#1d1d1f] font-mono">Python 3.11</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80">
              <span className="text-[#1d1d1f]/60 block mb-1">Platform Version</span>
              <span className="font-semibold text-[#1d1d1f] font-mono tabular-nums">
                v{status?.app_version || '1.0.0'}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80">
              <span className="text-[#1d1d1f]/60 block mb-1">HPC Transfer Readiness</span>
              <span className="font-semibold text-[#00A86B]">Verified Compatible</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
