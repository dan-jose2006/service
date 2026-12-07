import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Image as ImageIcon,
  Sprout,
  Crosshair,
  Box,
  Zap,
  Radio,
  MapPin,
  ChevronDown,
  Maximize2,
  Camera,
  Layers,
  Database,
  ArrowUpRight,
  Send,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { api } from '../services/api';
import {
  getPersistedDetectionHistory,
  mergeAndDeduplicateHistory,
} from '../utils/storagePersistence';

type DetBox = {
  id: string;
  label: string;
  conf: number;
  isWeed: boolean;
  top: number;
  left: number;
  width: number;
  height: number;
};

const DETECTION_KEYFRAMES: DetBox[][] = [
  [
    { id: 'w1', label: 'Weed',           conf: 97.2, isWeed: true,  top: 22, left: 26, width: 15, height: 22 },
    { id: 'w2', label: 'Weed',           conf: 95.6, isWeed: true,  top: 34, left: 44, width: 13, height: 20 },
    { id: 'w3', label: 'Weed',           conf: 93.8, isWeed: true,  top: 64, left: 50, width: 14, height: 22 },
    { id: 'r1', label: 'Rice',           conf: 99.1, isWeed: false, top: 48, left: 68, width: 15, height: 23 },
    { id: 'w4', label: 'Barnyard Grass', conf: 88.4, isWeed: true,  top: 14, left: 60, width: 11, height: 17 },
    { id: 'r2', label: 'Rice',           conf: 96.3, isWeed: false, top: 56, left: 10, width: 13, height: 19 },
  ],
  [
    { id: 'w1', label: 'Weed',           conf: 96.8, isWeed: true,  top: 24, left: 18, width: 14, height: 20 },
    { id: 'w2', label: 'Weed',           conf: 94.1, isWeed: true,  top: 38, left: 52, width: 12, height: 19 },
    { id: 'r1', label: 'Rice',           conf: 98.7, isWeed: false, top: 52, left: 72, width: 16, height: 22 },
    { id: 'r2', label: 'Rice',           conf: 97.3, isWeed: false, top: 20, left: 10, width: 13, height: 20 },
    { id: 'w3', label: 'Sedge Weed',     conf: 90.6, isWeed: true,  top: 68, left: 32, width: 12, height: 18 },
    { id: 'w4', label: 'Weed',           conf: 87.2, isWeed: true,  top: 10, left: 44, width: 11, height: 16 },
    { id: 'r3', label: 'Rice',           conf: 95.1, isWeed: false, top: 42, left: 82, width: 12, height: 18 },
  ],
  [
    { id: 'w1', label: 'Barnyard Grass', conf: 91.4, isWeed: true,  top: 20, left: 30, width: 16, height: 21 },
    { id: 'w2', label: 'Weed',           conf: 88.9, isWeed: true,  top: 60, left: 40, width: 15, height: 23 },
    { id: 'r1', label: 'Rice',           conf: 99.4, isWeed: false, top: 35, left: 60, width: 18, height: 25 },
    { id: 'r2', label: 'Rice',           conf: 96.5, isWeed: false, top: 55, left: 78, width: 14, height: 20 },
    { id: 'w3', label: 'Parthenium',     conf: 85.7, isWeed: true,  top: 72, left: 14, width: 12, height: 17 },
    { id: 'w4', label: 'Weed',           conf: 92.3, isWeed: true,  top: 10, left: 55, width: 13, height: 18 },
  ],
  [
    { id: 'w1', label: 'Weed',           conf: 95.3, isWeed: true,  top: 18, left: 22, width: 13, height: 20 },
    { id: 'w2', label: 'Sedge Weed',     conf: 92.1, isWeed: true,  top: 42, left: 48, width: 14, height: 21 },
    { id: 'w3', label: 'Weed',           conf: 89.7, isWeed: true,  top: 68, left: 35, width: 12, height: 19 },
    { id: 'r1', label: 'Rice',           conf: 98.2, isWeed: false, top: 30, left: 70, width: 15, height: 22 },
    { id: 'r2', label: 'Rice',           conf: 94.6, isWeed: false, top: 58, left: 82, width: 13, height: 19 },
    { id: 'w4', label: 'Barnyard Grass', conf: 86.9, isWeed: true,  top: 10, left: 12, width: 11, height: 16 },
    { id: 'r3', label: 'Rice',           conf: 97.0, isWeed: false, top: 48, left: 6,  width: 12, height: 18 },
  ],
  [
    { id: 'w1', label: 'Parthenium',     conf: 93.6, isWeed: true,  top: 28, left: 14, width: 14, height: 20 },
    { id: 'w2', label: 'Weed',           conf: 90.4, isWeed: true,  top: 55, left: 55, width: 13, height: 21 },
    { id: 'r1', label: 'Rice',           conf: 99.0, isWeed: false, top: 40, left: 74, width: 16, height: 24 },
    { id: 'r2', label: 'Rice',           conf: 95.8, isWeed: false, top: 15, left: 38, width: 14, height: 19 },
    { id: 'w3', label: 'Sedge Weed',     conf: 87.5, isWeed: true,  top: 72, left: 60, width: 12, height: 18 },
    { id: 'w4', label: 'Weed',           conf: 84.1, isWeed: true,  top: 10, left: 76, width: 11, height: 16 },
    { id: 'r3', label: 'Rice',           conf: 96.2, isWeed: false, top: 60, left: 24, width: 13, height: 20 },
  ],
];

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const [analyticsRange, setAnalyticsRange] = useState<'1D' | '7D' | '30D'>('7D');

  const [detBoxes, setDetBoxes] = useState<DetBox[]>(DETECTION_KEYFRAMES[0]);
  const [recSeconds, setRecSeconds] = useState(24);
  const [persistedHistory, setPersistedHistory] = useState<any[]>([]);
  const [summaryTotals, setSummaryTotals] = useState<{ totalScans: number; totalWeeds: number }>({
    totalScans: 0,
    totalWeeds: 0,
  });

  useEffect(() => {
    let active = true;
    const localHistory = getPersistedDetectionHistory();
    const localWeeds = localHistory.reduce((acc, item) => acc + (Number(item?.weed_detections) || 0), 0);
    setPersistedHistory(localHistory);
    setSummaryTotals({ totalScans: localHistory.length, totalWeeds: localWeeds });

    Promise.allSettled([
      api.getDashboardSummary(),
      api.getHistory({ page: 1, limit: 10 }),
    ])
      .then(([summaryResult, historyResult]) => {
        if (!active) return;
        const summaryData = summaryResult.status === 'fulfilled' ? summaryResult.value : null;
        const historyItems = historyResult.status === 'fulfilled' ? historyResult.value.items : [];
        const merged = mergeAndDeduplicateHistory(historyItems, localHistory);
        const mergedWeeds = merged.reduce((acc, item) => acc + (Number(item?.weed_detections) || 0), 0);
        const totalWeeds = Math.max(Number(summaryData?.total_weed_detections || 0), mergedWeeds);
        const totalScans = Math.max(Number(summaryData?.total_images_analyzed || 0), merged.length);
        setPersistedHistory(merged);
        setSummaryTotals({ totalScans, totalWeeds });
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let frameIdx = 0;

    const boxTimer = setInterval(() => {
      frameIdx = (frameIdx + 1) % DETECTION_KEYFRAMES.length;
      const jittered = DETECTION_KEYFRAMES[frameIdx].map(b => ({
        ...b,
        conf: Math.round(
          Math.min(99.9, Math.max(80, b.conf + (Math.random() * 2 - 1))) * 10
        ) / 10,
      }));
      setDetBoxes(jittered);
    }, 1800);

    const recTimer = setInterval(() => {
      setRecSeconds(s => s + 1);
    }, 1000);

    return () => {
      clearInterval(boxTimer);
      clearInterval(recTimer);
    };
  }, []);

  const Sparkline = ({ points, color }: { points: string; color: string }) => (
    <svg className="w-20 h-6 overflow-visible" viewBox="0 0 80 24" fill="none">
      <path
        d={points}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const weeklyData = [
    { day: 'Mon', weeds: 14, crop: 38 },
    { day: 'Tue', weeds: 19, crop: 45 },
    { day: 'Wed', weeds: 12, crop: 40 },
    { day: 'Thu', weeds: 16, crop: 48 },
    { day: 'Fri', weeds: 28, crop: 35 },
    { day: 'Sat', weeds: 22, crop: 42 },
    { day: 'Sun', weeds: 18, crop: 44 },
  ];

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 select-none pb-8">
      {/* 1. Welcome Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-[15px] bg-gradient-to-br from-[#00A86B] to-[#34C759] shadow-[inset_0_1px_1px_rgba(255,255,255,0.6),0_6px_18px_rgba(0,168,107,0.3)] flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-[22px] font-semibold text-[#1d1d1f] tracking-[-0.025em] leading-tight">
              Welcome back, Dan
            </h2>
            <p className="text-[13px] text-[#1d1d1f]/60 mt-0.5">
              Here&apos;s what&apos;s happening across your rice paddies today.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="liquid-glass-pill flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1d1d1f] hover:brightness-105">
            <Calendar className="w-3.5 h-3.5 text-[#1d1d1f]/60" />
            <span>Last 7 Days</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#1d1d1f]/60" />
          </button>
        </div>
      </div>

      {/* 1b. Quick Actions — Liquid Glass Launchpads */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Image Analysis', hint: 'Pinpoint foliage scan', path: '/detection', icon: ImageIcon },
          { title: 'Live Detection', hint: 'Camera uplink HUD', path: '/live', icon: Camera },
          { title: 'Drone Monitoring', hint: 'UAV video telemetry', path: '/video', icon: Send },
          { title: 'Field Intelligence', hint: 'Survey sessions', path: '/batch', icon: Layers },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <button
              key={qa.title}
              onClick={() => navigate(qa.path)}
              className="group relative flex items-center gap-3.5 p-4 liquid-glass-panel rice-card-hover text-left active:scale-[0.98]"
            >
              <div className="w-10 h-10 rounded-[14px] bg-[#0071E3]/10 border border-white/80 text-[#0066cc] flex items-center justify-center shrink-0 group-hover:bg-[#0071E3] group-hover:text-white transition-colors duration-200 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)]">
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-semibold text-[#1d1d1f] tracking-[-0.02em] truncate">
                  {qa.title}
                </span>
                <span className="block text-[11px] text-[#1d1d1f]/60 truncate">{qa.hint}</span>
              </div>
              <ArrowUpRight className="w-4 h-4 text-[#1d1d1f]/40 group-hover:text-[#0066cc] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* 2. Top 5 Metric Liquid Glass Bento Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="group p-5 liquid-glass-panel rice-card-hover flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-[11px] bg-emerald-500/12 border border-white/80 text-[#00A86B] flex items-center justify-center">
                <ImageIcon className="w-4 h-4" />
              </div>
              <span className="text-xs text-[#1d1d1f]/60 font-medium">Total Images</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[26px] leading-none font-semibold text-[#1d1d1f] tracking-[-0.03em] font-mono tabular-nums">
                {summaryTotals.totalScans > 0 ? summaryTotals.totalScans.toLocaleString() : '125.4K'}
              </span>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-500/12 rounded-full px-2.5 py-0.5 tabular-nums">
                {summaryTotals.totalScans > 0 ? 'Live Logs' : '↑ 12.5%'}
              </span>
            </div>
          </div>
          <div className="pt-3 flex justify-end">
            <Sparkline points="M 0 18 Q 20 22 40 10 T 80 4" color="#00A86B" />
          </div>
        </div>

        <div className="group p-5 liquid-glass-panel rice-card-hover flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-[11px] bg-emerald-500/12 border border-white/80 text-[#00A86B] flex items-center justify-center">
                <Sprout className="w-4 h-4" />
              </div>
              <span className="text-xs text-[#1d1d1f]/60 font-medium">Weeds Detected</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[26px] leading-none font-semibold text-[#1d1d1f] tracking-[-0.03em] font-mono tabular-nums">
                {summaryTotals.totalScans > 0 ? summaryTotals.totalWeeds.toLocaleString() : '18.7K'}
              </span>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-500/12 rounded-full px-2.5 py-0.5 tabular-nums">
                {summaryTotals.totalScans > 0 ? 'Saved' : '↑ 8.3%'}
              </span>
            </div>
          </div>
          <div className="pt-3 flex justify-end">
            <Sparkline points="M 0 16 Q 20 18 40 14 T 80 6" color="#34C759" />
          </div>
        </div>

        <div className="group p-5 liquid-glass-panel rice-card-hover flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-[11px] bg-[#0071E3]/12 border border-white/80 text-[#0066cc] flex items-center justify-center">
                <Crosshair className="w-4 h-4" />
              </div>
              <span className="text-xs text-[#1d1d1f]/60 font-medium">Accuracy</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[26px] leading-none font-semibold text-[#1d1d1f] tracking-[-0.03em] font-mono tabular-nums">
                96.8%
              </span>
              <span className="text-[11px] font-medium text-[#0066cc] bg-[#0071E3]/12 rounded-full px-2.5 py-0.5 tabular-nums">
                ↑ 0.2%
              </span>
            </div>
          </div>
          <div className="pt-3 flex justify-end">
            <Sparkline points="M 0 14 Q 20 12 40 16 T 80 8" color="#0071E3" />
          </div>
        </div>

        <div className="group p-5 liquid-glass-panel rice-card-hover flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-[11px] bg-purple-500/12 border border-white/80 text-[#AF52DE] flex items-center justify-center">
                <Box className="w-4 h-4" />
              </div>
              <span className="text-xs text-[#1d1d1f]/60 font-medium">Active Models</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[26px] leading-none font-semibold text-[#1d1d1f] tracking-[-0.03em] font-mono tabular-nums">
                3
              </span>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-500/12 rounded-full px-2.5 py-0.5 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34C759] animate-pulse" />
                Stable
              </span>
            </div>
          </div>
          <div className="pt-3 flex justify-end">
            <Sparkline points="M 0 14 Q 25 8 50 16 T 80 10" color="#AF52DE" />
          </div>
        </div>

        <div className="group p-5 liquid-glass-panel rice-card-hover flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-[11px] bg-amber-500/12 border border-white/80 text-[#FF9500] flex items-center justify-center">
                <Zap className="w-4 h-4" />
              </div>
              <span className="text-xs text-[#1d1d1f]/60 font-medium">Throughput</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[26px] leading-none font-semibold text-[#1d1d1f] tracking-[-0.03em] font-mono tabular-nums">
                42 FPS
              </span>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-500/12 rounded-full px-2.5 py-0.5 tabular-nums">
                ↑ 6.1%
              </span>
            </div>
          </div>
          <div className="pt-3 flex justify-end">
            <Sparkline points="M 0 18 Q 20 14 45 18 T 80 6" color="#FF9500" />
          </div>
        </div>
      </div>

      {/* 3. Middle Row: Live Feed | Field Intelligence | Recent Detections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Live Detection Feed (5 Cols) */}
        <div className="lg:col-span-5 liquid-glass-panel p-6 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-[#00A86B]" />
              <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.02em]">
                Live Detection Feed
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#00A86B] text-white tracking-wide">
                LIVE
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1d1d1f]/85 backdrop-blur-xl border border-white/20 text-[10.5px] text-white font-mono tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF3B30] animate-pulse" />
                REC {String(Math.floor(recSeconds / 60)).padStart(2, '0')}:{String(recSeconds % 60).padStart(2, '0')}
              </span>
            </div>
          </div>

          <div className="liquid-glass-dark-hud p-2 rounded-[24px]">
            <div className="relative rounded-[16px] overflow-hidden aspect-[16/10] bg-black">
              <video
                src="/drone_feed.mp4"
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />

              <div className="absolute inset-0 pointer-events-none">
                {detBoxes.map(box => (
                  <div
                    key={box.id}
                    className={`absolute rounded-lg flex flex-col items-start pointer-events-none
                      transition-all duration-700 ease-in-out
                      ${box.isWeed
                        ? 'border-2 border-[#FF3B30] bg-[#FF3B30]/15'
                        : 'border-2 border-[#34C759] bg-[#34C759]/15'
                      }`}
                    style={{
                      top: `${box.top}%`,
                      left: `${box.left}%`,
                      width: `${box.width}%`,
                      height: `${box.height}%`,
                    }}
                  >
                    <span className={`text-white text-[9px] font-semibold px-1.5 py-0.5 rounded-t-md -mt-4 ml-0 shadow font-mono tabular-nums
                      ${box.isWeed ? 'bg-[#FF3B30]' : 'bg-[#34C759]'}`}>
                      {box.label} {box.conf.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-white bg-white/15 backdrop-blur-xl px-3 py-1.5 rounded-full z-10 border border-white/30 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.5)]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Camera className="w-3.5 h-3.5 text-[#34C759]" />
                  Drone Camera — Field A1
                </span>
                <Maximize2 className="w-3.5 h-3.5 text-white/75 cursor-pointer" />
              </div>
            </div>
          </div>
        </div>

        {/* Field Intelligence Map (4 Cols) */}
        <div className="lg:col-span-4 liquid-glass-panel p-6 flex flex-col justify-between overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.02em] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0066cc]" />
                Field Intelligence
              </span>
              <span className="text-[11px] text-[#1d1d1f]/60 block mt-0.5">Paddy Field — A1</span>
            </div>
            <button
              onClick={() => navigate('/batch')}
              className="liquid-glass-pill text-xs text-[#0066cc] font-medium flex items-center gap-1 px-3 py-1 hover:brightness-105"
            >
              <span>View Map</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="liquid-glass-dark-hud p-2 rounded-[24px]">
            <div className="relative rounded-[16px] overflow-hidden aspect-[16/10] bg-[#1a2e20]">
              <img
                src="/real_assets/sat_map_full.jpg"
                alt="Field Intelligence Satellite Map"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Recent Detections List (3 Cols) */}
        <div className="lg:col-span-3 liquid-glass-panel p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.02em]">
              Recent Detections
            </span>
            <button
              onClick={() => navigate('/history')}
              className="text-xs text-[#0066cc] hover:underline font-medium flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 overflow-y-auto max-h-[268px] pr-0.5">
            {(persistedHistory.length > 0
              ? persistedHistory.slice(0, 5).map((item: any) => ({
                  img: item.annotated_url || item.original_url || '/real_assets/thumb_parthenium_1.jpg',
                  name: item.filename || 'Field Survey Scan',
                  time: `${item.weed_detections || 0} weeds • ${new Date(item.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
                  conf: item.confidence_avg ? `${(Number(item.confidence_avg) * 100).toFixed(1)}%` : `${item.weed_detections || 0} weeds`,
                  warn: Number(item.weed_detections || 0) > 0,
                  targetRoute: item.analysis_type === 'video' ? '/video' : '/detection',
                }))
              : [
                  { img: '/real_assets/thumb_parthenium_1.jpg', name: 'Parthenium Weed', time: '2m ago', conf: '97.2%', warn: false, targetRoute: '/detection' },
                  { img: '/real_assets/thumb_rice_1.jpg', name: 'Rice Plant', time: '3m ago', conf: '99.1%', warn: false, targetRoute: '/detection' },
                  { img: '/real_assets/thumb_sedge.jpg', name: 'Sedge Weed', time: '5m ago', conf: '94.8%', warn: true, targetRoute: '/detection' },
                  { img: '/real_assets/thumb_parthenium_2.jpg', name: 'Parthenium Weed', time: '7m ago', conf: '96.1%', warn: false, targetRoute: '/detection' },
                ]
            ).map((item, idx) => (
              <div
                key={idx}
                onClick={() => navigate(item.targetRoute)}
                className="p-2.5 rounded-2xl bg-white/60 hover:bg-white/85 backdrop-blur-md border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] flex items-center justify-between transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl overflow-hidden border border-white shrink-0">
                    <img src={item.img} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-[#1d1d1f] block truncate">{item.name}</span>
                    <span className="text-[10.5px] text-[#1d1d1f]/60">{item.time}</span>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold font-mono tabular-nums rounded-full px-2.5 py-0.5 ${
                    item.warn ? 'text-amber-800 bg-amber-500/12' : 'text-emerald-700 bg-emerald-500/12'
                  }`}
                >
                  {item.conf}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Analytics Overview | Model Performance | Dataset Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Analytics Overview Spline Chart (5 Cols) */}
        <div className="lg:col-span-5 liquid-glass-panel p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
            <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.02em]">
              Analytics Overview
            </span>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-[#1d1d1f]/60">
                  <span className="w-2 h-2 rounded-full bg-[#FF3B30]" />
                  Weeds
                </span>
                <span className="flex items-center gap-1.5 text-[#1d1d1f]/60">
                  <span className="w-2 h-2 rounded-full bg-[#00A86B]" />
                  Healthy Crop
                </span>
              </div>

              <div className="flex rounded-full bg-white/50 backdrop-blur-xl border border-white/80 p-1 text-[11px] font-medium shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]">
                {(['1D', '7D', '30D'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setAnalyticsRange(r)}
                    className={`px-2.5 py-0.5 rounded-full transition-all tabular-nums ${
                      analyticsRange === r
                        ? 'bg-white text-[#0066cc] font-semibold shadow-sm'
                        : 'text-[#1d1d1f]/60 hover:text-[#1d1d1f]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="cropGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00A86B" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#00A86B" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="weedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF3B30" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#FF3B30" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#86868B" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#86868B"
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 50]}
                  ticks={[0, 25, 50]}
                  tickFormatter={(val) => `${val}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(255,255,255,0.85)',
                    borderRadius: '16px',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="crop"
                  stroke="#00A86B"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#cropGrad)"
                  dot={{ r: 3, fill: '#00A86B' }}
                />
                <Area
                  type="monotone"
                  dataKey="weeds"
                  stroke="#FF3B30"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#weedGrad)"
                  dot={{ r: 3, fill: '#FF3B30' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Performance (4 Cols) */}
        <div className="lg:col-span-4 liquid-glass-panel p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.02em]">
              Model Performance
            </span>
            <button
              onClick={() => navigate('/model')}
              className="text-xs text-[#0066cc] hover:underline font-medium flex items-center gap-0.5"
            >
              <span>View Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-5 my-auto">
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="rgba(29,29,31,0.1)"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#00A86B"
                  strokeWidth="8"
                  strokeDasharray="251.2"
                  strokeDashoffset="8"
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-[15px] font-semibold text-[#1d1d1f] tabular-nums">96.8%</span>
                <span className="text-[9.5px] text-[#1d1d1f]/60">mAP@50</span>
              </div>
            </div>

            <div className="flex-1 space-y-1.5 text-xs">
              <div className="flex justify-between py-1 border-b border-white/60">
                <span className="text-[#1d1d1f]/60">Precision</span>
                <span className="font-semibold text-[#1d1d1f] font-mono tabular-nums">97.1%</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/60">
                <span className="text-[#1d1d1f]/60">Recall</span>
                <span className="font-semibold text-[#1d1d1f] font-mono tabular-nums">96.5%</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/60">
                <span className="text-[#1d1d1f]/60">mAP@50-95</span>
                <span className="font-semibold text-[#1d1d1f] font-mono tabular-nums">93.7%</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#1d1d1f]/60">Inference Time</span>
                <span className="font-semibold text-[#00A86B] font-mono tabular-nums">24ms</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Sparkline points="M 0 18 Q 20 20 40 12 T 80 4" color="#00A86B" />
          </div>
        </div>

        {/* Dataset Overview (3 Cols) */}
        <div className="lg:col-span-3 liquid-glass-panel p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[14px] font-semibold text-[#1d1d1f] tracking-[-0.02em] flex items-center gap-1.5">
              <Database className="w-4 h-4 text-[#0066cc]" />
              Dataset Overview
            </span>
            <button
              onClick={() => navigate('/batch')}
              className="text-xs text-[#0066cc] hover:underline font-medium flex items-center gap-0.5"
            >
              <span>Datasets</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="my-auto space-y-4">
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/60 border border-white/80">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-white flex items-center justify-center shrink-0">
                <img
                  src="/real_assets/dataset_cover.jpg"
                  alt="Rice weed dataset"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5 mb-0.5">
                  <span className="text-xs font-semibold text-[#1d1d1f] truncate">
                    RiceGuard-50K
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/12 text-emerald-700 font-medium">
                    Active
                  </span>
                </div>
                <span className="text-[11px] text-[#1d1d1f]/60 block font-mono tabular-nums">
                  50.0K Images
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono tabular-nums">
                <span className="text-[#1d1d1f]/60">Corpus Integrity</span>
                <span className="text-[#00A86B] font-semibold">100%</span>
              </div>
              <div className="w-full bg-black/[0.08] rounded-full h-2 overflow-hidden">
                <div className="bg-[#00A86B] h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
