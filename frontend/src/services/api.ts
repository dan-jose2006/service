import {
  Analysis,
  AnalysisListResponse,
  DashboardSummary,
  DashboardActivity,
  SystemStatus,
  ModelInfo,
  AppSettings,
} from '../types';

const API_BASE = '/api';

class ApiService {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        Accept: 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!res.ok) {
      let errMsg = `Request failed: ${res.statusText}`;
      try {
        const errorData = await res.json();
        if (errorData.detail) {
          errMsg = typeof errorData.detail === 'string' ? errorData.detail : JSON.stringify(errorData.detail);
        }
      } catch {
        // use default message
      }
      throw new Error(errMsg);
    }

    return res.json();
  }

  // Dashboard
  async getDashboardSummary(): Promise<DashboardSummary> {
    return this.request<DashboardSummary>('/dashboard/summary');
  }

  async getDashboardActivity(): Promise<DashboardActivity> {
    return this.request<DashboardActivity>('/dashboard/activity');
  }

  // Detection
  async analyzeImage(
    file: File,
    confidenceThreshold = 0.40,
    analysisType = 'image'
  ): Promise<Analysis> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('confidence_threshold', confidenceThreshold.toString());
    formData.append('analysis_type', analysisType);

    const res = await fetch(`${API_BASE}/detection/analyze`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to analyze image' }));
      throw new Error(err.detail || 'Image analysis failed');
    }

    return res.json();
  }

  async analyzeBatch(
    files: File[],
    batchName?: string,
    confidenceThreshold = 0.40
  ): Promise<any> {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    if (batchName) formData.append('batch_name', batchName);
    formData.append('confidence_threshold', confidenceThreshold.toString());

    const res = await fetch(`${API_BASE}/detection/batch`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Batch analysis failed' }));
      throw new Error(err.detail || 'Batch analysis failed');
    }

    return res.json();
  }

  async analyzeVideo(file: File, maxFrames = 12): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('max_frames', maxFrames.toString());

    const res = await fetch(`${API_BASE}/detection/video`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Video analysis failed' }));
      throw new Error(err.detail || 'Video analysis failed');
    }

    return res.json();
  }

  // History
  async getHistory(params?: {
    search?: string;
    analysis_type?: string;
    inference_mode?: string;
    page?: number;
    limit?: number;
  }): Promise<AnalysisListResponse> {
    const query = new URLSearchParams();
    if (params?.search) query.append('search', params.search);
    if (params?.analysis_type && params.analysis_type !== 'all') {
      query.append('analysis_type', params.analysis_type);
    }
    if (params?.inference_mode && params.inference_mode !== 'all') {
      query.append('inference_mode', params.inference_mode);
    }
    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());

    const qs = query.toString();
    return this.request<AnalysisListResponse>(`/detection/history${qs ? `?${qs}` : ''}`);
  }

  async getAnalysisDetail(id: number): Promise<Analysis> {
    return this.request<Analysis>(`/detection/history/${id}`);
  }

  async deleteAnalysis(id: number): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/detection/history/${id}`, {
      method: 'DELETE',
    });
  }

  // System & Model
  async getSystemStatus(): Promise<SystemStatus> {
    return this.request<SystemStatus>('/system/status');
  }

  async getModelInfo(): Promise<ModelInfo> {
    return this.request<ModelInfo>('/model/info');
  }

  // Settings
  async getSettings(): Promise<AppSettings> {
    return this.request<AppSettings>('/settings');
  }

  async updateSettings(data: {
    confidence_threshold: number;
    inference_mode: string;
    theme_preference?: string;
  }): Promise<any> {
    return this.request<any>('/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
  }
}

export const api = new ApiService();
