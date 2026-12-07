import React, { useEffect, useState } from 'react';
import {
  Save,
  CheckCircle2,
  HardDrive,
  Shield,
  Cpu,
  Trash2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { AppSettings } from '../types';
import {
  clearPersistedDetectionHistory,
  clearWorkspaceState,
  clearMediaBlob,
} from '../utils/storagePersistence';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.20);
  const [inferenceMode, setInferenceMode] = useState('production');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [historyCleared, setHistoryCleared] = useState(false);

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
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      {/* Header */}
      <div className="liquid-glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-[20px] font-semibold text-[#1d1d1f] tracking-[-0.025em]">
            Platform Settings
          </h2>
          <p className="text-xs text-[#1d1d1f]/60 mt-0.5">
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
            <Cpu className="w-4 h-4 text-[#0066cc]" />
            Inference Architecture Configuration
          </CardTitle>
          <CardDescription>Control the active AI inference engine</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div>
            <label className="text-xs font-semibold text-[#1d1d1f] block mb-2.5">
              Inference Mode Selection
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div
                onClick={() => setInferenceMode('production')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all backdrop-blur-md ${
                  inferenceMode === 'production'
                    ? 'bg-white/85 ring-2 ring-[#0071E3] border-white shadow-[0_6px_18px_rgba(0,113,227,0.14)]'
                    : 'bg-white/55 border-white/80 hover:bg-white/75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#0066cc]">PRODUCTION MODE</span>
                  <Badge variant={inferenceMode === 'production' ? 'emerald' : 'neutral'} size="sm">
                    {inferenceMode === 'production' ? 'ACTIVE' : 'READY'}
                  </Badge>
                </div>
                <p className="text-[11px] text-[#1d1d1f]/65 leading-relaxed">
                  Runs real trained YOLOv8s weights (<code className="text-[#0066cc]">rice_weed_detector.onnx</code>)
                  inside <code className="text-[#0066cc]">storage/models/</code> across all 12 botanical classes.
                </p>
              </div>

              <div
                onClick={() => setInferenceMode('demo')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all backdrop-blur-md ${
                  inferenceMode === 'demo'
                    ? 'bg-white/85 ring-2 ring-[#FF9500] border-white shadow-[0_6px_18px_rgba(255,149,0,0.14)]'
                    : 'bg-white/55 border-white/80 hover:bg-white/75'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#1d1d1f]/75">SIMULATOR FALLBACK</span>
                  <Badge variant={inferenceMode === 'demo' ? 'amber' : 'neutral'} size="sm">
                    {inferenceMode === 'demo' ? 'ACTIVE' : 'STANDBY / FALLBACK'}
                  </Badge>
                </div>
                <p className="text-[11px] text-[#1d1d1f]/65 leading-relaxed">
                  Deterministic Excess Green foliage segmentation fallback used only when
                  production weights are offline.
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-semibold text-[#1d1d1f]">Default Confidence Threshold</span>
              <span className="font-mono tabular-nums text-[#0066cc] bg-[#0071E3]/10 border border-[#0071E3]/20 rounded-full px-3 py-0.5 font-semibold">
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
              className="w-full cursor-pointer"
            />
            <span className="text-[11px] text-[#1d1d1f]/55 block mt-2">
              Minimum model score required to log a bounding box candidate.
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Storage and File System */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#0066cc]" />
            Storage &amp; File Validation
          </CardTitle>
          <CardDescription>Data directories and upload limits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80">
            <span className="text-[#1d1d1f]/65">Storage Directory</span>
            <span className="font-mono text-[#1d1d1f] liquid-glass-pill px-3 py-1">
              {settings?.storage_directory || 'storage/'}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80">
            <span className="text-[#1d1d1f]/65">Max Upload Size</span>
            <span className="font-semibold text-[#1d1d1f] font-mono tabular-nums">
              {settings?.max_upload_size_mb || 50} MB
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80">
            <span className="text-[#1d1d1f]/65">Allowed Image Formats</span>
            <span className="font-mono text-[#00A86B] font-semibold">
              {settings?.allowed_image_extensions.join(', ').toUpperCase()}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80">
            <span className="text-[#1d1d1f]/65">Database Engine</span>
            <span className="font-medium text-[#1d1d1f]">{settings?.database_backend}</span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80 gap-3 flex-wrap">
            <div>
              <span className="text-[#1d1d1f] font-medium block">Browser Session &amp; Media Persistence</span>
              <span className="text-[11px] text-[#1d1d1f]/60">
                IndexedDB media blobs &amp; localStorage detection logs persist across refreshes.
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                clearPersistedDetectionHistory();
                clearWorkspaceState('drone_video_workspace');
                clearWorkspaceState('image_detection_workspace');
                void clearMediaBlob('active_drone_video');
                void clearMediaBlob('active_field_image');
                void clearMediaBlob('active_field_annotated_image');
                setHistoryCleared(true);
                setTimeout(() => setHistoryCleared(false), 3000);
              }}
              icon={historyCleared ? <CheckCircle2 className="w-3.5 h-3.5 text-[#00A86B]" /> : <Trash2 className="w-3.5 h-3.5" />}
            >
              {historyCleared ? 'Persisted Cache Cleared' : 'Clear History & Cache'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Security Note */}
      <div className="liquid-glass-panel p-5 text-xs text-[#1d1d1f]/70 flex items-start gap-3">
        <Shield className="w-4 h-4 text-[#0066cc] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-[#1d1d1f]">Security &amp; HPC Portability:</strong> Sensitive environment
          variables and server credentials cannot be altered through client-facing HTTP endpoints. All
          production-grade configuration parameters are governed by standard POSIX environment variables.
        </p>
      </div>
    </div>
  );
};
