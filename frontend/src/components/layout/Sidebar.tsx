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
      className={`relative flex flex-col h-[calc(100vh-1.5rem)] m-3 mr-0 rounded-[28px] liquid-glass-nav select-none transition-all duration-300 shrink-0 ${
        isCollapsed ? 'w-20' : 'w-[258px]'
      }`}
      style={{ width: isCollapsed ? 80 : 258, minWidth: isCollapsed ? 80 : 258 }}
    >
      {/* Brand area inside floating dock */}
      <div className="flex items-center gap-3 h-16 px-4 border-b border-white/60">
        <div className="w-9 h-9 rounded-[14px] bg-gradient-to-br from-[#00A86B] to-[#34C759] shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_4px_12px_rgba(0,168,107,0.3)] flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
        {!isCollapsed && (
          <div className="flex flex-col min-w-0">
            <span className="text-[14px] font-semibold tracking-[-0.025em] text-[#1d1d1f] flex items-center gap-1">
              RiceGuard <span className="text-[#0066cc]">AI</span>
            </span>
            <span className="text-[11px] text-[#1d1d1f]/60 font-medium truncate">
              Precision Ag Command
            </span>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-2.5 overflow-y-auto">
        {NAV_SECTIONS.map((section, sIdx) => (
          <div key={section.label} className={sIdx === 0 ? '' : 'mt-3.5'}>
            {!isCollapsed ? (
              <div className="px-2.5 pb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1d1d1f]/50">
                  {section.label}
                </span>
              </div>
            ) : (
              sIdx > 0 && <div className="mx-2 mb-1.5 h-px bg-white/60" />
            )}

            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-2.5 px-3 py-1.5 text-[12.5px] transition-all duration-200 ${
                      isActive
                        ? 'bg-white/85 shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_4px_12px_rgba(0,102,204,0.12)] text-[#0066cc] font-semibold rounded-xl'
                        : 'text-[#1d1d1f]/75 font-medium rounded-xl hover:bg-white/50 hover:text-[#1d1d1f]'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isActive
                            ? 'text-[#0066cc]'
                            : 'text-[#1d1d1f]/55 group-hover:text-[#1d1d1f]'
                        }`}
                        style={{ width: 16, height: 16 }}
                      />
                      {!isCollapsed && <span className="truncate">{item.name}</span>}

                      {isCollapsed && (
                        <div className="absolute left-full ml-2.5 px-2.5 py-1 bg-[#1d1d1f]/90 backdrop-blur-xl text-white text-[11px] font-medium rounded-xl shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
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
        <div className="px-3 pb-2">
          <div className="relative p-3 rounded-[18px] bg-white/60 backdrop-blur-xl border border-white/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.95)] overflow-hidden">
            <div className="absolute right-0 bottom-0 w-20 h-full pointer-events-none opacity-15 overflow-hidden">
              <img
                src="/real_assets/promo_plant.jpg"
                alt="Agricultural plant"
                className="w-full h-full object-cover object-right"
              />
            </div>
            <h5 className="text-[12px] font-semibold text-[#1d1d1f] leading-snug tracking-[-0.02em]">
              Smarter Farming with AI
            </h5>
            <span className="text-[10px] text-[#0066cc] font-mono tabular-nums block mt-0.5 mb-2 font-medium">
              RiceGuard AI v2.0
            </span>
            <button className="relative px-3 py-1 text-[11px] font-medium flex items-center gap-1.5 liquid-glass-cta active:scale-[0.96]">
              <span>Learn More</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* User Profile Strip */}
      <div className="p-3 border-t border-white/60">
        {!isCollapsed ? (
          <div className="flex items-center justify-between p-2 rounded-2xl hover:bg-white/50 transition-colors cursor-pointer">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#1d1d1f] text-white text-[11px] font-semibold flex items-center justify-center shrink-0 shadow-sm">
                DJ
              </div>
              <div className="min-w-0">
                <span className="text-[12.5px] font-semibold text-[#1d1d1f] block truncate tracking-[-0.01em]">
                  Dan Abraham Jose
                </span>
                <span className="text-[10.5px] text-[#1d1d1f]/60 block truncate">
                  Administrator
                </span>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#1d1d1f]/50 shrink-0" />
          </div>
        ) : (
          <div className="flex justify-center p-1">
            <div className="w-8 h-8 rounded-full bg-[#1d1d1f] text-white text-[11px] font-semibold flex items-center justify-center">
              DJ
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
