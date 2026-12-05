import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Search,
  Sun,
  Moon,
  Bell,
  ChevronRight,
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
    <header className="sticky top-0 mx-4 sm:mx-6 mt-3 mb-2 h-16 rounded-[24px] liquid-glass-nav px-5 flex items-center justify-between gap-4 z-20 shrink-0">
      {/* Breadcrumb / Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="hidden sm:flex items-center gap-1 text-[11px] font-medium text-[#1d1d1f]/55 shrink-0">
          <span>RiceGuard</span>
          <ChevronRight className="w-3.5 h-3.5 text-[#1d1d1f]/40" />
        </div>
        <div className="min-w-0">
          <h1 className="text-[15px] font-semibold text-[#1d1d1f] tracking-[-0.025em] leading-tight truncate">
            {meta.title}
          </h1>
          <span className="text-[11px] text-[#1d1d1f]/60 font-normal block truncate">
            {meta.subtitle}
          </span>
        </div>
      </div>

      {/* Center Spotlight-style Liquid Search Pill */}
      <div className="hidden md:flex items-center w-full max-w-sm">
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 text-[#1d1d1f]/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search fields, models, or reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-14 py-1.5 rounded-full bg-white/60 border border-white/80 text-xs text-[#1d1d1f] placeholder-[#1d1d1f]/45 shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)] focus:outline-none focus:bg-white/90 focus:border-[#0071E3]/40 focus:ring-4 focus:ring-[#0071E3]/10 transition-all"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-white/85 border border-white text-[10px] text-[#1d1d1f]/60 font-mono shadow-sm">
            <span>⌘</span>
            <span>K</span>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Dynamic Island Telemetry Capsule */}
        <div className="flex items-center gap-2 bg-[#1d1d1f]/85 backdrop-blur-xl text-white rounded-full px-4 py-1.5 border border-white/20 shadow-lg text-xs font-medium">
          <span className="relative flex w-2 h-2">
            <span
              className={`absolute inline-flex w-full h-full rounded-full ${
                backendConnected ? 'bg-[#34C759] opacity-75 animate-ping' : 'bg-[#FF9F0A]'
              }`}
            />
            <span
              className={`relative inline-flex w-2 h-2 rounded-full ${
                backendConnected
                  ? 'bg-[#34C759] shadow-[0_0_8px_#34C759]'
                  : 'bg-[#FF9F0A]'
              }`}
            />
          </span>
          <span className="whitespace-nowrap tracking-[-0.01em]">
            {backendConnected ? 'System Online' : 'Reconnecting'}
          </span>
          <span className="text-white/35">·</span>
          <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-white/90">
            YOLOv8s-50K
          </span>
          {inferenceMode && (
            <span className="hidden xl:inline text-[10px] uppercase font-mono tabular-nums text-[#34C759] bg-white/10 rounded-full px-2 py-0.5 ml-0.5">
              {inferenceMode}
            </span>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-full flex items-center justify-center liquid-glass-pill text-[#1d1d1f]/70 hover:text-[#1d1d1f]"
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
            className="w-8 h-8 rounded-full flex items-center justify-center liquid-glass-pill text-[#1d1d1f]/70 hover:text-[#1d1d1f] relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#FF3B30] text-white text-[9px] font-semibold flex items-center justify-center ring-2 ring-white tabular-nums">
              3
            </span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 rounded-[24px] liquid-glass-panel p-4 z-50 shadow-[0_24px_60px_rgba(0,0,0,0.18)]">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/60">
                <h4 className="text-[13px] font-semibold text-[#1d1d1f] tracking-[-0.02em]">
                  Notifications
                </h4>
                <span className="text-[11px] text-[#0066cc] font-medium bg-[#0071E3]/10 rounded-full px-2.5 py-0.5">
                  3 unread
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-2xl bg-white/65 border border-white/80">
                  <p className="font-semibold text-[#1d1d1f]">Field A1 Weed Alert</p>
                  <p className="text-[11px] text-[#1d1d1f]/60 mt-0.5">
                    Parthenium weed detected with 97.2% confidence.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/65 border border-white/80">
                  <p className="font-semibold text-[#1d1d1f]">Model Synchronized</p>
                  <p className="text-[11px] text-[#1d1d1f]/60 mt-0.5">
                    Active Model v2.4 initialized with 42 FPS throughput.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-white/65 border border-white/80">
                  <p className="font-semibold text-[#1d1d1f]">Drone Survey Uploaded</p>
                  <p className="text-[11px] text-[#1d1d1f]/60 mt-0.5">
                    Paddy Field - A1 aerial telemetry processed.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00A86B] to-[#34C759] flex items-center justify-center text-white shrink-0 shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_2px_8px_rgba(0,168,107,0.3)]">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
      </div>
    </header>
  );
};
