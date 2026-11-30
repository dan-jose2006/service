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

export const DetectionPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'video'>('image');
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.40);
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
      <div className="p-4 rounded-xl bg-gradient-to-r from-[#17142A] via-[#151722] to-[#12181B] border border-[#2D2A4A] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#5B4DF5]/20 border border-[#5B4DF5]/40 flex items-center justify-center text-[#818CF8] shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#E0E7FF] tracking-wide flex items-center gap-2">
              PINPOINTED WEED & CROP DETECTION WORKSPACE
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#5B4DF5]/30 text-[#A5B4FC] border border-[#5B4DF5]/50">
                Precision Foliage Segmentation
              </span>
            </h4>
            <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
              Detects plant clusters with pinpointed bounding boxes. Weeds are labeled with action pills (e.g.{' '}
              <span className="text-[#818CF8] font-semibold">waterhemp · spray</span> or{' '}
              <span className="text-red-400 font-semibold">severe weed · spray</span>), and crops are tagged with lavender{' '}
              <span className="text-[#C4B5FD] font-semibold">crop</span> indicators.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={loadReferenceFieldImage}
            icon={<Target className="w-3.5 h-3.5 text-[#818CF8]" />}
            className="border-[#4338CA]/50 hover:border-[#6366F1]"
          >
            Load Field Row (Pinpoint Preset)
          </Button>
        </div>
      </div>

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
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#5B4DF5]/20 text-[#A5B4FC] border border-[#5B4DF5]/40 font-mono">
                        {analysisResult.weed_detections} weeds
                      </span>
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#A78BFA]/20 text-[#DDD6FE] border border-[#A78BFA]/40 font-mono">
                        {analysisResult.total_detections - analysisResult.weed_detections} crops
                      </span>
                    </div>
                  )}
                </div>

                {/* View Mode Switcher */}
                {analysisResult && (
                  <div className="flex items-center rounded-lg bg-[#0E1416] p-1 border border-[#222E34] text-xs">
                    <button
                      onClick={() => setViewMode('annotated')}
                      className={`px-3 py-1 rounded-md transition-colors ${
                        viewMode === 'annotated'
                          ? 'bg-[#5B4DF5] text-white font-medium shadow-sm'
                          : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      Annotated View
                    </button>
                    <button
                      onClick={() => setViewMode('original')}
                      className={`px-3 py-1 rounded-md transition-colors ${
                        viewMode === 'original'
                          ? 'bg-[#1A2328] text-white font-medium'
                          : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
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
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-[#263238] hover:border-[#5B4DF5]/60 rounded-xl bg-[#0E1315]/60 hover:bg-[#12191C]/70 transition-all cursor-pointer group min-h-[380px]"
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#5B4DF5]/10 border border-[#5B4DF5]/30 flex items-center justify-center text-[#818CF8] group-hover:scale-105 transition-transform mb-4 shadow-lg shadow-[#5B4DF5]/20">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#F3F4F6] mb-1">
                    Drag and drop your field survey photo or video
                  </h3>
                  <p className="text-xs text-[#9CA3AF] mb-4 text-center max-w-sm">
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
                <div className="relative rounded-xl overflow-hidden bg-[#0A0D0E] border border-[#1E272B] flex items-center justify-center min-h-[440px]">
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
                    <span className="text-[11px] px-2.5 py-1 rounded-md bg-[#0B0F10]/85 backdrop-blur-md border border-[#222E34] text-[#F3F4F6] font-mono">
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
            <div className="p-4 border-t border-[#1E272B] bg-[#0E1416]/50 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleStartAnalysis}
                  disabled={!selectedFile || isAnalyzing}
                  isLoading={isAnalyzing}
                  icon={<Sparkles className="w-4 h-4" />}
                  className="bg-[#5B4DF5] hover:bg-[#4F46E5] text-white border-0 shadow-lg shadow-[#5B4DF5]/20"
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
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-800/60 text-xs text-red-300 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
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
                <Palette className="w-4 h-4 text-[#818CF8]" />
                Pinpointed Box Color Mapping
              </CardTitle>
              <CardDescription>Matching high-precision commercial ag platforms</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#5B4DF5]" />
                  <span className="font-semibold text-[#F3F4F6]">Royal Blue / Violet</span>
                </div>
                <span className="text-[10px] text-[#A5B4FC] font-mono">weed · spray</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
                  <span className="font-semibold text-[#F3F4F6]">Vibrant Crimson / Red</span>
                </div>
                <span className="text-[10px] text-red-300 font-mono">high severity</span>
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#A78BFA]" />
                  <span className="font-semibold text-[#F3F4F6]">Soft Lavender Pill</span>
                </div>
                <span className="text-[10px] text-[#DDD6FE] font-mono">crop tag</span>
              </div>
            </CardContent>
          </Card>

          {/* Analysis Parameters Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                Sensitivity Threshold
              </CardTitle>
              <CardDescription>Minimum detection confidence cutoff</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[#9CA3AF]">Confidence Level</span>
                  <span className="font-mono text-emerald-400 font-semibold">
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
                  className="w-full accent-[#5B4DF5] cursor-pointer bg-[#1A2328] h-1.5 rounded-lg"
                />
              </div>
            </CardContent>
          </Card>

          {/* Detections Summary & Class List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Localized Plant Targets</span>
                {analysisResult && (
                  <span className="text-xs font-mono font-normal text-[#9CA3AF]">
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
                    <div className="p-2.5 rounded-lg bg-[#5B4DF5]/10 border border-[#5B4DF5]/30">
                      <span className="text-[10px] text-[#A5B4FC] uppercase font-semibold">Weeds Target</span>
                      <p className="text-xl font-bold text-[#C7D2FE]">
                        {analysisResult.weed_detections}
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#141C1F] border border-[#222E34]">
                      <span className="text-[10px] text-[#9CA3AF] uppercase font-semibold">Crops Verified</span>
                      <p className="text-xl font-bold text-[#A78BFA]">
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
                          className={`p-3 rounded-xl border transition-all cursor-pointer ${
                            selectedDetection === det
                              ? isWeed
                                ? 'bg-[#5B4DF5]/20 border-[#5B4DF5]'
                                : 'bg-[#A78BFA]/20 border-[#A78BFA]'
                              : 'bg-[#141C1F] border-[#222E34] hover:border-[#323E44]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div>
                              <span
                                className={`text-xs font-bold block ${
                                  isWeed ? 'text-[#818CF8]' : 'text-[#DDD6FE]'
                                }`}
                              >
                                {det.class_label}
                              </span>
                              {det.scientific_name && (
                                <span className="text-[10px] text-[#9CA3AF] italic font-serif">
                                  {det.scientific_name}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-mono font-bold text-[#F3F4F6] shrink-0">
                              {(det.confidence * 100).toFixed(1)}%
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-[#6B7280] mt-2 pt-2 border-t border-[#1C262A]">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                                isWeed
                                  ? 'bg-[#5B4DF5]/20 text-[#C7D2FE] border border-[#5B4DF5]/40'
                                  : 'bg-[#A78BFA]/20 text-[#DDD6FE] border border-[#A78BFA]/40'
                              }`}
                            >
                              {isWeed ? 'ACTION REQUIRED' : 'BENIGN CROP'}
                            </span>
                            <span className="font-mono text-[10px]">
                              [{(det.bbox.x * 100).toFixed(0)}%, {(det.bbox.y * 100).toFixed(0)}%]
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[#6B7280]">
                  <Target className="w-8 h-8 text-[#263238] mx-auto mb-2" />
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
