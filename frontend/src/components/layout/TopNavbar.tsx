import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Search,
  Sun,
  Moon,
  Bell,
  ChevronRight,
  Cpu,
} from 'lucide-react';
import { applyTheme, getStoredTheme, Theme } from '../../theme';

interface TopNavbarProps {
  backendConnected: boolean;
  inferenceMode?: string;
}

const WORKSPACE_META: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Overview', subtitle: 'Field Operations · Command Deck' },
  '/detection': { title: 'Image Analysis', subtitle: 'Field Operations · Pinpointed Workspace' },
  '/classification': { title: 'Weed Classification', subtitle: 'Agronomy & Data · Botanical Taxonomy' },
  '/live': { title: 'Live Detection', subtitle: 'Field Operations · Camera Uplink' },
  '/video': { title: 'Drone Monitoring', subtitle: 'Field Operations · UAV Video Telemetry' },
  '/batch': { title: 'Field Intelligence', subtitle: 'Agronomy & Data · Field Survey Sessions' },
  '/datasets': { title: 'Dataset Management', subtitle: 'Agronomy & Data · Corpus Registry' },
  '/model': { title: 'Model Management', subtitle: 'System & Telemetry · Inference Runtime' },
  '/analytics': { title: 'Performance Analytics', subtitle: 'System & Telemetry · Detection Metrics' },
  '/history': { title: 'Detection History', subtitle: 'System & Telemetry · Audit Ledger' },
  '/system': { title: 'System Logs', subtitle: 'System & Telemetry · Diagnostics' },
  '/settings': { title: 'Settings', subtitle: 'System & Telemetry · Configuration' },
};

export const TopNavbar: React.FC<TopNavbarProps> = ({
  backendConnected,
  inferenceMode,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => getStoredTheme());
  const { pathname } = useLocation();

  const toggleTheme = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
  };

  const meta = WORKSPACE_META[pathname] || {
    title: 'Workspace',
    subtitle: 'Precision Ag Command Center',
  };

  return (
    <header className="h-16 border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-5 flex items-center justify-between gap-4 z-20">
      {/* Breadcrumb / Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
          <span>RiceGuard</span>
          <ChevronRight className="w-3 h-3 text-slate-300" />
        </div>
        <div className="min-w-0">
          <h1 className="text-[13.5px] font-bold text-slate-900 tracking-tight leading-tight truncate">
            {meta.title}
          </h1>
          <span className="text-[10px] text-slate-400 font-medium tracking-wide block truncate">
            {meta.subtitle}
          </span>
        </div>
      </div>

      {/* Center Search Input with Command-K */}
      <div className="hidden md:flex items-center w-full max-w-sm">
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search fields, models, or reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-14 py-[7px] rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500/60 focus:ring-2 focus:ring-emerald-500/15 transition-all"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-400 font-mono shadow-sm">
            <span>⌘</span>
            <span>K</span>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Hardware / Model Pill */}
        <div className="hidden lg:flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.5)]">
          <span className="relative flex w-2 h-2">
            <span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
            <span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-400" />
          </span>
          <Cpu className="w-3 h-3 text-emerald-400" />
          <span className="text-[10.5px] font-mono font-medium text-emerald-300 tracking-tight">
            YOLOv8s-50K ONNX
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-[10.5px] font-mono font-semibold text-white/90 tracking-tight">
            &lt;300ms
          </span>
        </div>

        {/* System Online Badge */}
        <div className="flex items-center gap-2 pl-2.5 pr-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80">
          <span className="relative flex w-1.5 h-1.5">
            <span
              className={`absolute inline-flex w-full h-full rounded-full ${
                backendConnected ? 'bg-emerald-500 opacity-75 animate-ping' : 'bg-amber-500'
              }`}
            />
            <span
              className={`relative inline-flex w-1.5 h-1.5 rounded-full ${
                backendConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
          </span>
          <span className="text-[10.5px] font-semibold text-emerald-800 whitespace-nowrap">
            {backendConnected ? 'System Online' : 'Reconnecting'}
          </span>
          {inferenceMode && (
            <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-600/80 border-l border-emerald-200 pl-2 font-mono">
              {inferenceMode}
            </span>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={theme === 'dark'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-red-500 text-white text-[8px] font-bold flex items-center justify-center ring-2 ring-white">
              3
            </span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white border border-slate-200 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.35)] p-4 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200/80">
                <h4 className="text-xs font-semibold text-slate-900 tracking-tight">Notifications</h4>
                <span className="text-[10px] text-emerald-700 font-semibold">3 unread</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <p className="font-semibold text-slate-900">Field A1 Weed Alert</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Parthenium weed detected with 97.2% confidence.</p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <p className="font-semibold text-slate-900">Model Synchronized</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Active Model v2.4 initialized with 42 FPS throughput.</p>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
                  <p className="font-semibold text-slate-900">Drone Survey Uploaded</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Paddy Field - A1 aerial telemetry processed.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-600 to-teal-600 border border-emerald-700/30 flex items-center justify-center text-white shrink-0 shadow-sm">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
      </div>
    </header>
  );
};
