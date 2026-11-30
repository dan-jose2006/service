import React, { useState, useRef } from 'react';
import {
  Layers,
  Upload,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  Download,
  Trash2,
  FileImage,
  RefreshCw,
  FolderArchive,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';
import { Analysis } from '../types';

interface QueueItem {
  id: string;
  file: File;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  result?: Analysis;
  error?: string;
}

export const BatchPage: React.FC = () => {
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [batchName, setBatchName] = useState(`Survey_Plot_${new Date().toISOString().slice(0, 10)}`);
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedBatch, setCompletedBatch] = useState<any | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilesAdded = (files: FileList | null) => {
    if (!files) return;
    const newItems: QueueItem[] = Array.from(files).map((f) => ({
      id: Math.random().toString(36).substring(2, 9),
      file: f,
      status: 'queued',
    }));
    setQueue((prev) => [...prev, ...newItems]);
    setCompletedBatch(null);
  };

  const removeQueueItem = (id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const clearQueue = () => {
    setQueue([]);
    setCompletedBatch(null);
  };

  const startBatchProcessing = async () => {
    if (queue.length === 0 || isProcessing) return;

    setIsProcessing(true);
    const filesToUpload = queue.map((q) => q.file);

    try {
      const res = await api.analyzeBatch(filesToUpload, batchName);
      setCompletedBatch(res);

      // Update queue statuses
      setQueue((prev) =>
        prev.map((item, idx) => ({
          ...item,
          status: 'completed',
          result: res.items[idx],
        }))
      );
    } catch (err: any) {
      console.error('Batch failed:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Add 3 synthetic test files to queue
  const generateSampleBatch = () => {
    const files: File[] = [];
    ['Quad_A', 'Quad_B', 'Quad_C'].forEach((name) => {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#1c3a27';
        ctx.fillRect(0, 0, 640, 480);
        ctx.fillStyle = '#34d399';
        ctx.fillRect(100, 100, 80, 80);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(300, 200, 70, 70);
      }
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `rice_field_${name}.jpg`, { type: 'image/jpeg' });
          files.push(file);
          if (files.length === 3) {
            const items: QueueItem[] = files.map((f) => ({
              id: Math.random().toString(36).substring(2, 9),
              file: f,
              status: 'queued',
            }));
            setQueue((prev) => [...prev, ...items]);
          }
        }
      });
    });
  };

  const completedCount = queue.filter((q) => q.status === 'completed').length;
  const progressPercent = queue.length > 0 ? Math.round((completedCount / queue.length) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner Notice */}
      <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-800/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-900/50 flex items-center justify-center text-amber-300 shrink-0">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-amber-300 tracking-wide">
              BATCH SURVEY ANALYSIS — DEMO MODE
            </h4>
            <p className="text-[11px] text-amber-200/80 leading-relaxed">
              Queue multiple drone or ground survey images. The system processes each image sequentially
              through the inference engine, storing individual records and batch statistics.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          <Button size="sm" variant="secondary" onClick={generateSampleBatch}>
            Load 3 Sample Images
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Upload & Queue (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle>Batch Survey Queue</CardTitle>
                  <CardDescription>
                    {queue.length} files queued for automated weed identification
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    placeholder="Batch Name"
                    className="px-3 py-1.5 rounded-lg bg-[#0E1416] border border-[#222E34] text-xs text-[#F3F4F6] focus:outline-none focus:border-emerald-500 w-48"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => fileInputRef.current?.click()}
                    icon={<Upload className="w-3.5 h-3.5" />}
                  >
                    Add Images
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {/* Progress Bar if processing or completed */}
              {queue.length > 0 && (
                <div className="mb-4 p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                  <div className="flex justify-between text-xs mb-1.5 font-medium">
                    <span className="text-[#9CA3AF]">Processing Progress</span>
                    <span className="text-emerald-400 font-mono">
                      {completedCount} / {queue.length} ({progressPercent}%)
                    </span>
                  </div>
                  <div className="w-full bg-[#1A2328] rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-300 rounded-full"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Queue List */}
              {queue.length > 0 ? (
                <div className="divide-y divide-[#1E272B] border border-[#1E272B] rounded-lg overflow-hidden max-h-[460px] overflow-y-auto">
                  {queue.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 flex items-center justify-between hover:bg-[#141C1F] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-[#182226] border border-[#27353C] flex items-center justify-center shrink-0">
                          <FileImage className="w-4 h-4 text-emerald-400" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F3F4F6] truncate">
                            {item.file.name}
                          </p>
                          <span className="text-[11px] text-[#6B7280]">
                            {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {item.status === 'queued' && (
                          <Badge variant="neutral" size="sm">
                            Queued
                          </Badge>
                        )}
                        {item.status === 'processing' && (
                          <Badge variant="amber" size="sm" className="animate-pulse">
                            Processing
                          </Badge>
                        )}
                        {item.status === 'completed' && item.result && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-amber-400">
                              {item.result.weed_detections} weeds
                            </span>
                            <Badge variant="emerald" size="sm">
                              Done
                            </Badge>
                          </div>
                        )}
                        <button
                          onClick={() => removeQueueItem(item.id)}
                          className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-400 hover:bg-[#1A2328] transition-colors"
                          title="Remove file"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-[#263238] hover:border-emerald-500/60 rounded-xl bg-[#0E1315]/60 hover:bg-[#12191C]/70 transition-all cursor-pointer group min-h-[300px]"
                >
                  <FolderArchive className="w-12 h-12 text-emerald-400/80 mb-3 group-hover:scale-105 transition-transform" />
                  <h4 className="text-sm font-semibold text-[#F3F4F6] mb-1">
                    Select Multiple Field Survey Photos
                  </h4>
                  <p className="text-xs text-[#9CA3AF] max-w-sm text-center mb-4">
                    Upload aerial drone surveys or field walk photos for automated sequential batch evaluation.
                  </p>
                  <Button size="sm" variant="secondary">
                    Browse Multiple Files
                  </Button>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleFilesAdded(e.target.files)}
              />
            </CardContent>

            {/* Bottom Actions */}
            <div className="p-4 border-t border-[#1E272B] bg-[#0E1416]/50 flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={clearQueue}
                disabled={queue.length === 0 || isProcessing}
              >
                Clear Queue
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={startBatchProcessing}
                disabled={queue.length === 0 || isProcessing}
                isLoading={isProcessing}
                icon={<Sparkles className="w-4 h-4" />}
              >
                {isProcessing ? 'Processing Batch...' : `Process ${queue.length} Images`}
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Column: Batch Summary & Analytics (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Batch Analysis Summary</CardTitle>
              <CardDescription>Aggregate metrics for current queue</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                  <span className="text-[10px] text-[#9CA3AF] uppercase">Completed</span>
                  <p className="text-xl font-bold text-emerald-400">{completedCount}</p>
                </div>
                <div className="p-3 rounded-lg bg-[#141C1F] border border-[#222E34]">
                  <span className="text-[10px] text-[#9CA3AF] uppercase">Remaining</span>
                  <p className="text-xl font-bold text-[#F3F4F6]">
                    {queue.length - completedCount}
                  </p>
                </div>
              </div>

              {completedBatch && (
                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/40 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Batch Completed Successfully</span>
                  </div>
                  <p className="text-[11px] text-[#9CA3AF] leading-relaxed">
                    All {completedBatch.total_files} images processed and stored in database. You can
                    review individual detection records in Detection History.
                  </p>
                </div>
              )}

              <div className="p-3 rounded-lg bg-[#141C1F] border border-[#222E34] text-xs space-y-2">
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Execution Strategy:</span>
                  <span className="font-medium text-[#F3F4F6]">Sequential Asynchronous</span>
                </div>
                <div className="flex justify-between text-[#9CA3AF]">
                  <span>Thread Safety:</span>
                  <span className="font-medium text-emerald-400">Isolated Sessions</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

