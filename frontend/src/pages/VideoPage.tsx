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

  // 60 FPS requestAnimationFrame overlay loop while video is playing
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

  // Redraw overlay on window resize
  useEffect(() => {
    const onResize = () => renderCurrentOverlay(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [renderCurrentOverlay]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
      setVideoResult(null);
      setSelectedFrame(null);
      setLiveDetections([]);
      setIsPlaying(false);
      trackerRef.current?.reset();
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!videoFile) return;

    setIsProcessing(true);
    try {
      const res = await api.analyzeVideo(videoFile, maxFrames);
      setVideoResult(res);
      if (res.frames && res.frames.length > 0) {
        const curT = videoRef.current?.currentTime || 0;
        syncFramePanelFromTime(curT, res.frames);
      }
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
    trackerRef.current?.reset();
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Active detections shown in right-hand Frame Detections card
  const displayedDetections: TrackedDetection[] = selectedFrame
    ? selectedFrame.detections || []
    : liveDetections;
  const displayedWeedCount = selectedFrame
    ? selectedFrame.weed_count
    : liveDetections.filter((d) => d.is_weed).length;
  const displayedTimestamp = selectedFrame ? selectedFrame.timestamp_sec : liveTimestamp;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Notice Banner */}
      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0">
            <Film className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-emerald-700 tracking-wide">
              AERIAL UAV VIDEO TELEMETRY — PRODUCTION YOLOv8s ENGINE ACTIVE
            </h4>
            <p className="text-[11px] text-emerald-700 leading-relaxed">
              Real-time 60 FPS bounding-box HUD tracks weeds &amp; rice rows directly over the playing drone
              video, synced with backend YOLOv8s ONNX + ExG keyframe detections.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Live Canvas Overlay (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <CardTitle>Video Survey Workspace</CardTitle>
                <div className="flex items-center gap-2">
                  {videoResult && (
                    <Badge variant="emerald" size="sm">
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
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-[#cbd5e1] hover:border-emerald-500/60 rounded-xl bg-[#ffffff]/60 hover:bg-[#f1f5f9]/70 transition-all cursor-pointer group min-h-[340px]"
                >
                  <Film className="w-12 h-12 text-emerald-600 mb-3 group-hover:scale-105 transition-transform" />
                  <h4 className="text-sm font-semibold text-[#0f172a] mb-1">
                    Upload Rice Field Video
                  </h4>
                  <p className="text-xs text-[#475569] max-w-sm text-center mb-4">
                    Supports agricultural drone flyover footage in MP4, MOV, or AVI format.
                  </p>
                  <Button size="sm" variant="secondary">
                    Browse Video File
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Live Video Player + Transparent 60 FPS Canvas HUD Overlay */}
                  <div className="relative rounded-xl hud-bezel overflow-hidden aspect-video flex items-center justify-center">
                    <span className="hud-corner border-l-2 border-t-2 left-3 top-3 rounded-tl" />
                    <span className="hud-corner border-r-2 border-t-2 right-3 top-3 rounded-tr" />
                    <span className="hud-corner border-l-2 border-b-2 left-3 bottom-3 rounded-bl" />
                    <span className="hud-corner border-r-2 border-b-2 right-3 bottom-3 rounded-br" />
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

                    {/* Top-Left Live HUD Pill */}
                    <div className="absolute top-3 left-3 z-20 flex items-center gap-2 pointer-events-none">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide backdrop-blur-md border ${
                          showOverlay
                            ? 'bg-slate-950/80 text-emerald-300 border-emerald-500/50'
                            : 'bg-slate-950/80 text-slate-300 border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            showOverlay ? 'bg-emerald-400 animate-pulse' : 'bg-[#64748b]'
                          }`}
                        />
                        {showOverlay
                          ? 'LIVE AI TRACKING OVERLAY ACTIVE (60 FPS)'
                          : 'LIVE AI OVERLAY HIDDEN'}
                      </span>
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

            <div className="p-4 border-t border-[#e2e8f0] bg-[#f8fafc]/50 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={!videoFile}
                icon={<RotateCcw className="w-3.5 h-3.5" />}
              >
                Reset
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

          {/* Sampled Frame Timeline */}
          {videoResult && videoResult.frames && (
            <Card>
              <CardHeader>
                <CardTitle className="text-xs">Extracted Frame Timeline</CardTitle>
                <CardDescription>
                  Highlights live during playback — click any timestamp to jump the video player to that frame
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {videoResult.frames.map((f: any, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectTimelineFrame(f)}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        selectedFrame === f
                          ? 'bg-emerald-50 border-emerald-500 ring-1 ring-emerald-500/40'
                          : 'bg-white border-slate-200/80 hover:border-emerald-400/50 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] text-slate-400 block font-mono tabular-nums tracking-tight">
                          {f.timestamp_sec}s
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full font-mono tabular-nums inline-flex items-center gap-1 ${
                            f.weed_count >= 5
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : f.weed_count >= 3
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              f.weed_count >= 5 ? 'bg-red-500' : f.weed_count >= 3 ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                          {f.weed_count} weeds
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Collapsible Secondary Peak Keyframe Highlight */}
          {videoResult && videoResult.keyframe_annotated_url && (
            <details className="rounded-xl bg-[#ffffff] border border-[#e2e8f0] overflow-hidden">
              <summary className="p-4 cursor-pointer flex items-center justify-between text-xs font-semibold text-[#0f172a] hover:bg-[#f8fafc] transition-colors">
                <span className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-emerald-600" />
                  Keyframe Highlight (Peak Weed Occurrence)
                </span>
                <span className="flex items-center gap-2">
                  <Badge variant="emerald" size="sm">
                    AI VERIFIED PEAK KEYFRAME
                  </Badge>
                  <ChevronDown className="w-4 h-4 text-[#475569]" />
                </span>
              </summary>
              <div className="p-4 pt-0">
                <div className="rounded-lg overflow-hidden border border-[#cbd5e1] max-h-72">
                  <img
                    src={videoResult.keyframe_annotated_url}
                    alt="Video keyframe detection"
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>
            </details>
          )}
        </div>

        {/* Right Column: Parameters & Live Frame Detections (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-600" />
                Video Sampling Config
              </CardTitle>
              <CardDescription>YOLOv8s ONNX + 60 FPS live tracking HUD</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#475569]">Keyframes Extracted</span>
                  <span className="font-mono text-emerald-600 font-semibold">{maxFrames} frames</span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="24"
                  step="2"
                  value={maxFrames}
                  onChange={(e) => setMaxFrames(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer bg-[#f1f5f9] h-1.5 rounded-lg"
                />
                <div className="flex justify-between text-[10px] text-[#64748b] mt-1 font-mono">
                  <span>6 (Fast)</span>
                  <span>24 (Detailed)</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] text-xs space-y-2">
                <div className="flex justify-between text-[#475569]">
                  <span>Live Overlay Mode:</span>
                  <span className="font-medium text-emerald-600">
                    {videoResult ? 'Interpolated YOLOv8s' : 'Live ExG Frame Tracker'}
                  </span>
                </div>
                <div className="flex justify-between text-[#475569]">
                  <span>Sampling Strategy:</span>
                  <span className="font-medium text-[#0f172a]">Uniform Keyframe Interval</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Live-Synced Detections on current playback frame */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Frame Detections</CardTitle>
                {isPlaying && (
                  <Badge variant="emerald" size="sm">LIVE</Badge>
                )}
              </div>
              <CardDescription>
                {displayedDetections.length > 0 || selectedFrame
                  ? `Timestamp: ${displayedTimestamp}s (${displayedWeedCount} weeds)`
                  : 'Press Play or Analyze Video Frames'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {displayedDetections.length > 0 ? (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {displayedDetections.map((det: TrackedDetection, idx: number) => (
                    <div
                      key={idx}
                      className="relative overflow-hidden rounded-lg bg-white border border-slate-200/80 pl-3 pr-2.5 py-2 text-xs hover:border-slate-300 hover:shadow-sm transition-all"
                    >
                      <span
                        className={`absolute left-0 top-0 bottom-0 w-[3px] ${
                          det.is_weed
                            ? det.severity_level === 'high'
                              ? 'bg-red-500'
                              : 'bg-indigo-500'
                            : 'bg-purple-400'
                        }`}
                      />
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-semibold text-slate-900 truncate tracking-tight">
                          {det.class_label}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="h-1 w-10 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                det.confidence >= 0.9
                                  ? 'bg-emerald-500'
                                  : det.confidence >= 0.75
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                              }`}
                              style={{ width: `${Math.min(100, det.confidence * 100)}%` }}
                            />
                          </div>
                          <span className="text-[10.5px] font-mono tabular-nums font-bold text-slate-900">
                            {(det.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      {det.scientific_name && (
                        <span className="text-[10px] text-slate-400 italic pl-3 block">
                          {det.scientific_name}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#64748b] text-center p-4">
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
