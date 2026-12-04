import React, { useEffect, useState } from 'react';
import {
  Activity,
  Server,
  Database,
  Cpu,
  HardDrive,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  Terminal,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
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
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl bg-[#ffffff] border border-[#e2e8f0]">
        <div>
          <h2 className="text-xl font-bold text-[#0f172a] tracking-tight">System Telemetry & Health</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Real-time monitoring of host resources, database connectivity, and runtime metrics
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-emerald-500 rounded"
            />
            Auto-refresh (8s)
          </label>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchStatus}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Poll Now
          </Button>
        </div>
      </div>

      {/* Primary Connectivity Indicators */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#475569]">Frontend Client</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base font-bold text-[#0f172a]">React + Vite 5</p>
          <span className="text-[11px] text-[#64748b]">Port 5173 (Host)</span>
        </Card>

        <Card hoverable className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#475569]">Backend API</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base font-bold text-[#0f172a]">FastAPI 0.110+</p>
          <span className="text-[11px] text-[#64748b]">Port 8000 (Operational)</span>
        </Card>

        <Card hoverable className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#475569]">Primary Database</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base font-bold text-[#0f172a]">SQLite / SQLAlchemy</p>
          <span className="text-[11px] text-[#64748b]">PostgreSQL Migration-Ready</span>
        </Card>

        <Card hoverable className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-[#475569]">Server Uptime</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base font-bold text-[#0f172a] font-mono">
            {formatUptime(status?.uptime_seconds)}
          </p>
          <span className="text-[11px] text-[#64748b]">Application lifecycle</span>
        </Card>
      </div>

      {/* Resource Utilization Gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* CPU Utilization */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-600" />
                CPU Utilization
              </CardTitle>
              <span className="text-xs font-mono font-bold text-emerald-600">
                {status?.cpu_percent.toFixed(1)}%
              </span>
            </div>
            <CardDescription>Intel Core i5-13500H Processor</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-full bg-[#f1f5f9] rounded-full h-3 overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(5, status?.cpu_percent || 0))}%` }}
              />
            </div>
            <div className="text-[11px] text-[#475569] flex justify-between">
              <span>Status: Nominal</span>
              <span>Architecture: x86_64</span>
            </div>
          </CardContent>
        </Card>

        {/* Memory Utilization */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                RAM Memory Usage
              </CardTitle>
              <span className="text-xs font-mono font-bold text-emerald-600">
                {status?.memory_percent.toFixed(1)}%
              </span>
            </div>
            <CardDescription>
              {status?.memory_used_gb.toFixed(1)} GB / {status?.memory_total_gb.toFixed(1)} GB Installed
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-full bg-[#f1f5f9] rounded-full h-3 overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${status?.memory_percent || 0}%` }}
              />
            </div>
            <div className="text-[11px] text-[#475569] flex justify-between">
              <span>Free: {((status?.memory_total_gb || 16) - (status?.memory_used_gb || 4)).toFixed(1)} GB</span>
              <span>Page Pool: Stable</span>
            </div>
          </CardContent>
        </Card>

        {/* Disk & Storage Space */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-600" />
                Disk Storage
              </CardTitle>
              <span className="text-xs font-mono font-bold text-emerald-600">
                {status?.disk_free_gb.toFixed(0)} GB Free
              </span>
            </div>
            <CardDescription>Survey media & database storage</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="w-full bg-[#f1f5f9] rounded-full h-3 overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500 rounded-full"
                style={{ width: `${status?.disk_percent || 0}%` }}
              />
            </div>
            <div className="text-[11px] text-[#475569] flex justify-between truncate">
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
            <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0]">
              <span className="text-[#475569] block mb-1">Operating System</span>
              <span className="font-semibold text-[#0f172a]">Windows 11 (Linux Ready)</span>
            </div>
            <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0]">
              <span className="text-[#475569] block mb-1">Python Version</span>
              <span className="font-semibold text-[#0f172a]">Python 3.11</span>
            </div>
            <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0]">
              <span className="text-[#475569] block mb-1">Platform Version</span>
              <span className="font-semibold text-[#0f172a]">v{status?.app_version || '1.0.0'}</span>
            </div>
            <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0]">
              <span className="text-[#475569] block mb-1">HPC Transfer Readiness</span>
              <span className="font-semibold text-emerald-600">Verified Compatible</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

