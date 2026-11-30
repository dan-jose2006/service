import React, { useState } from 'react';
import {
  Search,
  Sun,
  Bell,
  Command,
} from 'lucide-react';

interface TopNavbarProps {
  backendConnected: boolean;
  inferenceMode?: string;
}

export const TopNavbar: React.FC<TopNavbarProps> = ({
  backendConnected,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="h-16 border-b border-[#1A2226] bg-[#0E1315] px-6 flex items-center justify-between z-20">
      {/* Left Brand Area */}
      <div className="flex items-center gap-3">
        {/* Leaf Logo */}
        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
          <svg
            className="w-5 h-5 text-emerald-400"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
        <div className="flex flex-col">
          <h1 className="text-sm font-bold text-[#F3F4F6] tracking-tight flex items-center gap-1.5">
            RiceGuard <span className="text-emerald-400">AI</span>
          </h1>
          <span className="text-[10px] text-[#6B7280] font-medium tracking-wide">
            Smart Fields. Healthier Harvest.
          </span>
        </div>
      </div>

      {/* Center Search Input with Command-K */}
      <div className="hidden md:flex items-center w-full max-w-md mx-6">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search fields, models, or reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-12 py-1.5 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs text-[#F3F4F6] placeholder-[#6B7280] focus:outline-none focus:border-emerald-500/70 transition-colors"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#1C262B] border border-[#2A373E] text-[10px] text-[#9CA3AF] font-mono">
            <span>⌘</span>
            <span>K</span>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* System Online Badge */}
        <div className="flex items-center gap-2 text-xs font-medium text-[#9CA3AF]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 animate-pulse" />
          <span className="text-[#E5E7EB] text-xs font-medium">System Online</span>
        </div>

        {/* Theme Toggle (Sun icon) */}
        <button
          className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#161F23] transition-colors"
          title="Light/Dark Mode"
        >
          <Sun className="w-4 h-4" />
        </button>

        {/* Notifications with Red Count Badge */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#161F23] transition-colors relative"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
              3
            </span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#141C1F] border border-[#263238] shadow-2xl p-4 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#222E34]">
                <h4 className="text-xs font-semibold text-[#F3F4F6]">Notifications</h4>
                <span className="text-[10px] text-emerald-400 font-medium">3 unread</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="p-2 rounded-lg bg-[#182226] border border-[#27353C]">
                  <p className="font-semibold text-[#F3F4F6]">Field A1 Weed Alert</p>
                  <p className="text-[11px] text-[#9CA3AF]">Parthenium weed detected with 97.2% confidence.</p>
                </div>
                <div className="p-2 rounded-lg bg-[#182226] border border-[#27353C]">
                  <p className="font-semibold text-[#F3F4F6]">Model Synchronized</p>
                  <p className="text-[11px] text-[#9CA3AF]">Active Model v2.4 initialized with 42 FPS throughput.</p>
                </div>
                <div className="p-2 rounded-lg bg-[#182226] border border-[#27353C]">
                  <p className="font-semibold text-[#F3F4F6]">Drone Survey Uploaded</p>
                  <p className="text-[11px] text-[#9CA3AF]">Paddy Field - A1 aerial telemetry processed.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Leaf Avatar */}
        <div className="w-8 h-8 rounded-full bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
      </div>
    </header>
  );
};
