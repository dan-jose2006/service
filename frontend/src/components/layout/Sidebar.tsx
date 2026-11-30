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
  ChevronRight,
  ArrowRight,
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isCollapsed }) => {
  const navItems = [
    { name: 'Overview', path: '/', icon: Home },
    { name: 'Live Detection', path: '/live', icon: Camera },
    { name: 'Image Analysis', path: '/detection', icon: ImageIcon },
    { name: 'Drone Monitoring', path: '/video', icon: Send },
    { name: 'Field Intelligence', path: '/batch', icon: MapPin },
    { name: 'Weed Classification', path: '/detection', icon: Sparkles },
    { name: 'Model Management', path: '/model', icon: Box },
    { name: 'Dataset Management', path: '/batch', icon: Database },
    { name: 'Performance Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Detection History', path: '/history', icon: Clock },
    { name: 'System Logs', path: '/system', icon: FileText },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <aside
      className={`relative flex flex-col h-screen border-r border-[#1A2226] bg-[#0E1315] select-none ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
      style={{ width: isCollapsed ? 80 : 256, minWidth: isCollapsed ? 80 : 256 }}
    >
      {/* Brand area inside sidebar */}
      <div className="flex items-center gap-3 h-16 px-5 border-b border-[#1A2226]">
        <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-emerald-400" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
          </svg>
        </div>
        {!isCollapsed && (
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight text-[#F3F4F6] flex items-center gap-1">
              RiceGuard <span className="text-emerald-400">AI</span>
            </span>
            <span className="text-[10px] text-[#6B7280]">Smart Fields. Healthier Harvest.</span>
          </div>
        )}
      </div>

      {/* Navigation List */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-gradient-to-r from-emerald-950/80 to-emerald-900/40 text-emerald-300 border border-emerald-800/60 shadow-sm shadow-emerald-950/50 font-semibold'
                  : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#141C1F]'
              } ${isCollapsed ? 'justify-center' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-emerald-400' : 'text-[#6B7280] group-hover:text-[#9CA3AF]'
                  }`}
                  style={{ width: 16, height: 16 }}
                />
                {!isCollapsed && <span>{item.name}</span>}

                {isCollapsed && (
                  <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#1A2328] text-[#F3F4F6] text-xs rounded-md shadow-xl border border-[#2D3C43] opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50">
                    {item.name}
                  </div>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Promo Card: "Smarter Farming with AI" */}
      {!isCollapsed && (
        <div className="p-3">
          <div className="relative p-3.5 rounded-xl bg-gradient-to-br from-[#12241A] to-[#0D1812] border border-emerald-800/40 overflow-hidden shadow-lg">
            <div className="absolute right-0 bottom-0 w-24 h-full pointer-events-none opacity-45 mix-blend-screen overflow-hidden">
              <img
                src="/real_assets/promo_plant.jpg"
                alt="Agricultural plant"
                className="w-full h-full object-cover object-right"
              />
            </div>
            <h5 className="text-xs font-bold text-[#F3F4F6] leading-tight">
              Smarter Farming<br />with AI
            </h5>
            <span className="text-[10px] text-emerald-400 font-mono block mt-0.5 mb-2">
              RiceGuard AI v2.0
            </span>
            <button className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors">
              <span>Learn More</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* User Profile Strip: Dan Abraham Jose */}
      <div className="p-3 border-t border-[#1A2226] bg-[#0E1315]">
        {!isCollapsed ? (
          <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-[#141C1F] transition-colors cursor-pointer">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#1A252C] border border-[#2A3B46] text-[#E5E7EB] text-xs font-bold flex items-center justify-center shrink-0">
                DJ
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-[#F3F4F6] block truncate">
                  Dan Abraham Jose
                </span>
                <span className="text-[10px] text-[#6B7280] block truncate">
                  Administrator
                </span>
              </div>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
          </div>
        ) : (
          <div className="flex justify-center p-1">
            <div className="w-8 h-8 rounded-full bg-[#1A252C] border border-[#2A3B46] text-[#E5E7EB] text-xs font-bold flex items-center justify-center">
              DJ
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
