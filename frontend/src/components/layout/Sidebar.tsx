import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Camera,
  Image as ImageIcon,
  Send,
  MapPin,
  Sparkles,
  Box,
  Database,
  BarChart3,
  Clock,
  FileText,
  Settings,
  ArrowRight,
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

type NavItem = {
  name: string;
  path: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
};

const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Field Operations',
    items: [
      { name: 'Overview', path: '/', icon: Home },
      { name: 'Image Analysis', path: '/detection', icon: ImageIcon },
      { name: 'Live Detection', path: '/live', icon: Camera },
      { name: 'Drone Monitoring', path: '/video', icon: Send },
    ],
  },
  {
    label: 'Agronomy & Data',
    items: [
      { name: 'Weed Classification', path: '/classification', icon: Sparkles },
      { name: 'Field Intelligence', path: '/batch', icon: MapPin },
      { name: 'Dataset Management', path: '/datasets', icon: Database },
    ],
  },
  {
    label: 'System & Telemetry',
    items: [
      { name: 'Model Management', path: '/model', icon: Box },
      { name: 'Performance Analytics', path: '/analytics', icon: BarChart3 },
      { name: 'Detection History', path: '/history', icon: Clock },
      { name: 'System Logs', path: '/system', icon: FileText },
      { name: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ isCollapsed }) => {
  return (
    <aside
      className={`relative flex flex-col h-screen border-r border-slate-200/80 bg-white/95 backdrop-blur-md select-none ${
        isCollapsed ? 'w-20' : 'w-[264px]'
      }`}
      style={{ width: isCollapsed ? 80 : 264, minWidth: isCollapsed ? 80 : 264 }}
    >
      {/* Brand area inside sidebar */}
      <div className="flex items-center gap-3 h-16 px-4 border-b border-slate-200/80">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 shadow-[0_3px_10px_-3px_rgba(5,150,105,0.7)] flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
        {!isCollapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-[13px] font-bold tracking-tight text-slate-900 flex items-center gap-1">
              RiceGuard <span className="text-emerald-600">AI</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium tracking-wide truncate">
              Precision Ag Command
            </span>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-2.5 py-3 overflow-y-auto">
        {NAV_SECTIONS.map((section, sIdx) => (
          <div key={section.label} className={sIdx === 0 ? '' : 'mt-4'}>
            {!isCollapsed ? (
              <div className="flex items-center gap-2 px-2.5 pb-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {section.label}
                </span>
                <span className="flex-1 h-px bg-slate-200/80" />
              </div>
            ) : (
              sIdx > 0 && <div className="mx-2 mb-2 h-px bg-slate-200/80" />
            )}

            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2.5 pl-3 pr-3 py-[7px] rounded-r-lg border-l-[3px] text-[12.5px] transition-all duration-200 ${
                      isActive
                        ? 'border-emerald-600 bg-emerald-50/80 text-emerald-900 font-semibold shadow-[inset_0_0_0_1px_rgba(5,150,105,0.10)]'
                        : 'border-transparent text-slate-500 font-medium hover:bg-slate-50 hover:text-slate-900 hover:border-slate-200'
                    } ${isCollapsed ? 'justify-center pl-2 pr-2 rounded-lg border-l-0' : ''}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        className={`w-4 h-4 shrink-0 transition-all duration-200 group-hover:scale-110 group-hover:-rotate-3 ${
                          isActive
                            ? 'text-emerald-600'
                            : 'text-slate-400 group-hover:text-emerald-600'
                        }`}
                        style={{ width: 16, height: 16 }}
                      />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}

                      {!isCollapsed && isActive && (
                        <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.15)]" />
                      )}

                      {isCollapsed && (
                        <div className="absolute left-full ml-2 px-2.5 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                          {item.name}
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Promo Card */}
      {!isCollapsed && (
        <div className="p-2.5">
          <div className="relative p-3.5 rounded-xl bg-white/95 border border-emerald-200/70 overflow-hidden shadow-[0_2px_12px_-4px_rgba(15,23,42,0.08)]">
            <div className="absolute right-0 bottom-0 w-24 h-full pointer-events-none opacity-20 overflow-hidden">
              <img
                src="/real_assets/promo_plant.jpg"
                alt="Agricultural plant"
                className="w-full h-full object-cover object-right"
              />
            </div>
            <h5 className="text-[11.5px] font-bold text-slate-900 leading-tight tracking-tight">
              Smarter Farming<br />with AI
            </h5>
            <span className="text-[10px] text-emerald-700 font-mono block mt-1 mb-2">
              RiceGuard AI v2.0
            </span>
            <button className="relative px-3 py-1 rounded-lg bg-gradient-to-b from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-all shadow-sm shadow-emerald-600/30">
              <span>Learn More</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* User Profile Strip */}
      <div className="p-2.5 border-t border-slate-200/80 bg-white">
        {!isCollapsed ? (
          <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-800 to-slate-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm">
                DJ
              </div>
              <div className="min-w-0">
                <span className="text-[12px] font-semibold text-slate-900 block truncate">
                  Dan Abraham Jose
                </span>
                <span className="text-[10px] text-slate-400 block truncate">
                  Administrator
                </span>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
          </div>
        ) : (
          <div className="flex justify-center p-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-800 to-slate-600 text-white text-[11px] font-bold flex items-center justify-center">
              DJ
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
