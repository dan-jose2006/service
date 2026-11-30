import React, { useState, useRef } from 'react';
import {
  Film,
  Upload,
  Play,
  Pause,
  AlertTriangle,
  Clock,
  Sparkles,
  CheckCircle2,
  Sliders,
  Image as ImageIcon,
  RotateCcw,
  BarChart2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';

export const VideoPage: React.FC = () => {
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);
  const [maxFrames, setMaxFrames] = useState<number>(12);
  const [isProcessing, setIsProcessing] = useState(false);
  const [videoResult, setVideoResult] = useState<any | null>(null);
  const [selectedFrame, setSelectedFrame] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
      setVideoResult(null);
      setSelectedFrame(null);
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!videoFile) return;

    setIsProcessing(true);
    try {
      const res = await api.analyzeVideo(videoFile, maxFrames);
      setVideoResult(res);
      if (res.frames && res.frames.length > 0) {
        setSelectedFrame(res.frames[0]);
      }
    } catch (err) {
      console.error('Failed to process video:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setVideoFile(null);
    setVideoPreview(null);
    setVideoResult(null);
    setSelectedFrame(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Notice Banner */}
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-900/50 flex items-center justify-center text-amber-300 shrink-0">
            <Film className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-amber-300 tracking-wide">
              VIDEO KEYFRAME ANALYSIS — DEMO MODE
            </h4>
            <p className="text-[11px] text-amber-200/80 leading-relaxed">
              Videos are evaluated via systematic keyframe sampling. Selected frames are extracted and
              processed by the DemoInferenceEngine to maintain CPU efficiency on laptop development hardware.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Video Player & Extraction Workspace (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Video Survey Workspace</CardTitle>
                {videoResult && (
                  <Badge variant="emerald" size="sm">
                    {videoResult.total_weed_detections} weeds across {videoResult.scanned_frames_count} frames
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent>
              {!videoPreview ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-[#263238] hover:border-emerald-500/60 rounded-xl bg-[#0E1315]/60 hover:bg-[#12191C]/70 transition-all cursor-pointer group min-h-[340px]"
                >
                  <Film className="w-12 h-12 text-emerald-400 mb-3 group-hover:scale-105 transition-transform" />
                  <h4 className="text-sm font-semibold text-[#F3F4F6] mb-1">
                    Upload Rice Field Video
                  </h4>
                  <p className="text-xs text-[#9CA3AF] max-w-sm text-center mb-4">
                    Supports agricultural drone flyover footage in MP4, MOV, or AVI format.
                  </p>
                  <Button size="sm" variant="secondary">
                    Browse Video File
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Video Player */}
                  <div className="relative rounded-xl overflow-hidden bg-black aspect-video flex items-center justify-center border border-[#1E272B]">
                    <video
                      src={videoPreview}
                      controls
                      className="w-full h-full object-contain"
                    />
                  </div>

                  {/* Highlight Poster (Annotated Keyframe) */}
                  {videoResult && videoResult.keyframe_annotated_url && (
                    <div className="p-4 rounded-xl bg-[#141C1F] border border-[#222E34] space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#F3F4F6] flex items-center gap-1.5">
                          <ImageIcon className="w-4 h-4 text-emerald-400" />
                          Keyframe Highlight (Peak Weed Occurrence)
                        </span>
                        <Badge variant="demo" size="sm">
                          SIMULATED KEYFRAME
                        </Badge>
                      </div>
                      <div className="rounded-lg overflow-hidden border border-[#263238] max-h-72">
                        <img
                          src={videoResult.keyframe_annotated_url}
                          alt="Video keyframe detection"
                          className="w-full h-auto object-cover"
                        />
                      </div>
                    </div>
                  )}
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

            <div className="p-4 border-t border-[#1E272B] bg-[#0E1416]/50 flex items-center justify-between">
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
                  Click on any sampled frame to inspect detected weed instances at that timestamp
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {videoResult.frames.map((f: any, idx: number) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedFrame(f)}
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        selectedFrame === f
                          ? 'bg-emerald-950/40 border-emerald-600'
                          : 'bg-[#141C1F] border-[#222E34] hover:border-[#323E44]'
                      }`}
                    >
                      <span className="text-[10px] text-[#6B7280] block font-mono">
                        {f.timestamp_sec}s
                      </span>
                      <span className="text-xs font-bold text-amber-400">
                        {f.weed_count} weeds
                      </span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Parameters & Frame Detections (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                Video Sampling Config
              </CardTitle>
              <CardDescription>Optimized for development CPU compute</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#9CA3AF]">Keyframes Extracted</span>
                  <span className="font-mono text-emerald-400 font-semibold">{maxFrames} frames</span>
                </div>
                <input
                  type="range"
                  min="6"
                  max="24"
                  step="2"
                  value={maxFrames}
                  onChange={(e) => setMaxFrames(parseInt(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer bg-[#1A2328] h-1.5 rounded-lg"
                />
                <div className="flex justify-between text-[10px] text-[#6B7280] mt-1 font-mono">
                  <span>6 (Fast)</span>
                  <span>24 (Detailed)</span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs space-y-2">
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Sampling Strategy:</span>
                  <span className="font-medium text-[#F3F4F6]">Uniform Keyframe Interval</span>
                </div>
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Frame Normalization:</span>
                  <span className="font-medium text-[#F3F4F6]">Auto-Resized</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Detections on selected frame */}
          <Card>
            <CardHeader>
              <CardTitle>Frame Detections</CardTitle>
              <CardDescription>
                {selectedFrame
                  ? `Timestamp: ${selectedFrame.timestamp_sec}s (${selectedFrame.weed_count} weeds)`
                  : 'Awaiting video analysis'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedFrame && selectedFrame.detections.length > 0 ? (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {selectedFrame.detections.map((det: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs"
                    >
                      <div className="flex justify-between font-semibold text-[#F3F4F6]">
                        <span>{det.class_label}</span>
                        <span className="text-emerald-400 font-mono">
                          {(det.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                      {det.scientific_name && (
                        <span className="text-[10px] text-[#9CA3AF] italic">
                          {det.scientific_name}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6B7280] text-center p-4">
                  No weeds on this selected frame.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

