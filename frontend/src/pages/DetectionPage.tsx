import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Sparkles,
  Download,
  RotateCcw,
  Sliders,
  AlertTriangle,
  Target,
  Palette,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Analysis, DetectionItem } from '../types';
import {
  saveMediaBlob,
  loadMediaBlob,
  clearMediaBlob,
  saveWorkspaceState,
  loadWorkspaceState,
  clearWorkspaceState,
  appendDetectionHistoryLog,
} from '../utils/storagePersistence';

const IMAGE_MEDIA_KEY = 'active_field_image';
const IMAGE_ANNOTATED_MEDIA_KEY = 'active_field_annotated_image';
const IMAGE_WORKSPACE_KEY = 'image_detection_workspace';
const IMAGE_ENGINE_VERSION = 2;

async function dataUrlToBlob(url?: string | null): Promise<Blob | null> {
  if (!url || !url.startsWith('data:')) return null;
  try {
    const res = await fetch(url);
    return await res.blob();
  } catch {
    return null;
  }
}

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
  const [sessionRestored, setSessionRestored] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasHydratedRef = useRef<boolean>(false);

  // Restore saved image/video blob and detection workspace from IndexedDB + localStorage on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const savedState = loadWorkspaceState<any>(IMAGE_WORKSPACE_KEY);
      const mediaKey = savedState?.mediaKey || IMAGE_MEDIA_KEY;
      let mediaRecord = await loadMediaBlob(mediaKey);
      if (!mediaRecord && mediaKey !== IMAGE_MEDIA_KEY) {
        mediaRecord = await loadMediaBlob(IMAGE_MEDIA_KEY);
      }

      const annotatedMediaKey = savedState?.annotatedMediaKey || IMAGE_ANNOTATED_MEDIA_KEY;
      let annotatedRecord = await loadMediaBlob(annotatedMediaKey);
      if (!annotatedRecord && annotatedMediaKey !== IMAGE_ANNOTATED_MEDIA_KEY) {
        annotatedRecord = await loadMediaBlob(IMAGE_ANNOTATED_MEDIA_KEY);
      }

      if (!active) return;

      let restoredSomething = false;

      if (mediaRecord?.blob) {
        const mimeType = mediaRecord.mimeType || mediaRecord.blob.type || 'image/jpeg';
        const restoredFile = new File(
          [mediaRecord.blob],
          mediaRecord.name || savedState?.filename || 'field_survey.jpg',
          { type: mimeType }
        );
        setSelectedFile(restoredFile);
        setFileType(savedState?.fileType || (mimeType.startsWith('video/') ? 'video' : 'image'));
        setPreviewUrl(mediaRecord.url);
        restoredSomething = true;
      } else if (savedState?.analysisResult?.original_url) {
        setPreviewUrl(savedState.analysisResult.original_url);
      }

      if (savedState) {
        if (typeof savedState.confidenceThreshold === 'number') {
          setConfidenceThreshold(savedState.confidenceThreshold);
        }
        if (savedState.viewMode === 'annotated' || savedState.viewMode === 'original') {
          setViewMode(savedState.viewMode);
        }
        if (savedState.analysisResult && savedState.engineVersion === IMAGE_ENGINE_VERSION) {
          const restoredAnalysis: Analysis = {
            ...savedState.analysisResult,
            annotated_url:
              annotatedRecord?.url || savedState.analysisResult.annotated_url || '',
          };
          setAnalysisResult(restoredAnalysis);
          restoredSomething = true;
        }
      }

      if (restoredSomething) {
        setSessionRestored(true);
      }
      hasHydratedRef.current = true;
    })();

    return () => {
      active = false;
    };
  }, []);

  // Persist workspace view/threshold changes after initial hydration
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    if (!selectedFile && !analysisResult) return;
    const prev = loadWorkspaceState<any>(IMAGE_WORKSPACE_KEY);
    saveWorkspaceState(IMAGE_WORKSPACE_KEY, {
      engineVersion: IMAGE_ENGINE_VERSION,
      filename: selectedFile?.name || prev?.filename || 'field_survey.jpg',
      mediaKey: prev?.mediaKey || IMAGE_MEDIA_KEY,
      annotatedMediaKey: prev?.annotatedMediaKey || IMAGE_ANNOTATED_MEDIA_KEY,
      fileType,
      confidenceThreshold,
      viewMode,
      analysisResult,
    });
  }, [confidenceThreshold, viewMode, fileType, selectedFile, analysisResult]);

  const persistSelectedInputFile = (file: File, nextFileType: 'image' | 'video') => {
    setSessionRestored(false);
    void saveMediaBlob(IMAGE_MEDIA_KEY, file, {
      name: file.name,
      mimeType: file.type || (nextFileType === 'video' ? 'video/mp4' : 'image/jpeg'),
    });
    void clearMediaBlob(IMAGE_ANNOTATED_MEDIA_KEY);
    saveWorkspaceState(IMAGE_WORKSPACE_KEY, {
      filename: file.name,
      mediaKey: IMAGE_MEDIA_KEY,
      annotatedMediaKey: IMAGE_ANNOTATED_MEDIA_KEY,
      fileType: nextFileType,
      confidenceThreshold,
      viewMode: 'original',
      analysisResult: null,
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const nextType = file.type.startsWith('video/') ? 'video' : 'image';
      setSelectedFile(file);
      setFileType(nextType);
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setErrorMsg(null);
      setSelectedDetection(null);
      persistSelectedInputFile(file, nextType);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const nextType = file.type.startsWith('video/') ? 'video' : 'image';
      setSelectedFile(file);
      setFileType(nextType);
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setErrorMsg(null);
      setSelectedDetection(null);
      persistSelectedInputFile(file, nextType);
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
        const res = await api.analyzeVideo(selectedFile, 12);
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
        setSessionRestored(false);

        const scanId = mapped.id || `scan_${Date.now()}`;
        const mediaKey = `scan_media_${scanId}`;
        const annotatedMediaKey = `scan_annotated_${scanId}`;
        void saveMediaBlob(mediaKey, selectedFile, {
          name: selectedFile.name,
          mimeType: selectedFile.type || 'video/mp4',
        });
        const annotBlob = await dataUrlToBlob(mapped.annotated_url);
        if (annotBlob) {
          void saveMediaBlob(IMAGE_ANNOTATED_MEDIA_KEY, annotBlob, { name: `annotated_${selectedFile.name}.jpg`, mimeType: 'image/jpeg' });
          void saveMediaBlob(annotatedMediaKey, annotBlob, { name: `annotated_${selectedFile.name}.jpg`, mimeType: 'image/jpeg' });
        }

        const snapshot = {
          engineVersion: IMAGE_ENGINE_VERSION,
          filename: selectedFile.name,
          mediaKey,
          annotatedMediaKey,
          fileType: 'video' as const,
          confidenceThreshold,
          viewMode: 'annotated' as const,
          analysisResult: mapped,
        };
        saveWorkspaceState(IMAGE_WORKSPACE_KEY, snapshot);
        appendDetectionHistoryLog({
          ...mapped,
          id: scanId,
          crop_detections: Math.max(0, (mapped.total_detections || 0) - (mapped.weed_detections || 0)),
          workspaceSnapshot: snapshot,
        });
      } else {
        const result = await api.analyzeImage(selectedFile, confidenceThreshold, 'image');
        setAnalysisResult(result);
        setViewMode('annotated');
        setSessionRestored(false);

        const scanId = result.id || `scan_${Date.now()}`;
        const mediaKey = `scan_media_${scanId}`;
        const annotatedMediaKey = `scan_annotated_${scanId}`;
        void saveMediaBlob(mediaKey, selectedFile, {
          name: selectedFile.name,
          mimeType: selectedFile.type || 'image/jpeg',
        });
        const annotBlob = await dataUrlToBlob(result.annotated_url);
        if (annotBlob) {
          void saveMediaBlob(IMAGE_ANNOTATED_MEDIA_KEY, annotBlob, { name: `annotated_${selectedFile.name}.jpg`, mimeType: 'image/jpeg' });
          void saveMediaBlob(annotatedMediaKey, annotBlob, { name: `annotated_${selectedFile.name}.jpg`, mimeType: 'image/jpeg' });
        }

        const snapshot = {
          engineVersion: IMAGE_ENGINE_VERSION,
          filename: selectedFile.name,
          mediaKey,
          annotatedMediaKey,
          fileType: 'image' as const,
          confidenceThreshold,
          viewMode: 'annotated' as const,
          analysisResult: result,
        };
        saveWorkspaceState(IMAGE_WORKSPACE_KEY, snapshot);
        appendDetectionHistoryLog({
          ...result,
          id: scanId,
          crop_detections: Math.max(0, (result.total_detections || 0) - (result.weed_detections || 0)),
          workspaceSnapshot: snapshot,
        });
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
    setSessionRestored(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    void clearMediaBlob(IMAGE_MEDIA_KEY);
    void clearMediaBlob(IMAGE_ANNOTATED_MEDIA_KEY);
    clearWorkspaceState(IMAGE_WORKSPACE_KEY);
  };

  const loadReferenceFieldImage = async () => {
    try {
      const res = await fetch('/sample_field.jpg');
      const blob = await res.blob();
      const file = new File([blob], 'crop_row_weed_survey.jpg', { type: 'image/jpeg' });
      setSelectedFile(file);
      setFileType('image');
      setPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setErrorMsg(null);
      setSelectedDetection(null);
      persistSelectedInputFile(file, 'image');
    } catch (e) {
      loadSamplePaddyImage();
    }
  };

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
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Top Banner Notice */}
      <div className="liquid-glass-panel p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[14px] bg-indigo-500/12 border border-white/80 text-[#5B4DF5] flex items-center justify-center shrink-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)]">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-[13.5px] font-semibold text-[#1d1d1f] tracking-[-0.025em] flex items-center gap-2 flex-wrap">
              Pinpointed Weed &amp; Crop Detection Workspace
              <Badge variant="blue" size="sm">Precision Foliage Segmentation</Badge>
            </h4>
            <p className="text-xs text-[#1d1d1f]/60 leading-relaxed mt-0.5">
              Detects plant clusters with pinpointed bounding boxes. Weeds are labeled with action pills (e.g.{' '}
              <span className="text-[#5B4DF5] font-medium">waterhemp · spray</span> or{' '}
              <span className="text-[#FF3B30] font-medium">severe weed · spray</span>), and crops are tagged with lavender{' '}
              <span className="text-purple-700 font-medium">crop</span> indicators.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button
            size="sm"
            variant="secondary"
            onClick={loadReferenceFieldImage}
            icon={<Target className="w-3.5 h-3.5 text-[#0066cc]" />}
          >
            Load Field Row (Pinpoint Preset)
          </Button>
        </div>
      </div>

      {/* 12-Class Botanical Taxonomy & Selective Herbicide Guide */}
      {mode === 'classification' && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#0066cc]" />
                  12-Class Botanical Taxonomy &amp; Selective Herbicide Guide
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
                  className="p-3.5 rounded-2xl bg-white/60 hover:bg-white/85 backdrop-blur-md border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-semibold text-[#1d1d1f] truncate">
                      #{item.id} {item.common}
                    </span>
                    <Badge
                      size="sm"
                      variant={item.id === 0 ? 'emerald' : item.severity === 'HIGH' ? 'red' : 'amber'}
                    >
                      {item.severity}
                    </Badge>
                  </div>
                  <p className="text-[10.5px] font-mono text-[#1d1d1f]/60 truncate">{item.raw}</p>
                  <div className="flex flex-col gap-1 text-[11px] pt-2 border-t border-white/60">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-wider text-[#1d1d1f]/50 font-semibold">
                        {item.type}
                      </span>
                    </div>
                    <span className="text-[#0066cc] font-medium truncate">{item.herbicide}</span>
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
                <div className="flex items-center gap-2.5 flex-wrap">
                  <CardTitle>Pinpointed Image Workspace</CardTitle>
                  {sessionRestored && (
                    <Badge variant="blue" size="sm">
                      ↺ Session Restored
                    </Badge>
                  )}
                  {analysisResult && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] px-3 py-0.5 rounded-full bg-indigo-500/12 border border-indigo-400/25 text-indigo-700 font-mono tabular-nums font-medium">
                        {analysisResult.weed_detections} weeds
                      </span>
                      <span className="text-[11px] px-3 py-0.5 rounded-full bg-purple-500/12 border border-purple-400/25 text-purple-700 font-mono tabular-nums font-medium">
                        {analysisResult.total_detections - analysisResult.weed_detections} crops
                      </span>
                    </div>
                  )}
                </div>

                {/* Liquid Glass Segmented Control for View Mode */}
                {analysisResult && (
                  <div className="flex items-center rounded-full bg-white/50 backdrop-blur-xl border border-white/80 p-1 text-xs shadow-[inset_0_1px_1px_rgba(255,255,255,0.85)]">
                    <button
                      onClick={() => setViewMode('annotated')}
                      className={`px-3.5 py-1 rounded-full transition-all ${
                        viewMode === 'annotated'
                          ? 'bg-white text-[#0066cc] font-semibold shadow-sm'
                          : 'text-[#1d1d1f]/60 hover:text-[#1d1d1f]'
                      }`}
                    >
                      Annotated View
                    </button>
                    <button
                      onClick={() => setViewMode('original')}
                      className={`px-3.5 py-1 rounded-full transition-all ${
                        viewMode === 'original'
                          ? 'bg-white text-[#0066cc] font-semibold shadow-sm'
                          : 'text-[#1d1d1f]/60 hover:text-[#1d1d1f]'
                      }`}
                    >
                      Original
                    </button>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent>
              {/* Image View or Drop Zone */}
              {!previewUrl ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-white/85 hover:border-[#0071E3]/50 rounded-[22px] bg-white/40 hover:bg-white/60 backdrop-blur-xl transition-all cursor-pointer group min-h-[380px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
                >
                  <div className="w-16 h-16 rounded-[20px] bg-[#0071E3]/10 border border-white/80 flex items-center justify-center text-[#0066cc] group-hover:scale-105 transition-transform mb-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)]">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-[15px] font-semibold text-[#1d1d1f] tracking-[-0.025em] mb-1">
                    Drag and drop your field survey photo or video
                  </h3>
                  <p className="text-xs text-[#1d1d1f]/60 mb-5 text-center max-w-sm leading-relaxed">
                    Supports JPG, PNG, WEBP images and MP4/MOV/AVI videos. Pinpointed vision segmentation identifies weeds and crops automatically.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <Button size="sm" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                      Browse Photo / Video
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        loadReferenceFieldImage();
                      }}
                    >
                      Try Pinpoint Preset
                    </Button>
                  </div>
                </div>
              ) : (
                /* visionOS Spatial Dark Glass Bezel */
                <div className="liquid-glass-dark-hud p-2.5 rounded-[28px]">
                  <div className="relative rounded-[20px] overflow-hidden flex items-center justify-center min-h-[440px] bg-black/90">
                    {fileType === 'video' && (!analysisResult || viewMode === 'original') ? (
                      <video
                        src={previewUrl}
                        controls
                        autoPlay
                        muted
                        loop
                        className="max-h-[580px] w-auto max-w-full object-contain rounded-xl"
                      />
                    ) : (
                      <img
                        src={
                          analysisResult && viewMode === 'annotated' && analysisResult.annotated_url
                            ? analysisResult.annotated_url
                            : previewUrl
                        }
                        alt="Field crop and weed view"
                        className="max-h-[580px] w-auto max-w-full object-contain rounded-xl"
                      />
                    )}

                    {/* Floating visionOS Glass Pill */}
                    <div className="absolute top-3 right-3 flex items-center gap-2">
                      <span className="text-[11px] px-3 py-1 rounded-full bg-white/15 backdrop-blur-xl border border-white/30 text-white font-mono tabular-nums tracking-tight shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.5)]">
                        {analysisResult
                          ? `${analysisResult.image_width} × ${analysisResult.image_height}`
                          : selectedFile?.name}
                      </span>
                    </div>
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
            <div className="px-6 py-4 border-t border-white/60 bg-white/35 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleStartAnalysis}
                  disabled={!selectedFile || isAnalyzing}
                  isLoading={isAnalyzing}
                  icon={<Sparkles className="w-4 h-4" />}
                >
                  {isAnalyzing ? 'Detecting Pinpointed Targets...' : 'Run Pinpoint AI Detection'}
                </Button>
                <Button
                  variant="outline"
                  size="md"
                  onClick={handleReset}
                  disabled={!selectedFile && !previewUrl && !analysisResult}
                  icon={<RotateCcw className="w-4 h-4" />}
                >
                  {previewUrl || analysisResult ? 'Clear / New Scan' : 'Reset'}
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

          {errorMsg && (
            <div className="p-4 rounded-[20px] bg-red-500/12 backdrop-blur-xl border border-red-400/30 text-xs text-red-700 flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#FF3B30] shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Right Column: Parameters & Detections List (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[14px]">
                <Palette className="w-4 h-4 text-[#5B4DF5]" />
                Pinpointed Box Color Mapping
              </CardTitle>
              <CardDescription>Matching high-precision commercial ag platforms</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#5B4DF5]" />
                  <span className="font-semibold text-[#1d1d1f]">Royal Blue / Violet</span>
                </div>
                <span className="text-[11px] text-[#4338ca] bg-indigo-500/10 rounded-full px-2.5 py-0.5 font-mono">
                  weed · spray
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#FF3B30]" />
                  <span className="font-semibold text-[#1d1d1f]">Vibrant Crimson / Red</span>
                </div>
                <span className="text-[11px] text-red-700 bg-red-500/10 rounded-full px-2.5 py-0.5 font-mono">
                  high severity
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-white/60 border border-white/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-[#A78BFA]" />
                  <span className="font-semibold text-[#1d1d1f]">Soft Lavender Pill</span>
                </div>
                <span className="text-[11px] text-purple-700 bg-purple-500/10 rounded-full px-2.5 py-0.5 font-mono">
                  crop tag
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#0066cc]" />
                Sensitivity Threshold
              </CardTitle>
              <CardDescription>Minimum detection confidence cutoff</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="text-[#1d1d1f]/60 font-medium">Confidence Level</span>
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
                <div className="flex justify-between text-[10px] text-[#1d1d1f]/55 font-mono tabular-nums mt-2">
                  <span>0.10 · PERMISSIVE</span>
                  <span>0.95 · STRICT</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Localized Plant Targets</span>
                {analysisResult && (
                  <span className="text-xs font-mono tabular-nums font-normal text-[#1d1d1f]/65 liquid-glass-pill px-2.5 py-0.5">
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
                  <div className="grid grid-cols-2 gap-2.5 text-center">
                    <div className="p-3 rounded-2xl bg-indigo-500/10 border border-white/70">
                      <span className="text-[10px] text-indigo-700 uppercase font-semibold tracking-wider">
                        Weeds Target
                      </span>
                      <p className="text-2xl font-semibold text-indigo-800 font-mono tabular-nums mt-0.5">
                        {analysisResult.weed_detections}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-purple-500/10 border border-white/70">
                      <span className="text-[10px] text-purple-700 uppercase font-semibold tracking-wider">
                        Crops Verified
                      </span>
                      <p className="text-2xl font-semibold text-purple-800 font-mono tabular-nums mt-0.5">
                        {analysisResult.total_detections - analysisResult.weed_detections}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 max-h-[320px] overflow-y-auto pr-0.5">
                    {analysisResult.detections.map((det, idx) => {
                      const isWeed = det.is_weed;
                      const isHigh = String(det.severity_level || '').toLowerCase() === 'high';
                      return (
                        <div
                          key={idx}
                          onClick={() => setSelectedDetection(det)}
                          className={`bg-white/60 hover:bg-white/85 backdrop-blur-md border border-white/80 rounded-2xl p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all cursor-pointer ${
                            selectedDetection === det
                              ? 'ring-2 ring-[#0071E3]/50 bg-white/90'
                              : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span
                                className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${
                                  isWeed
                                    ? isHigh
                                      ? 'bg-[#FF3B30]'
                                      : 'bg-[#5B4DF5]'
                                    : 'bg-[#A78BFA]'
                                }`}
                              />
                              <div className="min-w-0">
                                <span className="text-[13px] font-semibold text-[#1d1d1f] block truncate tracking-[-0.01em]">
                                  {det.class_label}
                                </span>
                                {det.scientific_name && (
                                  <span className="text-[11px] text-[#1d1d1f]/60 italic block truncate">
                                    {det.scientific_name}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span className="text-xs font-mono tabular-nums font-semibold text-[#1d1d1f]">
                                {(det.confidence * 100).toFixed(1)}%
                              </span>
                              <div className="h-1.5 w-14 rounded-full bg-black/[0.08] overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    det.confidence >= 0.9
                                      ? 'bg-[#34C759]'
                                      : det.confidence >= 0.75
                                        ? 'bg-[#FF9500]'
                                        : 'bg-[#FF3B30]'
                                  }`}
                                  style={{ width: `${Math.min(100, det.confidence * 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-2.5 pl-5">
                            <span
                              className={`text-[10px] font-medium px-2.5 py-0.5 rounded-full ${
                                isWeed
                                  ? isHigh
                                    ? 'bg-red-500/12 text-red-700'
                                    : 'bg-indigo-500/12 text-indigo-700'
                                  : 'bg-purple-500/12 text-purple-700'
                              }`}
                            >
                              {isWeed ? 'Action Required' : 'Benign Crop'}
                            </span>
                            <span className="font-mono tabular-nums text-[10px] text-[#1d1d1f]/55">
                              [{(det.bbox.x * 100).toFixed(0)}%, {(det.bbox.y * 100).toFixed(0)}%]
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[#1d1d1f]/60">
                  <Target className="w-8 h-8 text-[#1d1d1f]/30 mx-auto mb-2" />
                  Upload an image and click <strong className="text-[#1d1d1f]">Run Pinpoint AI Detection</strong> to view pinpointed boxes.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
