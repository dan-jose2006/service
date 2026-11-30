import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  Filter,
  PieChart as PieIcon,
  Layers,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { DashboardSummary, DashboardActivity } from '../types';

export const AnalyticsPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [activity, setActivity] = useState<DashboardActivity | null>(null);
  const [analysisTypeFilter, setAnalysisTypeFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true);
      try {
        const [sum, act] = await Promise.all([
          api.getDashboardSummary(),
          api.getDashboardActivity(),
        ]);
        setSummary(sum);
        setActivity(act);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const COLORS = ['#10B981', '#34D399', '#F59E0B', '#EF4444', '#8B5CF6', '#3B82F6'];

  const avgDetectionsPerImage =
    summary && summary.total_images_analyzed > 0
      ? (summary.total_weed_detections / summary.total_images_analyzed).toFixed(1)
      : '0.0';

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Header & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl bg-[#12181B] border border-[#222E34]">
        <div>
          <h2 className="text-xl font-bold text-[#F3F4F6] tracking-tight">
            Agricultural Intelligence Analytics
          </h2>
          <p className="text-xs text-[#9CA3AF] mt-0.5">
            Empirical detection metrics aggregated from actual SQLite database evaluations
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#9CA3AF]" />
            <span className="text-xs text-[#9CA3AF]">Type:</span>
            <select
              value={analysisTypeFilter}
              onChange={(e) => setAnalysisTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0E1416] border border-[#222E34] text-xs text-[#F3F4F6] focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Modalities</option>
              <option value="image">Still Images</option>
              <option value="batch">Batch Surveys</option>
              <option value="video">Video Frames</option>
              <option value="live">Live Captures</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-[#9CA3AF]">Engine:</span>
            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0E1416] border border-[#222E34] text-xs text-[#F3F4F6] focus:outline-none focus:border-emerald-500"
            >
              <option value="all">All Engines</option>
              <option value="demo">Demo Simulation</option>
              <option value="production">Production Model</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card hoverable className="p-4">
          <span className="text-xs text-[#9CA3AF]">Total Images Evaluated</span>
          <p className="text-2xl font-bold text-[#F3F4F6] mt-1">
            {summary ? summary.total_images_analyzed : 0}
          </p>
          <span className="text-[11px] text-[#6B7280]">Saved in database</span>
        </Card>

        <Card hoverable className="p-4">
          <span className="text-xs text-[#9CA3AF]">Total Weeds Localized</span>
          <p className="text-2xl font-bold text-amber-400 mt-1">
            {summary ? summary.total_weed_detections : 0}
          </p>
          <span className="text-[11px] text-[#6B7280]">Identified instances</span>
        </Card>

        <Card hoverable className="p-4">
          <span className="text-xs text-[#9CA3AF]">Avg Weeds Per Frame</span>
          <p className="text-2xl font-bold text-emerald-400 mt-1">
            {avgDetectionsPerImage}
          </p>
          <span className="text-[11px] text-[#6B7280]">Weed density index</span>
        </Card>

        <Card hoverable className="p-4">
          <span className="text-xs text-[#9CA3AF]">Mean Detection Confidence</span>
          <p className="text-2xl font-bold text-blue-400 mt-1">
            {summary && summary.average_confidence > 0
              ? `${(summary.average_confidence * 100).toFixed(1)}%`
              : '0.0%'}
          </p>
          <span className="text-[11px] text-[#6B7280]">Above 40% threshold</span>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Confidence Distribution Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Confidence Distribution</CardTitle>
            <CardDescription>Number of detections grouped by model confidence tiers</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {activity && activity.confidence_distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activity.confidence_distribution}>
                  <XAxis dataKey="range_label" stroke="#4B5563" fontSize={11} tickLine={false} />
                  <YAxis stroke="#4B5563" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#12181B',
                      border: '1px solid #2D3C43',
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#6B7280]">
                No confidence distribution data available yet.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Weed Species Breakdown Table */}
        <Card>
          <CardHeader>
            <CardTitle>Botanical Species Breakdown</CardTitle>
            <CardDescription>Weed occurrences and percentage of total identified vegetation</CardDescription>
          </CardHeader>
          <CardContent>
            {activity && activity.distribution.length > 0 ? (
              <div className="divide-y divide-[#1E272B] overflow-y-auto max-h-64 pr-1">
                {activity.distribution.map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-[#F3F4F6] block">{item.name}</span>
                      {item.scientific_name && (
                        <span className="text-[11px] text-[#9CA3AF] italic">
                          {item.scientific_name}
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-emerald-400 font-mono">
                        {item.count} hits
                      </span>
                      <span className="text-[10px] text-[#6B7280] block font-mono">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[#6B7280]">
                No species distribution recorded yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Research Evaluation Note */}
      <div className="p-4 rounded-xl bg-[#12181B] border border-[#222E34] flex items-start gap-3 text-xs text-[#9CA3AF]">
        <AlertCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#F3F4F6]">Scientific Rigor Notice:</strong> In strict adherence to
          academic research standards, RiceGuard AI does not fabricate mAP, Precision, Recall, or F1-scores
          in demo mode. Comprehensive validation metrics will be computed using ground-truth annotations
          once the deep learning model finishes training on the university HPC cluster.
        </p>
      </div>
    </div>
  );
};

