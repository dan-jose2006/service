import React, { useState, useRef } from 'react';
import { useDetection } from '../context/DetectionContext';
import {
  Upload,
  Sparkles,
  Download,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Clock,
  Eye,
  FileImage,
  Info,
  Maximize2,
  ZoomIn,
  Target,
  Palette,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Analysis, DetectionItem } from '../types';

interface DetectionPageProps {
  mode?: 'detection' | 'classification';
}

const TAXONOMY_HERBICIDE_GUIDE = [
  { id: 0, raw: 'Oryza_sativa_Rice', common: 'Rice Crop', type: 'CROP', severity: 'PRESERVE', herbicide: 'Target Crop — Avoid Spraying' },
  { id: 1, raw: 'Alternanthera_philoxeroide', common: 'Alligator Weed', type: 'BROADLEAF', severity: 'HIGH', herbicide: '2,4-D / Bispyribac-sodium' },
  { id: 2, raw: 'Centella_asiatica', common: 'Asiatic Pennywort', type: 'BROADLEAF', severity: 'MEDIUM', herbicide: 'Metsulfuron-methyl' },
  { id: 3, raw: 'Commelina_benghalensis', common: 'Tropical Spiderwort', type: 'BROADLEAF', severity: 'HIGH', herbicide: 'Carfentrazone-ethyl' },
  { id: 4, raw: 'Cyperus_ochraceus', common: 'Pond Flat Sedge', type: 'SEDGE', severity: 'HIGH', herbicide: 'Halosulfuron-methyl' },
  { id: 5, raw: 'Fimbristylis_littoralis', common: 'Globe Fringerush', type: 'SEDGE', severity: 'HIGH', herbicide: 'Pyrazosulfuron-ethyl' },
  { id: 6, raw: 'Ipomoea_aquatic', common: 'Water Spinach', type: 'BROADLEAF', severity: 'MEDIUM', herbicide: '2,4-D Amine (spot)' },
  { id: 7, raw: 'Marsilea_minuta', common: 'Dwarf Waterclover', type: 'FERN', severity: 'MEDIUM', herbicide: 'Oxadiargyl / Pretilachlor' },
  { id: 8, raw: 'Panicum_repens', common: 'Torpedograss', type: 'GRASS', severity: 'HIGH', herbicide: 'Cyhalofop-butyl' },
  { id: 9, raw: 'Paspalum_scrobiculatum', common: 'Kodo Millet', type: 'GRASS', severity: 'HIGH', herbicide: 'Fenoxaprop-P-ethyl' },
  { id: 10, raw: 'Pteris_vittata', common: 'Chinese Brake Fern', type: 'FERN', severity: 'MEDIUM', herbicide: 'Spot Mechanical / Bensulfuron' },
  { id: 11, raw: 'Synedrella_nodiflora', common: 'Cinderella Weed', type: 'BROADLEAF', severity: 'MEDIUM', herbicide: 'Ethoxysulfuron' },
];

export const DetectionPage: React.FC<DetectionPageProps> = ({ mode = 'detection' }) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'video'>('image');
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.20);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<Analysis | null>(null);
  const [viewMode, setViewMode] = useState<'annotated' | 'original'>('annotated');
  const [selectedDetection, setSelectedDetection] = useState<DetectionItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const isVideo = file.type.startsWith('video/');
      setSelectedFile(file);
      setFileType(isVideo ? 'video' : 'image');
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setErrorMsg(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const isVideo = file.type.startsWith('video/');
      setSelectedFile(file);
      setFileType(isVideo ? 'video' : 'image');
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setErrorMsg(null);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleStartAnalysis = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      if (fileType === 'video') {
        // Video: forward to video analysis endpoint and show keyframe result
        const res = await api.analyzeVideo(selectedFile, 12);
        // Map video result into an Analysis-compatible shape for display
        const mapped: Analysis = {
          id: res.analysis_id,
          filename: res.filename,
          original_url: res.video_url,
          annotated_url: res.keyframe_annotated_url,
          analysis_type: 'video',
          total_detections: res.total_weed_detections + (res.frames?.reduce((s: number, f: any) => s + (f.detections?.filter((d: any) => !d.is_weed).length || 0), 0) || 0),
          weed_detections: res.total_weed_detections,
          confidence_avg: res.avg_confidence,
          inference_mode: res.is_demo ? 'demo' : 'production',
          processing_time_ms: res.processing_time_ms,
          image_width: 1280,
          image_height: 720,
          status: 'completed',
          error_message: undefined,
          batch_id: undefined,
          created_at: new Date().toISOString(),
          detections: res.frames?.[0]?.detections?.map((d: any, i: number) => ({
            id: i + 1,
            class_label: d.class_label,
            scientific_name: d.scientific_name,
            confidence: d.confidence,
            bbox: d.bbox,
            is_weed: d.is_weed,
            severity_level: d.severity_level,
            area_ratio: d.area_ratio,
            metadata: d.metadata,
          })) || [],
        };
        setAnalysisResult(mapped);
        setViewMode('annotated');
      } else {
        const result = await api.analyzeImage(selectedFile, confidenceThreshold, 'image');
        setAnalysisResult(result);
        setViewMode('annotated');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setFileType('image');
    setAnalysisResult(null);
    setErrorMsg(null);
    setSelectedDetection(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Load the exact reference field row image
  const loadReferenceFieldImage = async () => {
    try {
      const res = await fetch('/sample_field.jpg');
      const blob = await res.blob();
      const file = new File([blob], 'crop_row_weed_survey.jpg', { type: 'image/jpeg' });
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setErrorMsg(null);
    } catch (e) {
      // Fallback generator
      loadSamplePaddyImage();
    }
  };

  // Fallback synthetic paddy generator
  const loadSamplePaddyImage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 600);
      grad.addColorStop(0, '#1c3a27');
      grad.addColorStop(0.5, '#2e5d3c');
      grad.addColorStop(1, '#3b4d28');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 600);

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      for (let r = 80; r < 580; r += 45) {
        ctx.beginPath();
        ctx.moveTo(0, r);
        for (let x = 0; x < 800; x += 30) {
          ctx.lineTo(x, r + Math.sin(x / 20) * 8);
        }
        ctx.stroke();
      }

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(220, 240, 35, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(560, 380, 40, 0, Math.PI * 2);
      ctx.fill();

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], 'synthetic_rice_field.jpg', { type: 'image/jpeg' });
          setSelectedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
          setAnalysisResult(null);
          setErrorMsg(null);
        }
      }, 'image/jpeg');
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Notice */}
      <div className="relative overflow-hidden p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-emerald-500 to-teal-600" />
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/30 flex items-center justify-center shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-[11.5px] font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              PINPOINTED WEED & CROP DETECTION WORKSPACE
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-medium">
                Precision Foliage Segmentation
              </span>
            </h4>
            <p className="text-[11px] text-[#475569] leading-relaxed">
              Detects plant clusters with pinpointed bounding boxes. Weeds are labeled with action pills (e.g.{' '}
              <span className="text-[#4f46e5] font-semibold">waterhemp · spray</span> or{' '}
              <span className="text-red-600 font-semibold">severe weed · spray</span>), and crops are tagged with lavender{' '}
              <span className="text-[#6d28d9] font-semibold">crop</span> indicators.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={loadReferenceFieldImage}
            icon={<Target className="w-3.5 h-3.5 text-[#4f46e5]" />}
            className="border-indigo-200 hover:border-indigo-400 text-indigo-700 bg-indigo-50/50 hover:bg-indigo-50"
          >
            Load Field Row (Pinpoint Preset)
          </Button>
        </div>
      </div>

      {/* 12-Class Botanical Taxonomy & Selective Herbicide Guide (Weed Classification View) */}
      {mode === 'classification' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  12-Class Botanical Taxonomy & Selective Herbicide Guide (data.yaml)
                </CardTitle>
                <CardDescription>
                  Class 0 (Oryza sativa crop) and Classes 1–11 botanical weed species with targeted treatment guidance
                </CardDescription>
              </div>
              <Badge variant="emerald" size="sm">12 CLASSES</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {TAXONOMY_HERBICIDE_GUIDE.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold text-[#0f172a] truncate">
                      #{item.id} {item.common}
                    </span>
                    <Badge
                      size="sm"
                      variant={item.id === 0 ? 'emerald' : item.severity === 'HIGH' ? 'red' : 'amber'}
                    >
                      {item.severity}
                    </Badge>
                  </div>
                  <p className="text-[10px] font-mono text-[#64748b] truncate">{item.raw}</p>
                  <div className="flex items-center justify-between text-[10px] pt-1 border-t border-[#e2e8f0]">
                    <span className="text-[#475569]">{item.type}</span>
                    <span className="text-emerald-600 font-medium truncate ml-2">{item.herbicide}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Image Workspace (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Card className="overflow-hidden">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CardTitle>Pinpointed Image Workspace</CardTitle>
                  {analysisResult && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#5B4DF5]/20 text-[#4338ca] border border-[#5B4DF5]/40 font-mono">
                        {analysisResult.weed_detections} weeds
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#A78BFA]/20 text-[#6d28d9] border border-[#A78BFA]/40 font-mono">
                        {analysisResult.total_detections - analysisResult.weed_detections} crops
                      </span>
                    </div>
                  )}
                </div>

                {/* View Mode Switcher */}
                {analysisResult && (
                  <div className="flex items-center rounded-lg bg-[#f8fafc] p-1 border border-[#e2e8f0] text-xs">
                    <button
                      onClick={() => setViewMode('annotated')}
                      className={`px-3 py-1 rounded-md transition-colors ${
                        viewMode === 'annotated'
                          ? 'bg-[#5B4DF5] text-white font-medium shadow-sm'
                          : 'text-[#475569] hover:text-[#0f172a]'
                      }`}
                    >
                      Annotated View
                    </button>
                    <button
                      onClick={() => setViewMode('original')}
                      className={`px-3 py-1 rounded-md transition-colors ${
                        viewMode === 'original'
                          ? 'bg-white text-slate-900 font-medium shadow-sm ring-1 ring-slate-200'
                          : 'text-[#475569] hover:text-[#0f172a]'
                      }`}
                    >
                      Original
                    </button>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-4">
              {/* Image View or Drop Zone */}
              {!previewUrl ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-[#cbd5e1] hover:border-[#5B4DF5]/60 rounded-xl bg-[#ffffff]/60 hover:bg-[#f1f5f9]/70 transition-all cursor-pointer group min-h-[380px]"
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#5B4DF5]/10 border border-[#5B4DF5]/30 flex items-center justify-center text-[#4f46e5] group-hover:scale-105 transition-transform mb-4 shadow-lg shadow-[#5B4DF5]/20">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#0f172a] mb-1">
                    Drag and drop your field survey photo or video
                  </h3>
                  <p className="text-xs text-[#475569] mb-4 text-center max-w-sm">
                    Supports JPG, PNG, WEBP images and MP4/MOV/AVI videos. Pinpointed vision segmentation identifies weeds and crops automatically.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                      Browse Photo / Video
                    </Button>
                    <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); loadReferenceFieldImage(); }}>
                      Try Pinpoint Preset
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="relative rounded-xl hud-bezel overflow-hidden flex items-center justify-center min-h-[440px]">
                  <span className="hud-corner border-l-2 border-t-2 left-3 top-3 rounded-tl" />
                  <span className="hud-corner border-r-2 border-t-2 right-3 top-3 rounded-tr" />
                  <span className="hud-corner border-l-2 border-b-2 left-3 bottom-3 rounded-bl" />
                  <span className="hud-corner border-r-2 border-b-2 right-3 bottom-3 rounded-br" />
                  {/* Media Display: Video Preview or Annotated/Original Image */}
                  {fileType === 'video' && (!analysisResult || viewMode === 'original') ? (
                    <video
                      src={previewUrl}
                      controls
                      autoPlay
                      muted
                      loop
                      className="max-h-[580px] w-auto max-w-full object-contain rounded-lg"
                    />
                  ) : (
                    <img
                      src={
                        analysisResult && viewMode === 'annotated' && analysisResult.annotated_url
                          ? analysisResult.annotated_url
                          : previewUrl
                      }
                      alt="Field crop and weed view"
                      className="max-h-[580px] w-auto max-w-full object-contain rounded-lg"
                    />
                  )}

                  {/* Top-Right Badges */}
                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <span className="text-[10.5px] px-2.5 py-1 rounded-md bg-slate-950/80 backdrop-blur-md border border-white/15 text-white/90 font-mono tabular-nums tracking-tight">
                      {analysisResult
                        ? `${analysisResult.image_width} × ${analysisResult.image_height}`
                        : selectedFile?.name}
                    </span>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/x-msvideo"
                className="hidden"
                onChange={handleFileChange}
              />
            </CardContent>

            {/* Bottom Workspace Action Bar */}
            <div className="p-4 border-t border-[#e2e8f0] bg-[#f8fafc]/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleStartAnalysis}
                  disabled={!selectedFile || isAnalyzing}
                  isLoading={isAnalyzing}
                  icon={<Sparkles className="w-4 h-4" />}
                  className="shadow-[0_8px_22px_-10px_rgba(5,150,105,0.85)]"
                >
                  {isAnalyzing ? 'Detecting Pinpointed Targets...' : 'Run Pinpoint AI Detection'}
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={handleReset}
                  disabled={!selectedFile}
                  icon={<RotateCcw className="w-4 h-4" />}
                >
                  Reset
                </Button>
              </div>

              {analysisResult && (
                <div className="flex items-center gap-2">
                  <a
                    href={analysisResult.annotated_url || '#'}
                    download={`riceguard_pinpoint_${analysisResult.id}.jpg`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="secondary" size="md" icon={<Download className="w-4 h-4" />}>
                      Download Annotated Box Image
                    </Button>
                  </a>
                </div>
              )}
            </div>
          </Card>

          {/* Error Message if any */}
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Right Column: Parameters & Detections List (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Annotation Style Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xs">
                <Palette className="w-4 h-4 text-[#4f46e5]" />
                Pinpointed Box Color Mapping
              </CardTitle>
              <CardDescription>Matching high-precision commercial ag platforms</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#5B4DF5]" />
                  <span className="font-semibold text-[#0f172a]">Royal Blue / Violet</span>
                </div>
                <span className="text-[10px] text-[#4338ca] font-mono">weed · spray</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
                  <span className="font-semibold text-[#0f172a]">Vibrant Crimson / Red</span>
                </div>
                <span className="text-[10px] text-red-700 font-mono">high severity</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#A78BFA]" />
                  <span className="font-semibold text-[#0f172a]">Soft Lavender Pill</span>
                </div>
                <span className="text-[10px] text-[#6d28d9] font-mono">crop tag</span>
              </div>
            </CardContent>
          </Card>

          {/* Analysis Parameters Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" />
                Sensitivity Threshold
              </CardTitle>
              <CardDescription>Minimum detection confidence cutoff</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-slate-500 font-medium">Confidence Level</span>
                  <span className="font-mono tabular-nums text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5 font-semibold">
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
                  className="w-full cursor-pointer h-1.5 rounded-full"
                />
                <div className="flex justify-between text-[9px] text-slate-400 font-mono mt-1.5 tracking-tight">
                  <span>0.10 · PERMISSIVE</span>
                  <span>0.95 · STRICT</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Detections Summary & Class List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Localized Plant Targets</span>
                {analysisResult && (
                  <span className="text-xs font-mono font-normal text-[#475569]">
                    {analysisResult.processing_time_ms.toFixed(0)} ms
                  </span>
                )}
              </CardTitle>
              <CardDescription>
                {analysisResult
                  ? `Identified ${analysisResult.total_detections} individual plants`
                  : 'Awaiting image analysis'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analysisResult ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-indigo-50 border border-indigo-200">
                      <span className="text-[9px] text-indigo-600 uppercase font-bold tracking-wider">Weeds Target</span>
                      <p className="text-xl font-bold text-indigo-800 font-mono tabular-nums">
                        {analysisResult.weed_detections}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200">
                      <span className="text-[9px] text-purple-600 uppercase font-bold tracking-wider">Crops Verified</span>
                      <p className="text-xl font-bold text-purple-800 font-mono tabular-nums">
                        {analysisResult.total_detections - analysisResult.weed_detections}
                      </p>
                    </div>
                  </div>

                  {/* List of Detections */}
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {analysisResult.detections.map((det, idx) => {
                      const isWeed = det.is_weed;
                      return (
                        <div
                          key={idx}
                          onClick={() => setSelectedDetection(det)}
                          className={`relative overflow-hidden rounded-xl border pl-3.5 pr-3 py-2.5 transition-all duration-200 cursor-pointer ${
                            selectedDetection === det
                              ? isWeed
                                ? 'bg-indigo-50/90 border-indigo-400 shadow-sm'
                                : 'bg-purple-50/90 border-purple-400 shadow-sm'
                              : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-sm'
                          }`}
                        >
                          <span
                            className={`absolute left-0 top-0 bottom-0 w-[3px] ${
                              isWeed
                                ? String(det.severity_level || '').toLowerCase() === 'high'
                                  ? 'bg-red-500'
                                  : 'bg-indigo-500'
                                : 'bg-purple-400'
                            }`}
                          />
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span
                                className={`text-xs font-semibold block truncate tracking-tight ${
                                  isWeed ? 'text-indigo-800' : 'text-purple-800'
                                }`}
                              >
                                {det.class_label}
                              </span>
                              {det.scientific_name && (
                                <span className="text-[10px] text-slate-400 italic">
                                  {det.scientific_name}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span className="text-[11px] font-mono tabular-nums font-bold text-slate-900">
                                {(det.confidence * 100).toFixed(1)}%
                              </span>
                              <div className="h-1 w-14 rounded-full bg-slate-100 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    det.confidence >= 0.9
                                      ? 'bg-emerald-500'
                                      : det.confidence >= 0.75
                                        ? 'bg-amber-500'
                                        : 'bg-red-500'
                                  }`}
                                  style={{ width: `${Math.min(100, det.confidence * 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span
                              className={`text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded ${
                                isWeed
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : 'bg-purple-100 text-purple-700'
                              }`}
                            >
                              {isWeed ? 'ACTION REQUIRED' : 'BENIGN CROP'}
                            </span>
                            <span className="font-mono tabular-nums text-[9.5px] text-slate-400">
                              [{(det.bbox.x * 100).toFixed(0)}%, {(det.bbox.y * 100).toFixed(0)}%]
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[#64748b]">
                  <Target className="w-8 h-8 text-[#cbd5e1] mx-auto mb-2" />
                  Upload an image and click <strong>Run Pinpoint AI Detection</strong> to view pinpointed boxes.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
