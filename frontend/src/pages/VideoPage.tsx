import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Film,
  Sparkles,
  Sliders,
  Image as ImageIcon,
  RotateCcw,
  Eye,
  EyeOff,
  ChevronDown,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import {
  LiveVideoFrameTracker,
  TrackedDetection,
  drawLiveOverlayBoxes,
  interpolateKeyframeDetections,
} from '../utils/liveVideoTracker';
import {
  saveMediaBlob,
  loadMediaBlob,
  clearMediaBlob,
  saveWorkspaceState,
  loadWorkspaceState,
  clearWorkspaceState,
  appendDetectionHistoryLog,
} from '../utils/storagePersistence';

const VIDEO_MEDIA_KEY = 'active_drone_video';
const VIDEO_WORKSPACE_KEY = 'drone_video_workspace';
const VIDEO_ENGINE_VERSION = 2;

export const VideoPage: React.FC = () => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [maxFrames, setMaxFrames] = useState<number>(12);
  const [isProcessing, setIsProcessing] = useState(false);
  const [videoResult, setVideoResult] = useState<any | null>(null);
  const [selectedFrame, setSelectedFrame] = useState<any | null>(null);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [liveDetections, setLiveDetections] = useState<TrackedDetection[]>([]);
  const [liveTimestamp, setLiveTimestamp] = useState<number>(0);
  const [sessionRestored, setSessionRestored] = useState<boolean>(false);

  const hasHydratedRef = useRef<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const trackerRef = useRef<LiveVideoFrameTracker | null>(null);
  const lastSampleTimeRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const activeTracksRef = useRef<TrackedDetection[]>([]);

  if (!trackerRef.current) {
    trackerRef.current = new LiveVideoFrameTracker();
  }

  const syncFramePanelFromTime = useCallback(
    (t: number, frames: any[]) => {
      if (!frames || frames.length === 0) return;
      let closest = frames[0];
      let minDiff = Math.abs(t - frames[0].timestamp_sec);
      for (let i = 1; i < frames.length; i++) {
        const diff = Math.abs(t - frames[i].timestamp_sec);
        if (diff < minDiff) {
          minDiff = diff;
          closest = frames[i];
        }
      }
      setSelectedFrame((prev: any) => (prev === closest ? prev : closest));
    },
    []
  );

  const renderCurrentOverlay = useCallback(
    (forceSample = false) => {
      const video = videoRef.current;
      const canvas = overlayCanvasRef.current;
      if (!video || !canvas) return;

      if (!showOverlay) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }

      const now = performance.now();
      const t = video.currentTime || 0;

      if (videoResult?.frames && videoResult.frames.length > 0) {
        const interp = interpolateKeyframeDetections(videoResult.frames, t);
        activeTracksRef.current = interp;
        drawLiveOverlayBoxes(canvas, video, interp);
        if (now - lastUiSyncRef.current >= 180 || forceSample) {
          lastUiSyncRef.current = now;
          syncFramePanelFromTime(t, videoResult.frames);
        }
      } else if (trackerRef.current) {
        if (forceSample || now - lastSampleTimeRef.current >= 120) {
          lastSampleTimeRef.current = now;
          activeTracksRef.current = trackerRef.current.analyzeFrame(video);
        }
        drawLiveOverlayBoxes(canvas, video, activeTracksRef.current);
        if (forceSample || now - lastUiSyncRef.current >= 250) {
          lastUiSyncRef.current = now;
          setLiveDetections(activeTracksRef.current);
          setLiveTimestamp(Number(t.toFixed(2)));
        }
      }
    },
    [showOverlay, videoResult, syncFramePanelFromTime]
  );

  useEffect(() => {
    if (!videoPreview) return;
    let rafId = 0;

    const tick = () => {
      renderCurrentOverlay(false);
      if (videoRef.current && !videoRef.current.paused && !videoRef.current.ended) {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    } else {
      renderCurrentOverlay(true);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, videoPreview, showOverlay, videoResult, renderCurrentOverlay]);

  useEffect(() => {
    const onResize = () => renderCurrentOverlay(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [renderCurrentOverlay]);

  // Restore saved drone video blob & analysis workspace from IndexedDB + localStorage on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const savedState = loadWorkspaceState<any>(VIDEO_WORKSPACE_KEY);
      const mediaKey = savedState?.mediaKey || VIDEO_MEDIA_KEY;
      let mediaRecord = await loadMediaBlob(mediaKey);
      if (!mediaRecord && mediaKey !== VIDEO_MEDIA_KEY) {
        mediaRecord = await loadMediaBlob(VIDEO_MEDIA_KEY);
      }
      if (!active) return;

      let restoredSomething = false;

      if (mediaRecord?.blob) {
        const restoredFile = new File(
          [mediaRecord.blob],
          mediaRecord.name || savedState?.filename || 'drone_survey.mp4',
          { type: mediaRecord.mimeType || mediaRecord.blob.type || 'video/mp4' }
        );
        setVideoFile(restoredFile);
        setVideoPreview(mediaRecord.url);
        restoredSomething = true;
      }

      if (savedState) {
        if (typeof savedState.maxFrames === 'number') {
          setMaxFrames(savedState.maxFrames);
        }
        if (typeof savedState.showOverlay === 'boolean') {
          setShowOverlay(savedState.showOverlay);
        }
        if (savedState.videoResult && savedState.engineVersion === VIDEO_ENGINE_VERSION) {
          setVideoResult(savedState.videoResult);
          const restoredFrame =
            savedState.selectedFrame ||
            (savedState.videoResult.frames && savedState.videoResult.frames[0]) ||
            null;
          if (restoredFrame) {
            setSelectedFrame(restoredFrame);
            setLiveDetections(restoredFrame.detections || []);
            setLiveTimestamp(restoredFrame.timestamp_sec || 0);
          }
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

  // Persist workspace settings & selection updates cleanly after hydration
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    if (!videoFile && !videoResult) return;
    const prev = loadWorkspaceState<any>(VIDEO_WORKSPACE_KEY);
    saveWorkspaceState(VIDEO_WORKSPACE_KEY, {
      engineVersion: VIDEO_ENGINE_VERSION,
      filename: videoFile?.name || prev?.filename || 'drone_survey.mp4',
      mediaKey: prev?.mediaKey || VIDEO_MEDIA_KEY,
      maxFrames,
      showOverlay,
      videoResult,
      selectedFrame,
    });
  }, [maxFrames, showOverlay, selectedFrame, videoFile, videoResult]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
      setVideoResult(null);
      setSelectedFrame(null);
      setLiveDetections([]);
      setIsPlaying(false);
      setSessionRestored(false);
      trackerRef.current?.reset();

      void saveMediaBlob(VIDEO_MEDIA_KEY, file, {
        name: file.name,
        mimeType: file.type || 'video/mp4',
      });
      saveWorkspaceState(VIDEO_WORKSPACE_KEY, {
        filename: file.name,
        mediaKey: VIDEO_MEDIA_KEY,
        maxFrames,
        showOverlay,
        videoResult: null,
        selectedFrame: null,
      });
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!videoFile) return;

    setIsProcessing(true);
    try {
      const res = await api.analyzeVideo(videoFile, maxFrames);
      setVideoResult(res);
      setSessionRestored(false);

      let initialFrame: any = null;
      if (res.frames && res.frames.length > 0) {
        const curT = videoRef.current?.currentTime || 0;
        syncFramePanelFromTime(curT, res.frames);
        initialFrame = res.frames[0];
      }

      const scanId = res.analysis_id || res.id || `video_${Date.now()}`;
      const mediaKey = `scan_media_${scanId}`;
      void saveMediaBlob(mediaKey, videoFile, {
        name: videoFile.name,
        mimeType: videoFile.type || 'video/mp4',
      });

      const snapshot = {
        engineVersion: VIDEO_ENGINE_VERSION,
        filename: videoFile.name,
        mediaKey,
        maxFrames,
        showOverlay,
        videoResult: res,
        selectedFrame: initialFrame,
      };
      saveWorkspaceState(VIDEO_WORKSPACE_KEY, snapshot);

      const frameDetections = (res.frames || []).flatMap((f: any) => f.detections || []);
      const totalDet = frameDetections.length || res.total_weed_detections || 0;
      const weedDet =
        res.total_weed_detections ??
        frameDetections.filter((d: any) => d.is_weed !== false && d.class_name !== 'crop').length;
      const confSum = frameDetections.reduce(
        (acc: number, d: any) => acc + (typeof d.confidence === 'number' ? d.confidence : 0),
        0
      );
      const confAvg = frameDetections.length > 0 ? confSum / frameDetections.length : 0;

      appendDetectionHistoryLog({
        id: scanId,
        filename: videoFile.name,
        analysis_type: 'video',
        inference_mode: res.inference_mode || 'local',
        total_detections: totalDet,
        weed_detections: weedDet,
        crop_detections: Math.max(0, totalDet - weedDet),
        confidence_avg: confAvg,
        processing_time_ms: res.processing_time_ms || 0,
        created_at: new Date().toISOString(),
        detections: frameDetections.slice(0, 60),
        workspaceSnapshot: snapshot,
      });
    } catch (err) {
      console.error('Failed to process video:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSelectTimelineFrame = (frame: any) => {
    setSelectedFrame(frame);
    if (videoRef.current) {
      videoRef.current.currentTime = frame.timestamp_sec;
    }
  };

  const handleReset = () => {
    setVideoFile(null);
    setVideoPreview(null);
    setVideoResult(null);
    setSelectedFrame(null);
    setLiveDetections([]);
    setIsPlaying(false);
    setSessionRestored(false);
    trackerRef.current?.reset();
    if (fileInputRef.current) fileInputRef.current.value = '';
    void clearMediaBlob(VIDEO_MEDIA_KEY);
    clearWorkspaceState(VIDEO_WORKSPACE_KEY);
  };

  const displayedDetections: TrackedDetection[] = selectedFrame
    ? selectedFrame.detections || []
    : liveDetections;
  const displayedWeedCount = selectedFrame
    ? selectedFrame.weed_count
    : liveDetections.filter((d) => d.is_weed).length;
  const displayedTimestamp = selectedFrame ? selectedFrame.timestamp_sec : liveTimestamp;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Notice Banner */}
      <div className="liquid-glass-panel p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[14px] bg-emerald-500/12 border border-white/80 flex items-center justify-center text-[#00A86B] shrink-0 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)]">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-[13.5px] font-semibold text-[#1d1d1f] tracking-[-0.025em] flex items-center gap-2 flex-wrap">
              Aerial UAV Video Telemetry
              <Badge variant="emerald" size="sm">YOLOv8s Engine Active</Badge>
            </h4>
            <p className="text-xs text-[#1d1d1f]/60 leading-relaxed mt-0.5">
              Real-time 60 FPS bounding-box HUD tracks weeds &amp; rice rows directly over the playing drone
              video, synced with backend YOLOv8s ONNX + ExG keyframe detections.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Live Canvas Overlay (8 Cols) */}
        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle>Video Survey Workspace</CardTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  {sessionRestored && (
                    <Badge variant="blue" size="sm">
                      ↺ Session Restored
                    </Badge>
                  )}
                  {videoResult && (
                    <Badge variant="emerald" size="sm" className="font-mono tabular-nums">
                      {videoResult.total_weed_detections} weeds across {videoResult.scanned_frames_count} frames
                    </Badge>
                  )}
                  {videoPreview && (
                    <Button
                      size="sm"
                      variant={showOverlay ? 'secondary' : 'outline'}
                      onClick={() => setShowOverlay((v) => !v)}
                      icon={showOverlay ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    >
                      Toggle Live Boxes
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {!videoPreview ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-white/85 hover:border-[#0071E3]/50 rounded-[22px] bg-white/40 hover:bg-white/60 backdrop-blur-xl transition-all cursor-pointer group min-h-[340px] shadow-[inset_0_1px_1px_rgba(255,255,255,0.9)]"
                >
                  <div className="w-16 h-16 rounded-[20px] bg-emerald-500/12 border border-white/80 flex items-center justify-center text-[#00A86B] mb-4 group-hover:scale-105 transition-transform">
                    <Film className="w-7 h-7" />
                  </div>
                  <h4 className="text-[15px] font-semibold text-[#1d1d1f] tracking-[-0.025em] mb-1">
                    Upload Rice Field Video
                  </h4>
                  <p className="text-xs text-[#1d1d1f]/60 max-w-sm text-center mb-5 leading-relaxed">
                    Supports agricultural drone flyover footage in MP4, MOV, or AVI format.
                  </p>
                  <Button size="sm" variant="secondary">
                    Browse Video File
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* visionOS Spatial Dark Glass Bezel + 60 FPS Canvas HUD Overlay */}
                  <div className="liquid-glass-dark-hud p-2.5 rounded-[28px]">
                    <div className="relative rounded-[20px] overflow-hidden aspect-video flex items-center justify-center bg-black">
                      <video
                        ref={videoRef}
                        src={videoPreview}
                        controls
                        playsInline
                        onPlay={() => setIsPlaying(true)}
                        onPause={() => {
                          setIsPlaying(false);
                          renderCurrentOverlay(true);
                        }}
                        onEnded={() => setIsPlaying(false)}
                        onLoadedData={() => renderCurrentOverlay(true)}
                        onSeeked={() => renderCurrentOverlay(true)}
                        className="w-full h-full object-contain"
                      />

                      <canvas
                        ref={overlayCanvasRef}
                        className="absolute inset-0 w-full h-full pointer-events-none z-10"
                      />

                      {/* Floating visionOS Glass Pill */}
                      <div className="absolute top-3 left-3 z-20 flex items-center gap-2 pointer-events-none">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-medium tracking-tight bg-white/15 backdrop-blur-xl border border-white/30 text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.5)] ${
                            showOverlay ? 'opacity-100' : 'opacity-70'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              showOverlay ? 'bg-[#34C759] animate-pulse shadow-[0_0_8px_#34C759]' : 'bg-white/40'
                            }`}
                          />
                          {showOverlay
                            ? 'LIVE AI TRACKING OVERLAY ACTIVE (60 FPS)'
                            : 'LIVE AI OVERLAY HIDDEN'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="video/mp4,video/avi,video/quicktime"
                className="hidden"
                onChange={handleFileChange}
              />
            </CardContent>

            <div className="px-6 py-4 border-t border-white/60 bg-white/35 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={!videoFile && !videoPreview && !videoResult}
                icon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                {videoPreview || videoResult ? 'Clear Current Video' : 'Reset'}
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleAnalyzeVideo}
                disabled={!videoFile || isProcessing}
                isLoading={isProcessing}
                icon={<Sparkles className="w-4 h-4" />}
              >
                {isProcessing ? 'Sampling & Analyzing Frames...' : 'Analyze Video Frames'}
              </Button>
            </div>
          </Card>

          {/* Horizontal Liquid Glass Keyframe Timeline */}
          {videoResult && videoResult.frames && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-[14px]">Extracted Frame Timeline</CardTitle>
                    <CardDescription>
                      Magnetic keyframe scrubber — click any timestamp to jump the player to that frame
                    </CardDescription>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-[#1d1d1f]/65 liquid-glass-pill px-3 py-1">
                    {videoResult.frames.length} keyframes
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-stretch gap-2.5 overflow-x-auto pb-2 snap-x">
                  {videoResult.frames.map((f: any, idx: number) => {
                    const isActive = selectedFrame === f;
                    const sevColor =
                      f.weed_count >= 5
                        ? 'bg-[#FF3B30]'
                        : f.weed_count >= 3
                          ? 'bg-[#FF9500]'
                          : 'bg-[#34C759]';
                    const sevBadge =
                      f.weed_count >= 5
                        ? 'bg-red-500/12 text-red-700'
                        : f.weed_count >= 3
                          ? 'bg-amber-500/14 text-amber-800'
                          : 'bg-emerald-500/12 text-emerald-700';

                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectTimelineFrame(f)}
                        className={`min-w-[128px] shrink-0 snap-start p-3 rounded-2xl text-left transition-all backdrop-blur-xl ${
                          isActive
                            ? 'bg-white/90 ring-2 ring-[#0071e3] shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_6px_18px_rgba(0,113,227,0.2)]'
                            : 'bg-white/55 hover:bg-white/80 border border-white/80 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.9)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <span className="text-xs font-semibold text-[#1d1d1f] font-mono tabular-nums tracking-tight">
                            {f.timestamp_sec}s
                          </span>
                          <span className={`w-2 h-2 rounded-full ${sevColor}`} />
                        </div>
                        <span
                          className={`text-[10.5px] font-medium px-2.5 py-0.5 rounded-full font-mono tabular-nums inline-flex items-center gap-1 ${sevBadge}`}
                        >
                          {f.weed_count} weeds
                        </span>
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {videoResult && videoResult.keyframe_annotated_url && (
            <details className="liquid-glass-panel overflow-hidden">
              <summary className="px-6 py-4 cursor-pointer flex items-center justify-between text-[13px] font-semibold text-[#1d1d1f] hover:bg-white/40 transition-colors">
                <span className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-[#00A86B]" />
                  Keyframe Highlight (Peak Weed Occurrence)
                </span>
                <span className="flex items-center gap-2">
                  <Badge variant="emerald" size="sm">AI Verified Peak Keyframe</Badge>
                  <ChevronDown className="w-4 h-4 text-[#1d1d1f]/60" />
                </span>
              </summary>
              <div className="px-6 pb-6">
                <div className="liquid-glass-dark-hud p-2 rounded-[22px]">
                  <div className="rounded-[14px] overflow-hidden max-h-72">
                    <img
                      src={videoResult.keyframe_annotated_url}
                      alt="Video keyframe detection"
                      className="w-full h-auto object-cover"
                    />
                  </div>
                </div>
              </div>
            </details>
          )}
        </div>

        {/* Right Column: Parameters & Live Frame Detections (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#0066cc]" />
                Video Sampling Config
              </CardTitle>
              <CardDescription>YOLOv8s ONNX + 60 FPS live tracking HUD</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="text-[#1d1d1f]/60 font-medium">Keyframes Extracted</span>
                  <span className="font-mono tabular-nums text-[#0066cc] bg-[#0071E3]/10 border border-[#0071E3]/20 rounded-full px-3 py-0.5 font-semibold">
                    {maxFrames} frames
                  </span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="24"
                  step="2"
                  value={maxFrames}
                  onChange={(e) => setMaxFrames(parseInt(e.target.value))}
                  className="w-full cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-[#1d1d1f]/55 mt-2 font-mono tabular-nums">
                  <span>6 (Fast)</span>
                  <span>24 (Detailed)</span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 text-xs space-y-2">
                <div className="flex justify-between text-[#1d1d1f]/60">
                  <span>Live Overlay Mode</span>
                  <span className="font-medium text-[#0066cc]">
                    {videoResult ? 'Interpolated YOLOv8s' : 'Live ExG Frame Tracker'}
                  </span>
                </div>
                <div className="flex justify-between text-[#1d1d1f]/60">
                  <span>Sampling Strategy</span>
                  <span className="font-medium text-[#1d1d1f]">Uniform Keyframe Interval</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Frame Detections</CardTitle>
                {isPlaying && (
                  <Badge variant="emerald" size="sm">LIVE</Badge>
                )}
              </div>
              <CardDescription className="font-mono tabular-nums">
                {displayedDetections.length > 0 || selectedFrame
                  ? `Timestamp: ${displayedTimestamp}s (${displayedWeedCount} weeds)`
                  : 'Press Play or Analyze Video Frames'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {displayedDetections.length > 0 ? (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                  {displayedDetections.map((det: TrackedDetection, idx: number) => {
                    const isHigh = det.severity_level === 'high';
                    return (
                      <div
                        key={idx}
                        className="bg-white/60 hover:bg-white/85 backdrop-blur-md border border-white/80 rounded-2xl p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] text-xs transition-all"
                      >
                        <div className="flex justify-between items-center gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                det.is_weed
                                  ? isHigh
                                    ? 'bg-[#FF3B30]'
                                    : 'bg-[#5B4DF5]'
                                  : 'bg-[#A78BFA]'
                              }`}
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-[#1d1d1f] block truncate tracking-[-0.01em]">
                                {det.class_label}
                              </span>
                              {det.scientific_name && (
                                <span className="text-[10.5px] text-[#1d1d1f]/60 italic block truncate">
                                  {det.scientific_name}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <div className="h-1.5 w-12 rounded-full bg-black/[0.08] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  det.confidence >= 0.9
                                    ? 'bg-[#34C759]'
                                    : det.confidence >= 0.75
                                      ? 'bg-[#FF9500]'
                                      : 'bg-[#FF3B30]'
                                }`}
                                style={{ width: `${Math.min(100, det.confidence * 100)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-mono tabular-nums font-semibold text-[#1d1d1f]">
                              {(det.confidence * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#1d1d1f]/60 text-center p-4">
                  Upload a drone video and press Play to track live weed and rice detections.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
