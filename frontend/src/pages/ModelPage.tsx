import React, { useEffect, useState } from 'react';
import {
  Server,
  CheckCircle2,
  RefreshCw,
  FileCode,
  BarChart3,
  Cpu,
  Database,
  Layers,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { ModelInfo } from '../types';

export const ModelPage: React.FC = () => {
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchModelInfo = async () => {
    setIsLoading(true);
    try {
      const data = await api.getModelInfo();
      setModelInfo(data);
    } catch (err) {
      console.error('Failed to load model info:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchModelInfo();
  }, []);

  const isProductionActive =
    modelInfo?.inference_mode === 'production' && Boolean(modelInfo?.is_connected);
  const metrics = modelInfo?.training_metrics;

  const metricBars = metrics
    ? [
        { label: 'mAP@50', value: metrics.mAP50, color: 'bg-emerald-500' },
        { label: 'mAP@50-95', value: metrics.mAP50_95, color: 'bg-cyan-500' },
        { label: 'Precision', value: metrics.precision, color: 'bg-indigo-500' },
        { label: 'Recall', value: metrics.recall, color: 'bg-amber-500' },
      ].filter((m): m is { label: string; value: number; color: string } => typeof m.value === 'number')
    : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Notice */}
      {isProductionActive ? (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-emerald-700 tracking-wide">
                PRODUCTION MODEL CONNECTED — {metrics?.model_architecture || 'YOLOv8s'}{' '}
                ({metrics?.dataset_size ? `${metrics.dataset_size.toLocaleString()}-Image Dataset` : '50,000-Image Dataset'})
              </h4>
              <p className="text-[11px] text-emerald-700 leading-relaxed">
                Running live 12-class inference via {modelInfo?.engine_name}. Trained on{' '}
                {metrics?.platform || 'HPC GPU infrastructure'} at{' '}
                {metrics?.input_resolution || modelInfo?.input_dimensions || '640x640'} resolution.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchModelInfo}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
              <Server className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-700 tracking-wide">
                HPC TRAINING CLUSTER INTEGRATION SPECIFICATION
              </h4>
              <p className="text-[11px] text-amber-700 leading-relaxed">
                Model weights are configured via the Adapter pattern to switch between DemoInferenceEngine
                and ONNX/PyTorch production engines with zero UI modifications.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchModelInfo}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      )}

      {/* Grid: Active Engine & Deployment Sequence */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Engine Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Active Inference Engine</CardTitle>
                <CardDescription>Current runtime engine and operational profile</CardDescription>
              </div>
              {isProductionActive ? (
                <Badge variant="emerald" size="md">
                  PRODUCTION
                </Badge>
              ) : modelInfo?.inference_mode === 'production' ? (
                <Badge variant="red" size="md">
                  DISCONNECTED
                </Badge>
              ) : (
                <Badge variant="amber" size="md">
                  STANDBY / FALLBACK
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]">
                <span className="text-xs text-[#475569]">Engine Class</span>
                <p className="text-sm font-bold text-[#0f172a] mt-1 font-mono">
                  {modelInfo?.engine_name || 'DemoInferenceEngine'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]">
                <span className="text-xs text-[#475569]">Model Format</span>
                <p className="text-sm font-bold text-[#0f172a] mt-1 font-mono uppercase">
                  {modelInfo?.model_format || 'Simulated'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]">
                <span className="text-xs text-[#475569]">Execution Device</span>
                <p className="text-sm font-bold text-[#0f172a] mt-1">
                  {modelInfo?.device || 'CPU (Development Laptop)'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]">
                <span className="text-xs text-[#475569]">Input Dimensions</span>
                <p className="text-sm font-bold text-[#0f172a] mt-1 font-mono">
                  {modelInfo?.input_dimensions || '640x640'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]">
                <span className="text-xs text-[#475569]">Connection Status</span>
                <p className="text-sm font-bold text-emerald-600 mt-1">
                  {modelInfo?.model_status || 'Unknown'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]">
                <span className="text-xs text-[#475569]">Confidence Cutoff</span>
                <p className="text-sm font-bold text-[#0f172a] mt-1 font-mono">
                  {modelInfo ? `${Math.round(modelInfo.confidence_threshold * 100)}%` : '20%'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] space-y-2">
              <span className="text-xs font-semibold text-[#0f172a] flex items-center gap-2">
                <FileCode className="w-4 h-4 text-emerald-600" />
                Configured Model Path
              </span>
              <p className="text-xs font-mono text-emerald-600 break-all bg-[#0f172a] p-2.5 rounded-lg border border-[#f1f5f9]">
                {modelInfo?.model_path || 'storage/models/rice_weed_detector.onnx'}
              </p>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed">
              {modelInfo?.notes}
            </p>
          </CardContent>
        </Card>

        {/* Production Deployment Sequence */}
        <Card>
          <CardHeader>
            <CardTitle>HPC Deployment Sequence</CardTitle>
            <CardDescription>
              {isProductionActive
                ? 'All production pipeline stages verified'
                : 'Steps to connect the trained model'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {[
                {
                  title: 'HPC / GPU Training',
                  desc: metrics?.platform
                    ? `Trained ${metrics.model_architecture || 'YOLOv8s'} on ${metrics.platform} (${metrics.dataset_size?.toLocaleString() || '50,000'} images).`
                    : 'Train deep learning model on university server GPUs.',
                },
                {
                  title: 'Export Weights',
                  desc: 'Export model weights as ONNX (.onnx) and PyTorch (.pt).',
                },
                {
                  title: 'Place Artifacts in storage/models/',
                  desc: 'Includes weights, data.yaml, and training_metrics.json.',
                },
                {
                  title: 'Production Inference Active',
                  desc: 'INFERENCE_MODE=production configured in .env.',
                },
              ].map((step, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0]"
                >
                  {isProductionActive ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center text-xs font-bold shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <div>
                    <span className="text-xs font-semibold text-[#0f172a] block">{step.title}</span>
                    <p className="text-[11px] text-[#475569] mt-0.5">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real Validation Telemetry from training_metrics.json */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Validation Telemetry & Training Provenance
              </CardTitle>
              <CardDescription>
                Empirical validation metrics loaded from storage/models/training_metrics.json
              </CardDescription>
            </div>
            {metrics && (
              <Badge variant="emerald" size="sm">
                VERIFIED TELEMETRY
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {metrics ? (
            <div className="space-y-6">
              {/* 4 Validation Metric Gauges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {metricBars.map((item) => {
                  const pct = Math.min(100, Math.max(0, item.value * 100));
                  return (
                    <div
                      key={item.label}
                      className="p-4 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#475569]">{item.label}</span>
                        <span className="text-sm font-bold font-mono text-[#0f172a]">
                          {pct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[#f8fafc] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-[#64748b] block">
                        Raw score: {item.value.toFixed(4)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Training Hardware & Dataset Provenance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#475569] block">Architecture</span>
                    <span className="text-xs font-bold text-[#0f172a] font-mono">
                      {metrics.model_architecture || 'YOLOv8s'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] flex items-center gap-3">
                  <Server className="w-4 h-4 text-cyan-700 shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#475569] block">Training Platform</span>
                    <span className="text-xs font-bold text-[#0f172a]">
                      {metrics.platform || 'Kaggle Dual-T4 GPU'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] flex items-center gap-3">
                  <Database className="w-4 h-4 text-indigo-400 shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#475569] block">Training Dataset</span>
                    <span className="text-xs font-bold text-[#0f172a] font-mono">
                      {metrics.dataset_size ? `${metrics.dataset_size.toLocaleString()} images` : '50,000 images'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] flex items-center gap-3">
                  <Layers className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#475569] block">Class Taxonomy</span>
                    <span className="text-xs font-bold text-[#0f172a] font-mono">
                      {metrics.num_classes || modelInfo?.supported_classes.length || 12} Classes ({metrics.input_resolution || '640x640'})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-[#475569] bg-[#f8fafc] rounded-xl border border-[#e2e8f0]">
              Validation telemetry is unavailable in Simulator Standby. Switch to production weights with{' '}
              <code className="text-emerald-600">training_metrics.json</code> to view mAP, Precision, and Recall.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botanical Crop & Weed Taxa Cards */}
      <Card>
        <CardHeader>
          <CardTitle>
            Supported Botanical Classes ({modelInfo?.supported_classes.length || 0})
          </CardTitle>
          <CardDescription>
            Class 0 (Oryza sativa rice crop) and Classes 1–11 (botanical weed species) mapped from data.yaml
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modelInfo?.supported_classes.map((cls, idx) => {
              const classId = cls.class_id ?? idx;
              const isCrop = cls.is_weed === false;
              return (
                <div
                  key={classId}
                  className="p-4 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] hover:border-[#cbd5e1] transition-colors"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-semibold text-[#0f172a]">{cls.name}</h4>
                      {cls.raw_name && (
                        <span className="text-[10px] font-mono text-[#64748b] block">
                          {cls.raw_name}
                        </span>
                      )}
                    </div>
                    <Badge
                      size="sm"
                      variant={
                        isCrop
                          ? 'emerald'
                          : cls.severity === 'high'
                          ? 'red'
                          : cls.severity === 'medium'
                          ? 'amber'
                          : 'blue'
                      }
                    >
                      {isCrop ? 'CROP' : cls.severity.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-xs text-emerald-600 italic font-serif mb-2">
                    {cls.scientific_name}
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-[#64748b] pt-2 border-t border-[#e2e8f0]">
                    <span>Type: {cls.type.toUpperCase()}</span>
                    <span className="font-mono">Class #{classId}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
