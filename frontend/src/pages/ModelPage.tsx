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
        { label: 'mAP@50', value: metrics.mAP50, color: 'bg-[#00A86B]' },
        { label: 'mAP@50-95', value: metrics.mAP50_95, color: 'bg-[#0071E3]' },
        { label: 'Precision', value: metrics.precision, color: 'bg-[#5B4DF5]' },
        { label: 'Recall', value: metrics.recall, color: 'bg-[#FF9500]' },
      ].filter((m): m is { label: string; value: number; color: string } => typeof m.value === 'number')
    : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Top Banner Notice */}
      <div className="liquid-glass-panel p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-[14px] border border-white/80 flex items-center justify-center shrink-0 ${
              isProductionActive ? 'bg-emerald-500/12 text-[#00A86B]' : 'bg-amber-500/12 text-[#FF9500]'
            }`}
          >
            {isProductionActive ? <CheckCircle2 className="w-5 h-5" /> : <Server className="w-5 h-5" />}
          </div>
          <div>
            <h4 className="text-[13.5px] font-semibold text-[#1d1d1f] tracking-[-0.025em] flex items-center gap-2 flex-wrap">
              {isProductionActive
                ? `Production Model Connected — ${metrics?.model_architecture || 'YOLOv8s'}`
                : 'HPC Training Cluster Integration Specification'}
              <Badge variant={isProductionActive ? 'emerald' : 'amber'} size="sm">
                {metrics?.dataset_size ? `${metrics.dataset_size.toLocaleString()} Images` : '50,000 Images'}
              </Badge>
            </h4>
            <p className="text-xs text-[#1d1d1f]/60 leading-relaxed mt-0.5">
              {isProductionActive
                ? `Running live 12-class inference via ${modelInfo?.engine_name}. Trained on ${metrics?.platform || 'HPC GPU infrastructure'} at ${metrics?.input_resolution || modelInfo?.input_dimensions || '640x640'} resolution.`
                : 'Model weights are configured via the Adapter pattern to switch between DemoInferenceEngine and ONNX/PyTorch production engines with zero UI modifications.'}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          onClick={fetchModelInfo}
          icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
        >
          Refresh
        </Button>
      </div>

      {/* Grid: Active Engine & Deployment Sequence */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Active Inference Engine</CardTitle>
                <CardDescription>Current runtime engine and operational profile</CardDescription>
              </div>
              {isProductionActive ? (
                <Badge variant="emerald" size="md">PRODUCTION</Badge>
              ) : modelInfo?.inference_mode === 'production' ? (
                <Badge variant="red" size="md">DISCONNECTED</Badge>
              ) : (
                <Badge variant="amber" size="md">STANDBY / FALLBACK</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
                <span className="text-xs text-[#1d1d1f]/60">Engine Class</span>
                <p className="text-sm font-semibold text-[#1d1d1f] mt-1 font-mono">
                  {modelInfo?.engine_name || 'DemoInferenceEngine'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
                <span className="text-xs text-[#1d1d1f]/60">Model Format</span>
                <p className="text-sm font-semibold text-[#1d1d1f] mt-1 font-mono uppercase">
                  {modelInfo?.model_format || 'Simulated'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
                <span className="text-xs text-[#1d1d1f]/60">Execution Device</span>
                <p className="text-sm font-semibold text-[#1d1d1f] mt-1">
                  {modelInfo?.device || 'CPU (Development Laptop)'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
                <span className="text-xs text-[#1d1d1f]/60">Input Dimensions</span>
                <p className="text-sm font-semibold text-[#1d1d1f] mt-1 font-mono tabular-nums">
                  {modelInfo?.input_dimensions || '640x640'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
                <span className="text-xs text-[#1d1d1f]/60">Connection Status</span>
                <p className="text-sm font-semibold text-[#00A86B] mt-1">
                  {modelInfo?.model_status || 'Unknown'}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-white/60 border border-white/80">
                <span className="text-xs text-[#1d1d1f]/60">Confidence Cutoff</span>
                <p className="text-sm font-semibold text-[#1d1d1f] mt-1 font-mono tabular-nums">
                  {modelInfo ? `${Math.round(modelInfo.confidence_threshold * 100)}%` : '20%'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/60 border border-white/80 space-y-2">
              <span className="text-xs font-semibold text-[#1d1d1f] flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#0066cc]" />
                Configured Model Path
              </span>
              <p className="text-xs font-mono text-[#34C759] break-all bg-[#1d1d1f] p-3 rounded-xl">
                {modelInfo?.model_path || 'storage/models/rice_weed_detector.onnx'}
              </p>
            </div>

            <p className="text-xs text-[#1d1d1f]/60 leading-relaxed">{modelInfo?.notes}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>HPC Deployment Sequence</CardTitle>
            <CardDescription>
              {isProductionActive
                ? 'All production pipeline stages verified'
                : 'Steps to connect the trained model'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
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
                className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/60 border border-white/80"
              >
                {isProductionActive ? (
                  <CheckCircle2 className="w-5 h-5 text-[#00A86B] shrink-0 mt-0.5" />
                ) : (
                  <span className="w-5 h-5 rounded-full bg-[#0071E3]/12 text-[#0066cc] flex items-center justify-center text-xs font-semibold shrink-0">
                    {idx + 1}
                  </span>
                )}
                <div>
                  <span className="text-xs font-semibold text-[#1d1d1f] block">{step.title}</span>
                  <p className="text-[11px] text-[#1d1d1f]/60 mt-0.5">{step.desc}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Real Validation Telemetry */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#0066cc]" />
                Validation Telemetry &amp; Training Provenance
              </CardTitle>
              <CardDescription>
                Empirical validation metrics loaded from storage/models/training_metrics.json
              </CardDescription>
            </div>
            {metrics && <Badge variant="emerald" size="sm">VERIFIED TELEMETRY</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          {metrics ? (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {metricBars.map((item) => {
                  const pct = Math.min(100, Math.max(0, item.value * 100));
                  return (
                    <div
                      key={item.label}
                      className="p-4 rounded-2xl bg-white/60 border border-white/80 space-y-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[#1d1d1f]/60">{item.label}</span>
                        <span className="text-sm font-semibold font-mono tabular-nums text-[#1d1d1f]">
                          {pct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-black/[0.08] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10.5px] font-mono tabular-nums text-[#1d1d1f]/55 block">
                        Raw score: {item.value.toFixed(4)}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-center gap-3">
                  <Cpu className="w-4 h-4 text-[#00A86B] shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#1d1d1f]/60 block">Architecture</span>
                    <span className="text-xs font-semibold text-[#1d1d1f] font-mono">
                      {metrics.model_architecture || 'YOLOv8s'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-center gap-3">
                  <Server className="w-4 h-4 text-[#0071E3] shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#1d1d1f]/60 block">Training Platform</span>
                    <span className="text-xs font-semibold text-[#1d1d1f]">
                      {metrics.platform || 'Kaggle Dual-T4 GPU'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-center gap-3">
                  <Database className="w-4 h-4 text-[#5B4DF5] shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#1d1d1f]/60 block">Training Dataset</span>
                    <span className="text-xs font-semibold text-[#1d1d1f] font-mono tabular-nums">
                      {metrics.dataset_size ? `${metrics.dataset_size.toLocaleString()} images` : '50,000 images'}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 flex items-center gap-3">
                  <Layers className="w-4 h-4 text-[#FF9500] shrink-0" />
                  <div>
                    <span className="text-[11px] text-[#1d1d1f]/60 block">Class Taxonomy</span>
                    <span className="text-xs font-semibold text-[#1d1d1f] font-mono tabular-nums">
                      {metrics.num_classes || modelInfo?.supported_classes.length || 12} Classes ({metrics.input_resolution || '640x640'})
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-xs text-[#1d1d1f]/60 bg-white/50 rounded-2xl">
              Validation telemetry is unavailable in Simulator Standby. Switch to production weights with{' '}
              <code className="text-[#0066cc]">training_metrics.json</code> to view mAP, Precision, and Recall.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Botanical Crop & Weed Taxa Cards */}
      <Card>
        <CardHeader>
          <CardTitle>
            Supported Botanical Classes (<span className="font-mono tabular-nums">{modelInfo?.supported_classes.length || 0}</span>)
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
                  className="p-4 rounded-2xl bg-white/60 hover:bg-white/85 backdrop-blur-md border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <h4 className="text-sm font-semibold text-[#1d1d1f]">{cls.name}</h4>
                      {cls.raw_name && (
                        <span className="text-[10.5px] font-mono text-[#1d1d1f]/55 block">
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
                  <p className="text-xs text-[#00A86B] italic mb-2">{cls.scientific_name}</p>
                  <div className="flex items-center justify-between text-[11px] text-[#1d1d1f]/60 pt-2 border-t border-white/60">
                    <span>Type: {cls.type.toUpperCase()}</span>
                    <span className="font-mono tabular-nums">Class #{classId}</span>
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
