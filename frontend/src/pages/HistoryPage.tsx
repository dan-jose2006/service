import React, { useEffect, useState } from 'react';
import {
  Search,
  Trash2,
  Eye,
  Download,
  ChevronLeft,
  ChevronRight,
  FileImage,
  RefreshCw,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { api } from '../services/api';
import { Analysis } from '../types';

export const HistoryPage: React.FC = () => {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [analysisType, setAnalysisType] = useState('all');
  const [inferenceMode, setInferenceMode] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  const [selectedAnalysis, setSelectedAnalysis] = useState<Analysis | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Analysis | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const res = await api.getHistory({
        search: search.trim() || undefined,
        analysis_type: analysisType,
        inference_mode: inferenceMode,
        page,
        limit: 10,
      });
      setAnalyses(res.items);
      setTotalCount(res.total);
      setPages(res.pages);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [page, analysisType, inferenceMode]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadHistory();
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    setIsDeleting(true);
    try {
      await api.deleteAnalysis(itemToDelete.id);
      setItemToDelete(null);
      if (selectedAnalysis?.id === itemToDelete.id) {
        setSelectedAnalysis(null);
      }
      loadHistory();
    } catch (err) {
      console.error('Delete failed:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-8">
      {/* Header and Search Controls */}
      <div className="liquid-glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-[20px] font-semibold text-[#1d1d1f] tracking-[-0.025em]">
            Detection History
          </h2>
          <p className="text-xs text-[#1d1d1f]/60 mt-0.5">
            Archival repository of all processed crop inspections and weed evaluations
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search filename..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3.5 py-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.06] text-xs text-[#1D1D1F] focus:outline-none focus:bg-white focus:border-[#00A86B]/50 w-44 transition-all"
            />
          </div>

          <select
            value={analysisType}
            onChange={(e) => {
              setAnalysisType(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 rounded-full bg-[#F5F5F7] border border-black/[0.06] text-xs text-[#1D1D1F] focus:outline-none focus:border-[#00A86B]"
          >
            <option value="all">All Types</option>
            <option value="image">Single Image</option>
            <option value="batch">Batch Survey</option>
            <option value="video">Video</option>
            <option value="live">Live Stream</option>
          </select>

          <Button type="submit" size="sm" variant="secondary">
            Filter
          </Button>
        </form>
      </div>

      {/* History Table Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>
              Archived Analysis Records (<span className="font-mono tabular-nums">{totalCount}</span>)
            </CardTitle>
            <Button
              size="sm"
              variant="outline"
              onClick={loadHistory}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {analyses.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F5F7]/80 text-[#86868B] border-b border-black/[0.06] uppercase text-[10.5px] tracking-wider font-semibold">
                  <tr>
                    <th className="p-4">Thumbnail</th>
                    <th className="p-4">File Name</th>
                    <th className="p-4">Modality</th>
                    <th className="p-4">Weeds Localized</th>
                    <th className="p-4">Avg Confidence</th>
                    <th className="p-4">Execution Time</th>
                    <th className="p-4">Date Recorded</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05]">
                  {analyses.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F5F5F7]/60 transition-colors">
                      <td className="p-4">
                        <div className="w-10 h-10 rounded-xl bg-[#F5F5F7] border border-black/[0.06] overflow-hidden flex items-center justify-center">
                          {item.annotated_url || item.original_url ? (
                            <img
                              src={item.annotated_url || item.original_url}
                              alt={item.filename}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <FileImage className="w-4 h-4 text-[#86868B]" />
                          )}
                        </div>
                      </td>
                      <td className="p-4 font-semibold text-[#1D1D1F] max-w-xs truncate">
                        {item.filename}
                      </td>
                      <td className="p-4">
                        <Badge size="sm" variant="neutral">
                          {item.analysis_type.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-amber-700 bg-amber-500/12 rounded-full px-2.5 py-0.5 font-mono tabular-nums">
                          {item.weed_detections} weeds
                        </span>
                      </td>
                      <td className="p-4 font-mono tabular-nums text-[#00A86B] font-semibold">
                        {(item.confidence_avg * 100).toFixed(1)}%
                      </td>
                      <td className="p-4 text-[#86868B] font-mono tabular-nums">
                        {item.processing_time_ms.toFixed(0)} ms
                      </td>
                      <td className="p-4 text-[#86868B] tabular-nums">
                        {new Date(item.created_at).toLocaleString()}
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedAnalysis(item)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
                            title="Inspect details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <a
                            href={item.annotated_url || item.original_url}
                            download={`riceguard_${item.id}.jpg`}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#86868B] hover:text-[#00A86B] hover:bg-emerald-500/10 transition-colors"
                            title="Download image"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <button
                            onClick={() => setItemToDelete(item)}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-[#86868B] hover:text-[#FF3B30] hover:bg-red-500/10 transition-colors"
                            title="Delete record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8">
              <EmptyState
                title="No History Records Found"
                description="Records of processed rice field images and batch surveys will appear here."
              />
            </div>
          )}
        </CardContent>

        {pages > 1 && (
          <div className="px-6 py-4 border-t border-black/[0.05] bg-[#F5F5F7]/70 flex items-center justify-between text-xs text-[#86868B]">
            <span className="tabular-nums">
              Page {page} of {pages} ({totalCount} total)
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                icon={<ChevronLeft className="w-3.5 h-3.5" />}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= pages}
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                icon={<ChevronRight className="w-3.5 h-3.5" />}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Detail Inspection Modal */}
      {selectedAnalysis && (
        <Modal
          isOpen={!!selectedAnalysis}
          onClose={() => setSelectedAnalysis(null)}
          title={`Analysis Record #${selectedAnalysis.id}: ${selectedAnalysis.filename}`}
          description={`Recorded on ${new Date(selectedAnalysis.created_at).toLocaleString()}`}
          maxWidth="4xl"
        >
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-xs font-semibold text-[#86868B] block mb-2">
                  Annotated Image (Bounding Overlays)
                </span>
                <div className="bg-[#0A0A0C] rounded-[20px] p-1.5 ring-1 ring-black/10">
                  <div className="rounded-[14px] overflow-hidden bg-black aspect-video flex items-center justify-center">
                    <img
                      src={selectedAnalysis.annotated_url || selectedAnalysis.original_url}
                      alt="Annotated"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              </div>
              <div>
                <span className="text-xs font-semibold text-[#86868B] block mb-2">
                  Original Source Image
                </span>
                <div className="bg-[#0A0A0C] rounded-[20px] p-1.5 ring-1 ring-black/10">
                  <div className="rounded-[14px] overflow-hidden bg-black aspect-video flex items-center justify-center">
                    <img
                      src={selectedAnalysis.original_url}
                      alt="Original"
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-[#1D1D1F] block mb-2">
                Detected Species ({selectedAnalysis.detections.length})
              </span>
              <div className="border border-black/[0.06] rounded-2xl overflow-hidden max-h-48 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F5F7] text-[#86868B] text-[10px] uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="p-3">Class Label</th>
                      <th className="p-3">Botanical Name</th>
                      <th className="p-3">Confidence</th>
                      <th className="p-3">Severity</th>
                      <th className="p-3">Bounding Box</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.05]">
                    {selectedAnalysis.detections.map((d, i) => (
                      <tr key={i} className="hover:bg-[#F5F5F7]/60 transition-colors">
                        <td className="p-3 font-semibold text-[#1D1D1F]">{d.class_label}</td>
                        <td className="p-3 text-[#86868B] italic">{d.scientific_name || '—'}</td>
                        <td className="p-3 text-[#00A86B] font-mono tabular-nums font-semibold">
                          {(d.confidence * 100).toFixed(1)}%
                        </td>
                        <td className="p-3">
                          <Badge
                            size="sm"
                            variant={
                              d.severity_level === 'high'
                                ? 'red'
                                : d.severity_level === 'medium'
                                ? 'amber'
                                : 'blue'
                            }
                          >
                            {d.severity_level}
                          </Badge>
                        </td>
                        <td className="p-3 font-mono tabular-nums text-[11px] text-[#86868B]">
                          [x: {d.bbox.x}, y: {d.bbox.y}, w: {d.bbox.width}, h: {d.bbox.height}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <Modal
          isOpen={!!itemToDelete}
          onClose={() => setItemToDelete(null)}
          title="Confirm Record Deletion"
          description="This action cannot be undone."
          maxWidth="md"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#86868B] leading-relaxed">
              Are you sure you want to permanently delete the detection record for{' '}
              <strong className="text-[#1D1D1F]">{itemToDelete.filename}</strong> and its
              corresponding images stored on disk?
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setItemToDelete(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={confirmDelete}
                isLoading={isDeleting}
                icon={<Trash2 className="w-3.5 h-3.5" />}
              >
                Delete Record
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
