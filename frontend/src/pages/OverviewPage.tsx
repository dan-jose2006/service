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
  ExternalLink,
  ChevronDown,
  Compass,
  Plus,
  Minus,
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

// ── Detection bounding box types & keyframes ──────────────────────────────
type DetBox = {
  id: string;
  label: string;
  conf: number;
  isWeed: boolean;
  top: number;   // %
  left: number;  // %
  width: number; // %
  height: number; // %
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

  // ── Live detection feed state ──────────────────────────────────────────
  const [detBoxes, setDetBoxes] = useState<DetBox[]>(DETECTION_KEYFRAMES[0]);
  const [recSeconds, setRecSeconds] = useState(24);

  useEffect(() => {
    let frameIdx = 0;

    const boxTimer = setInterval(() => {
      frameIdx = (frameIdx + 1) % DETECTION_KEYFRAMES.length;
      // Apply slight confidence jitter each tick to look like live tracking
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

  // Sparkline SVG Component
  const Sparkline = ({ points, color }: { points: string; color: string }) => (
    <svg className="w-20 h-6 overflow-visible" viewBox="0 0 80 24" fill="none">
      <path
        d={points}
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  // Weekly analytics data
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
    <div className="max-w-[1600px] mx-auto space-y-5 select-none pb-6">
      {/* 1. Welcome Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 shadow-[0_4px_14px_-4px_rgba(5,150,105,0.55)] flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0f172a] tracking-tight">
              Welcome back, Dan!
            </h2>
            <p className="text-xs text-[#475569]">
              Here's what's happening with your fields today.
            </p>
          </div>
        </div>

        {/* Date Filter Button */}
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] hover:border-[#cbd5e1] text-xs font-medium text-[#0f172a] transition-colors">
            <Calendar className="w-3.5 h-3.5 text-[#475569]" />
            <span>Last 7 Days</span>
            <ChevronDown className="w-3 h-3 text-[#64748b]" />
          </button>
        </div>
      </div>

      {/* 1b. Quick Actions — hardware launchpads */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
              className="group relative flex items-center gap-3 p-3.5 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-500/30 hover:shadow-md transition-all duration-200 text-left"
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/70 text-emerald-700 flex items-center justify-center shrink-0 group-hover:from-emerald-600 group-hover:to-teal-600 group-hover:text-white group-hover:border-emerald-600 transition-colors duration-200">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block text-[12px] font-semibold text-slate-900 tracking-tight truncate">
                  {qa.title}
                </span>
                <span className="block text-[10px] text-slate-400 truncate">{qa.hint}</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all duration-200 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* 2. Top 5 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Card 1: Total Images Processed */}
        <div className="group p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-500/30 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/25 flex items-center justify-center ring-1 ring-white/40">
                <ImageIcon className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-[#475569] font-medium">Total Images Processed</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] leading-none font-bold text-slate-900 tracking-tight font-mono tabular-nums">125.4K</span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-1.5 py-0.5 flex items-center gap-0.5">
                ↑ 12.5%
              </span>
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <Sparkline points="M 0 18 Q 20 22 40 10 T 80 4" color="#059669" />
          </div>
        </div>

        {/* Card 2: Weeds Detected */}
        <div className="group p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-500/30 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/25 flex items-center justify-center ring-1 ring-white/40">
                <Sprout className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-[#475569] font-medium">Weeds Detected</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] leading-none font-bold text-slate-900 tracking-tight font-mono tabular-nums">18.7K</span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-1.5 py-0.5 flex items-center gap-0.5">
                ↑ 8.3%
              </span>
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <Sparkline points="M 0 16 Q 20 18 40 14 T 80 6" color="#059669" />
          </div>
        </div>

        {/* Card 3: Detection Accuracy */}
        <div className="group p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-500/30 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-sm shadow-cyan-600/25 flex items-center justify-center ring-1 ring-white/40">
                <Crosshair className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-[#475569] font-medium">Detection Accuracy</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] leading-none font-bold text-slate-900 tracking-tight font-mono tabular-nums">96.8%</span>
              <span className="text-[10px] font-semibold text-cyan-700 bg-cyan-50 border border-cyan-100 rounded-md px-1.5 py-0.5 flex items-center gap-0.5">
                ↑ 0.2%
              </span>
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <Sparkline points="M 0 14 Q 20 12 40 16 T 80 8" color="#06B6D4" />
          </div>
        </div>

        {/* Card 4: Active Models */}
        <div className="group p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-500/30 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-sm shadow-purple-600/25 flex items-center justify-center ring-1 ring-white/40">
                <Box className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-[#475569] font-medium">Active Models</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] leading-none font-bold text-slate-900 tracking-tight font-mono tabular-nums">3</span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-1.5 py-0.5 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Stable
              </span>
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <Sparkline points="M 0 14 Q 25 8 50 16 T 80 10" color="#A855F7" />
          </div>
        </div>

        {/* Card 5: Processing Speed */}
        <div className="group p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-500/30 hover:shadow-md transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-600/25 flex items-center justify-center ring-1 ring-white/40">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-[#475569] font-medium">Processing Speed</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] leading-none font-bold text-slate-900 tracking-tight font-mono tabular-nums">42 FPS</span>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-md px-1.5 py-0.5 flex items-center gap-0.5">
                ↑ 6.1%
              </span>
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <Sparkline points="M 0 18 Q 20 14 45 18 T 80 6" color="#F59E0B" />
          </div>
        </div>
      </div>

      {/* 3. Middle Row: Live Feed | Field Intelligence Heatmap | Recent Detections */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Live Detection Feed (5 Cols) */}
        <div className="lg:col-span-5 rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 flex flex-col justify-between overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-bold text-[#0f172a]">Live Detection Feed</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-600 text-white border border-emerald-500 tracking-wider shadow-sm">
                LIVE
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-950/70 border border-red-500/40 text-[10px] text-red-300 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                REC {String(Math.floor(recSeconds / 60)).padStart(2, '0')}:{String(recSeconds % 60).padStart(2, '0')}
              </span>
              <button className="text-[#64748b] hover:text-[#0f172a] text-xs">✕</button>
            </div>
          </div>

          {/* Aerial Field View with Video Player and Bounding Boxes */}
          <div className="relative rounded-lg overflow-hidden border border-[#e2e8f0] aspect-[16/10] bg-black">
            {/* Real Drone Video Playing */}
            <video
              src="/drone_feed.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Dynamic Detection Boxes Overlay */}
            <div className="absolute inset-0 pointer-events-none">
              {detBoxes.map(box => (
                <div
                  key={box.id}
                  className={`absolute rounded flex flex-col items-start pointer-events-none
                    transition-all duration-700 ease-in-out
                    ${box.isWeed
                      ? 'border-2 border-red-500 bg-red-500/15'
                      : 'border-2 border-emerald-400 bg-emerald-400/15'
                    }`}
                  style={{
                    top: `${box.top}%`,
                    left: `${box.left}%`,
                    width: `${box.width}%`,
                    height: `${box.height}%`,
                  }}
                >
                  <span className={`text-white text-[9px] font-bold px-1.5 py-0.5 rounded-t -mt-4 ml-0 shadow
                    ${box.isWeed ? 'bg-red-500' : 'bg-emerald-500'}`}>
                    {box.label} {box.conf.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>

            {/* Bottom Overlay Label */}
            <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[11px] text-white bg-slate-950/70 backdrop-blur-md px-2.5 py-1 rounded z-10 border border-white/10">
              <span className="flex items-center gap-1.5 font-medium">
                <Camera className="w-3.5 h-3.5 text-emerald-600" />
                Drone Camera — Field A1
              </span>
              <Maximize2 className="w-3.5 h-3.5 text-[#475569] cursor-pointer" />
            </div>
          </div>
        </div>

        {/* Field Intelligence Map with Heatmap (4 Cols) */}
        <div className="lg:col-span-4 rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 flex flex-col justify-between overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Field Intelligence
              </span>
              <span className="text-[10px] text-[#64748b] block">Paddy Field — A1</span>
            </div>
            <button
              onClick={() => navigate('/batch')}
              className="text-xs text-[#475569] hover:text-[#0f172a] flex items-center gap-1 transition-colors"
            >
              <span>View Map</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {/* Map Surface with Heatmap Overlay */}
          <div className="relative rounded-lg overflow-hidden border border-[#e2e8f0] aspect-[16/10] bg-[#1a2e20]">
            <img
              src="/real_assets/sat_map_full.jpg"
              alt="Field Intelligence Satellite Map"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Recent Detections List (3 Cols) */}
        <div className="lg:col-span-3 rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#0f172a]">Recent Detections</span>
            <button
              onClick={() => navigate('/history')}
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-0.5"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          {/* Detections List with Real Thumbnails */}
          <div className="space-y-2 overflow-y-auto max-h-[260px] pr-1">
            {/* Item 1 */}
            <div className="p-2 rounded-lg bg-[#ffffff] border border-[#eef2f7] flex items-center justify-between hover:bg-[#e2e8f0] transition-colors">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#cbd5e1] shrink-0">
                  <img
                    src="/real_assets/thumb_parthenium_1.jpg"
                    alt="Parthenium Weed"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#0f172a] block">
                    Parthenium Weed
                  </span>
                  <span className="text-[10px] text-[#64748b]">2m ago</span>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-emerald-600">97.2%</span>
            </div>

            {/* Item 2 */}
            <div className="p-2 rounded-lg bg-[#ffffff] border border-[#eef2f7] flex items-center justify-between hover:bg-[#e2e8f0] transition-colors">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#cbd5e1] shrink-0">
                  <img
                    src="/real_assets/thumb_rice_1.jpg"
                    alt="Rice Plant"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#0f172a] block">Rice Plant</span>
                  <span className="text-[10px] text-[#64748b]">3m ago</span>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-emerald-600">99.1%</span>
            </div>

            {/* Item 3 */}
            <div className="p-2 rounded-lg bg-[#ffffff] border border-[#eef2f7] flex items-center justify-between hover:bg-[#e2e8f0] transition-colors">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#cbd5e1] shrink-0">
                  <img
                    src="/real_assets/thumb_sedge.jpg"
                    alt="Sedge Weed"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#0f172a] block">Sedge Weed</span>
                  <span className="text-[10px] text-[#64748b]">5m ago</span>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-amber-600">94.8%</span>
            </div>

            {/* Item 4 */}
            <div className="p-2 rounded-lg bg-[#ffffff] border border-[#eef2f7] flex items-center justify-between hover:bg-[#e2e8f0] transition-colors">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg overflow-hidden border border-[#cbd5e1] shrink-0">
                  <img
                    src="/real_assets/thumb_parthenium_2.jpg"
                    alt="Parthenium Weed"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#0f172a] block">
                    Parthenium Weed
                  </span>
                  <span className="text-[10px] text-[#64748b]">7m ago</span>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-emerald-600">96.1%</span>
            </div>

            {/* Item 5 */}
            <div className="p-2 rounded-lg bg-[#ffffff] border border-[#eef2f7] flex items-center justify-between hover:bg-[#e2e8f0] transition-colors">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-emerald-700" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.5 2 2 6.5 2 12c0 3.5 1.8 6.6 4.6 8.4-.2-1.3-.2-2.7.1-4.1.7-3.4 3.1-6.1 6.3-7.3 1.3-.5 2.7-.7 4.1-.7-1.4 1.4-2.5 3-3.2 4.8-.8 2-1 4.2-.6 6.3.9.4 1.9.6 2.9.6 5.5 0 10-4.5 10-10C26 6.5 17.5 2 12 2z" />
                  </svg>
                </div>
                <div>
                  <span className="text-xs font-semibold text-[#0f172a] block">Rice Plant</span>
                  <span className="text-[10px] text-[#64748b]">9m ago</span>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-emerald-600">98.7%</span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Analytics Overview | Model Performance | Dataset Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Analytics Overview Spline Chart (5 Cols) */}
        <div className="lg:col-span-5 rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#0f172a]">Analytics Overview</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Legend */}
              <div className="flex items-center gap-3 text-[11px]">
                <span className="flex items-center gap-1.5 text-[#334155]">
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  Weeds
                </span>
                <span className="flex items-center gap-1.5 text-[#334155]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Healthy Crop
                </span>
              </div>

              {/* Timeframe Switcher: 1D | 7D | 30D */}
              <div className="flex rounded-lg bg-[#f1f5f9] p-0.5 border border-[#e2e8f0] text-[10px] font-semibold">
                {(['1D', '7D', '30D'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setAnalyticsRange(r)}
                    className={`px-2 py-0.5 rounded transition-colors ${
                      analyticsRange === r
                        ? 'bg-[#d1fae5] text-[#0f172a]'
                        : 'text-[#64748b] hover:text-[#475569]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Spline Area Chart */}
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="cropGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="weedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EF4444" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={10}
                  tickLine={false}
                  domain={[0, 50]}
                  ticks={[0, 25, 50]}
                  tickFormatter={(val) => `${val}k`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: '0.5rem',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="crop"
                  stroke="#059669"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#cropGrad)"
                  dot={{ r: 3, fill: '#059669' }}
                />
                <Area
                  type="monotone"
                  dataKey="weeds"
                  stroke="#EF4444"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#weedGrad)"
                  dot={{ r: 3, fill: '#EF4444' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Performance (4 Cols) */}
        <div className="lg:col-span-4 rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#0f172a]">Model Performance</span>
            <button
              onClick={() => navigate('/model')}
              className="text-xs text-emerald-600 hover:text-emerald-700 font-semibold flex items-center gap-0.5"
            >
              <span>View Details</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="flex items-center gap-4 my-auto">
            {/* Donut Gauge Ring: 96.8% */}
            <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#e2e8f0"
                  strokeWidth="8"
                  fill="transparent"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#059669"
                  strokeWidth="8"
                  strokeDasharray="251.2"
                  strokeDashoffset="8"
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-sm font-bold text-[#0f172a]">96.8%</span>
                <span className="text-[9px] text-[#64748b]">mAP@50</span>
              </div>
            </div>

            {/* Metrics List */}
            <div className="flex-1 space-y-1 text-xs">
              <div className="flex justify-between py-0.5 border-b border-[#e2e8f0]">
                <span className="text-[#475569]">Precision</span>
                <span className="font-semibold text-[#0f172a] font-mono">97.1%</span>
              </div>
              <div className="flex justify-between py-0.5 border-b border-[#e2e8f0]">
                <span className="text-[#475569]">Recall</span>
                <span className="font-semibold text-[#0f172a] font-mono">96.5%</span>
              </div>
              <div className="flex justify-between py-0.5 border-b border-[#e2e8f0]">
                <span className="text-[#475569]">mAP@50-95</span>
                <span className="font-semibold text-[#0f172a] font-mono">93.7%</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-[#475569]">Inference Time</span>
                <span className="font-semibold text-emerald-600 font-mono">24ms</span>
              </div>
            </div>
          </div>

          {/* Mini Sparkline */}
          <div className="flex justify-end pt-2">
            <Sparkline points="M 0 18 Q 20 20 40 12 T 80 4" color="#059669" />
          </div>
        </div>

        {/* Dataset Overview (3 Cols) */}
        <div className="lg:col-span-3 rounded-xl bg-[#ffffff] border border-[#e2e8f0] p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              Dataset Overview
            </span>
            <button
              onClick={() => navigate('/batch')}
              className="text-xs text-[#475569] hover:text-[#0f172a] flex items-center gap-0.5"
            >
              <span>View Datasets</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>

          <div className="my-auto space-y-3">
            <div className="flex items-center gap-3">
              {/* Healthy Green Rice Crop Thumbnail */}
              <div className="w-14 h-14 rounded-lg bg-emerald-100 border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src="/real_assets/dataset_cover.jpg"
                  alt="Rice weed dataset"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-xs font-bold text-[#0f172a] truncate">
                    RiceGuard-50K-Mega
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-emerald-50 text-emerald-600 border border-emerald-200 font-semibold">
                    Active
                  </span>
                </div>
                <span className="text-[11px] text-[#475569] block font-mono">
                  50.0K Images — 100% Complete
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="flex justify-end text-[10px] text-emerald-600 font-mono">
                <span>100% Complete</span>
              </div>
              <div className="w-full bg-[#e2e8f0] rounded-full h-2 overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
