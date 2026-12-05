import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  CameraOff,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  Scan,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Analysis } from '../types';

export const LivePage: React.FC = () => {
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState<Blob | null>(null);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<Analysis | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      setCameraError(
        'Could not access webcam. Please ensure camera permissions are granted in your browser.'
      );
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const captureFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          setCapturedBlob(blob);
          setCapturedPreview(URL.createObjectURL(blob));
          setAnalysisResult(null);
        }
      }, 'image/jpeg');
    }
  };

  // Virtual test frame with realistic rice rows and yellow-green broadleaf weed patches
  const captureVirtualFrame = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2d241c';
      ctx.fillRect(0, 0, 800, 600);
      ctx.fillStyle = '#1f7a38';
      for (let x = 60; x < 760; x += 130) {
        for (let y = 70; y < 520; y += 110) {
          ctx.beginPath();
          ctx.ellipse(x, y, 28, 42, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(255, 210, 42, 0, Math.PI * 2);
      ctx.arc(515, 360, 48, 0, Math.PI * 2);
      ctx.arc(385, 470, 38, 0, Math.PI * 2);
      ctx.fill();
    }
    canvas.toBlob((blob) => {
      if (blob) {
        setCapturedBlob(blob);
        setCapturedPreview(URL.createObjectURL(blob));
        setAnalysisResult(null);
        setCameraError(null);
      }
    }, 'image/jpeg');
  };

  const analyzeCapturedFrame = async () => {
    if (!capturedBlob) return;

    setIsAnalyzing(true);
    try {
      const file = new File([capturedBlob], `live_snapshot_${Date.now()}.jpg`, {
        type: 'image/jpeg',
      });
      const result = await api.analyzeImage(file, 0.20, 'live');
      setAnalysisResult(result);
    } catch (err: any) {
      console.error('Failed to analyze snapshot:', err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setCapturedBlob(null);
    setCapturedPreview(null);
    setAnalysisResult(null);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Notice Banner */}
      <div className="liquid-glass-panel p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[14px] bg-emerald-500/12 border border-white/80 flex items-center justify-center text-[#00A86B] shrink-0">
            <Scan className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-[13.5px] font-semibold text-[#1d1d1f] tracking-[-0.025em] flex items-center gap-2 flex-wrap">
              Live Camera Inspection
              <Badge variant="emerald" size="sm">YOLOv8s Engine</Badge>
            </h4>
            <p className="text-xs text-[#1d1d1f]/60 leading-relaxed mt-0.5">
              Capture frames directly from your connected camera or virtual test frame. Real-time YOLOv8s
              ONNX + ExG hybrid inference runs in under 350ms across all 12 botanical species.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Video Feed (8 Cols) */}
        <div className="lg:col-span-8 space-y-5">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <CardTitle>Field Camera Stream</CardTitle>
                  {isCameraActive && (
                    <span className="flex items-center gap-1.5 text-xs text-[#00A86B] font-medium bg-emerald-500/10 rounded-full px-2.5 py-0.5">
                      <span className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse" />
                      Live Feed
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {!isCameraActive ? (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={startCamera}
                      icon={<Camera className="w-4 h-4" />}
                    >
                      Start Camera
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={stopCamera}
                      icon={<CameraOff className="w-4 h-4" />}
                    >
                      Stop Camera
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {/* visionOS Spatial Dark Glass Frame */}
              <div className="liquid-glass-dark-hud p-2.5 rounded-[28px]">
                <div className="relative rounded-[20px] overflow-hidden aspect-video flex items-center justify-center bg-[#141416]">
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className={`w-full h-full object-cover ${!isCameraActive ? 'hidden' : ''}`}
                  />

                  {!isCameraActive && (
                    <div className="text-center p-8 max-w-sm">
                      <div className="w-14 h-14 rounded-2xl bg-white/10 flex items-center justify-center text-white/80 mx-auto mb-3.5">
                        <Camera className="w-7 h-7" />
                      </div>
                      <h4 className="text-[15px] font-semibold text-white tracking-[-0.02em] mb-1">
                        Camera Inactive
                      </h4>
                      <p className="text-xs text-white/60 mb-5 leading-relaxed">
                        Click Start Camera to request browser webcam access, or generate a virtual test frame.
                      </p>
                      <div className="flex items-center justify-center gap-2.5">
                        <Button size="sm" variant="primary" onClick={startCamera}>
                          Activate Camera
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={captureVirtualFrame}
                          className="bg-white/15 text-white border-white/15 hover:bg-white/25"
                        >
                          Virtual Test Frame
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {cameraError && (
                <div className="mt-4 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs text-red-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#FF3B30] shrink-0" />
                  <span>{cameraError}</span>
                </div>
              )}
            </CardContent>

            <div className="px-6 py-4 border-t border-black/[0.05] bg-[#F5F5F7]/70 flex items-center justify-between">
              <span className="text-xs text-[#86868B]">
                Capture a high-res still frame to send to AI detection
              </span>
              <Button
                variant="primary"
                size="md"
                onClick={captureFrame}
                disabled={!isCameraActive}
                icon={<Camera className="w-4 h-4" />}
              >
                Capture Frame
              </Button>
            </div>
          </Card>

          {/* Captured Still Preview */}
          {capturedPreview && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[14px]">Captured Still Frame</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Clear Snapshot
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-[#0A0A0C] rounded-[22px] p-2 ring-1 ring-black/10 shadow-xl">
                  <div className="rounded-[16px] overflow-hidden max-h-80 flex items-center justify-center bg-black">
                    <img
                      src={
                        analysisResult && analysisResult.annotated_url
                          ? analysisResult.annotated_url
                          : capturedPreview
                      }
                      alt="Captured frame"
                      className="max-h-80 w-auto object-contain"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={analyzeCapturedFrame}
                    isLoading={isAnalyzing}
                    disabled={isAnalyzing}
                    icon={<Sparkles className="w-4 h-4" />}
                  >
                    {isAnalyzing ? 'Evaluating Snapshot...' : 'Analyze Captured Frame'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Live Telemetry & Detection Results (4 Cols) */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Live Inspection Metrics</CardTitle>
              <CardDescription>Telemetry from current capture session</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {analysisResult ? (
                <div className="space-y-3.5">
                  <div className="p-4 rounded-2xl bg-emerald-500/10">
                    <span className="text-[11px] text-[#00A86B] uppercase font-semibold tracking-wider">
                      Identified Weeds
                    </span>
                    <p className="text-2xl font-semibold text-[#1D1D1F] mt-0.5 font-mono tabular-nums">
                      {analysisResult.weed_detections} targets
                    </p>
                    <span className="text-xs text-[#86868B] font-mono tabular-nums">
                      {(analysisResult.confidence_avg * 100).toFixed(1)}% mean confidence
                    </span>
                  </div>

                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-[#86868B]">Species Found</span>
                    {analysisResult.detections.map((det, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-[#F5F5F7]/75 hover:bg-[#F5F5F7] text-xs flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              det.is_weed ? 'bg-[#5B4DF5]' : 'bg-[#34C759]'
                            }`}
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-[#1D1D1F] block truncate">
                              {det.class_label}
                            </span>
                            <span className="text-[10.5px] text-[#86868B] italic block truncate">
                              {det.scientific_name}
                            </span>
                          </div>
                        </div>
                        <Badge size="sm" variant="emerald" className="font-mono tabular-nums">
                          {(det.confidence * 100).toFixed(0)}%
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-6 text-center text-xs text-[#86868B]">
                  No frame analyzed yet. Capture a frame and run AI Analysis to see detections.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
