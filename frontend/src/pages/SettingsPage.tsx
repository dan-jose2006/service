import React, { useEffect, useState } from 'react';
import {
  Settings as SettingsIcon,
  Save,
  CheckCircle2,
  HardDrive,
  Shield,
  Cpu,
  Layers,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { AppSettings } from '../types';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.20);
  const [inferenceMode, setInferenceMode] = useState('production');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await api.getSettings();
        setSettings(data);
        setConfidenceThreshold(data.confidence_threshold);
        setInferenceMode(data.inference_mode);
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      await api.updateSettings({
        confidence_threshold: confidenceThreshold,
        inference_mode: inferenceMode,
        theme_preference: 'dark',
      });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to update settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-xl bg-[#ffffff] border border-[#e2e8f0]">
        <div>
          <h2 className="text-xl font-bold text-[#0f172a] tracking-tight">Platform Settings</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Configure application runtime behavior, inference mode, and storage parameters
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={handleSave}
          isLoading={isSaving}
          icon={saveSuccess ? <CheckCircle2 className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
        >
          {saveSuccess ? 'Saved Changes' : 'Save Preferences'}
        </Button>
      </div>

      {/* Inference & Detection Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-emerald-600" />
            Inference Architecture Configuration
          </CardTitle>
          <CardDescription>Control the active AI inference engine</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Inference Mode Toggle */}
          <div>
            <label className="text-xs font-semibold text-[#0f172a] block mb-2">
              Inference Mode Selection
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => setInferenceMode('production')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  inferenceMode === 'production'
                    ? 'bg-emerald-50 border-emerald-500/70'
                    : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-[#cbd5e1]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-emerald-600">PRODUCTION MODE</span>
                  <Badge variant={inferenceMode === 'production' ? 'emerald' : 'neutral'} size="sm">
                    {inferenceMode === 'production' ? 'ACTIVE' : 'READY'}
                  </Badge>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  Runs real trained YOLOv8s weights (<code className="text-emerald-600">rice_weed_detector.onnx</code>)
                  inside <code className="text-emerald-600">storage/models/</code> across all 12 botanical classes.
                </p>
              </div>

              <div
                onClick={() => setInferenceMode('demo')}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  inferenceMode === 'demo'
                    ? 'bg-amber-50 border-amber-500/70'
                    : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-[#cbd5e1]'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[#475569]">SIMULATOR FALLBACK</span>
                  <Badge variant={inferenceMode === 'demo' ? 'amber' : 'neutral'} size="sm">
                    {inferenceMode === 'demo' ? 'ACTIVE' : 'STANDBY / FALLBACK'}
                  </Badge>
                </div>
                <p className="text-[11px] text-[#475569] leading-relaxed">
                  Deterministic Excess Green foliage segmentation fallback used only when
                  production weights are offline.
                </p>
              </div>
            </div>
          </div>

          {/* Confidence Slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-[#0f172a]">Default Confidence Threshold</span>
              <span className="font-mono text-emerald-600 font-bold">
                {Math.round(confidenceThreshold * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.10"
              max="0.95"
              step="0.05"
              value={confidenceThreshold}
              onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer bg-[#f1f5f9] h-1.5 rounded-lg"
            />
            <span className="text-[11px] text-[#64748b] block mt-1">
              Minimum model score required to log a bounding box candidate.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Storage and File System */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-emerald-600" />
            Storage & File Validation
          </CardTitle>
          <CardDescription>Data directories and upload limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Storage Directory</span>
            <span className="font-mono text-[#0f172a] bg-[#f8fafc] px-2 py-1 rounded border border-[#e2e8f0]">
              {settings?.storage_directory || 'storage/'}
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Max Upload Size</span>
            <span className="font-semibold text-[#0f172a]">
              {settings?.max_upload_size_mb || 50} MB
            </span>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-[#e2e8f0]">
            <span className="text-[#475569]">Allowed Image Formats</span>
            <span className="font-mono text-emerald-600">
              {settings?.allowed_image_extensions.join(', ').toUpperCase()}
            </span>
          </div>

          <div className="flex items-center justify-between py-2">
            <span className="text-[#475569]">Database Engine</span>
            <span className="font-medium text-[#0f172a]">{settings?.database_backend}</span>
          </div>
        </CardContent>
      </Card>

      {/* Security Note */}
      <div className="p-4 rounded-xl bg-[#ffffff] border border-[#e2e8f0] text-xs text-[#475569] flex items-start gap-3">
        <Shield className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#0f172a]">Security & HPC Portability:</strong> Sensitive environment
          variables and server credentials cannot be altered through client-facing HTTP endpoints. All
          production-grade configuration parameters are governed by standard POSIX environment variables.
        </p>
      </div>
    </div>
  );
};

