import React, { useEffect, useState } from 'react';
import {
  Cpu,
  Server,
  AlertTriangle,
  CheckCircle2,
  Layers,
  ArrowRight,
  HardDrive,
  RefreshCw,
  FileCode,
  Sparkles,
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

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Notice */}
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-900/50 flex items-center justify-center text-amber-300 shrink-0">
            <Server className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-amber-300 tracking-wide">
              HPC TRAINING CLUSTER INTEGRATION SPECIFICATION
            </h4>
            <p className="text-[11px] text-amber-200/80 leading-relaxed">
              Model weights are scheduled to be trained on the university HPC cluster in ~1 week.
              The application architecture uses the Adapter pattern to switch from DemoInferenceEngine to
              ONNX/PyTorch production engine with zero UI modifications.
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

      {/* Grid: Active Engine & Model Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Engine Card */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Active Inference Engine</CardTitle>
                <CardDescription>Current runtime engine and operational profile</CardDescription>
              </div>
              <Badge variant="demo" size="md">
                DEMO MODE
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-[#141C1F] border border-[#222E34]">
                <span className="text-xs text-[#9CA3AF]">Engine Class</span>
                <p className="text-sm font-bold text-[#F3F4F6] mt-1 font-mono">
                  {modelInfo?.engine_name || 'DemoInferenceEngine'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#141C1F] border border-[#222E34]">
                <span className="text-xs text-[#9CA3AF]">Model Format</span>
                <p className="text-sm font-bold text-[#F3F4F6] mt-1 font-mono uppercase">
                  {modelInfo?.model_format || 'Simulated'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#141C1F] border border-[#222E34]">
                <span className="text-xs text-[#9CA3AF]">Execution Device</span>
                <p className="text-sm font-bold text-[#F3F4F6] mt-1">
                  {modelInfo?.device || 'CPU (Development Laptop)'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#141C1F] border border-[#222E34]">
                <span className="text-xs text-[#9CA3AF]">Input Dimensions</span>
                <p className="text-sm font-bold text-[#F3F4F6] mt-1 font-mono">
                  {modelInfo?.input_dimensions || 'Variable (Auto-resized)'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0E1416] border border-[#1E272B] space-y-2">
              <span className="text-xs font-semibold text-[#F3F4F6] flex items-center gap-2">
                <FileCode className="w-4 h-4 text-emerald-400" />
                Configured Model Path
              </span>
              <p className="text-xs font-mono text-emerald-400/90 break-all bg-[#080B0C] p-2.5 rounded-lg border border-[#1A2328]">
                {modelInfo?.model_path || 'storage/models/rice_weed_detector.onnx'}
              </p>
            </div>

            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              {modelInfo?.notes}
            </p>
          </CardContent>
        </Card>

        {/* Future Production Pipeline */}
        <Card>
          <CardHeader>
            <CardTitle>HPC Deployment Sequence</CardTitle>
            <CardDescription>Steps to connect the trained model</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                <span className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                  1
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#F3F4F6] block">HPC Training</span>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    Train deep learning model on university server GPUs.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                <span className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                  2
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#F3F4F6] block">Export Weights</span>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    Export model as ONNX or PyTorch (.onnx or .pt).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                <span className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                  3
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#F3F4F6] block">Drop In File</span>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    Place exported weights in <code className="text-emerald-400">storage/models/</code>.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                <span className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 flex items-center justify-center text-xs font-bold shrink-0">
                  4
                </span>
                <div>
                  <span className="text-xs font-semibold text-[#F3F4F6] block">Toggle Mode</span>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                    Set <code className="text-emerald-400">INFERENCE_MODE=production</code> in <code className="text-emerald-400">.env</code>.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Botanical Weed Taxa Cards */}
      <Card>
        <CardHeader>
          <CardTitle>Supported Weed Taxa & Botanical Classes</CardTitle>
          <CardDescription>
            Target weed species commonly affecting lowland and upland rice crops
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modelInfo?.supported_classes.map((cls, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-[#141C1F] border border-[#222E34] hover:border-[#323E44] transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h4 className="text-sm font-semibold text-[#F3F4F6]">{cls.name}</h4>
                  <Badge
                    size="sm"
                    variant={
                      cls.severity === 'high' ? 'red' : cls.severity === 'medium' ? 'amber' : 'blue'
                    }
                  >
                    {cls.severity.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-xs text-emerald-400 italic font-serif mb-2">
                  {cls.scientific_name}
                </p>
                <div className="flex items-center justify-between text-[11px] text-[#6B7280] pt-2 border-t border-[#1C262A]">
                  <span>Type: {cls.type.toUpperCase()}</span>
                  <span>Target Class #{idx + 1}</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

