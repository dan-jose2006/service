import {
  Analysis,
  AnalysisListResponse,
  DashboardSummary,
  DashboardActivity,
  SystemStatus,
  ModelInfo,
  AppSettings,
} from '../types';
import { standaloneCloudApi } from '../utils/standaloneCloudApi';

const ENV_API_URL = (import.meta as any).env?.VITE_API_BASE_URL || '';
const API_BASE = ENV_API_URL ? `${ENV_API_URL.replace(/\/$/, '')}/api` : '/api';

class ApiService {
  private isJsonResponse(res: Response): boolean {
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json');
  }

  private async withCloudFallback<T>(
    backendCall: () => Promise<T>,
    cloudFallback: () => Promise<T>
  ): Promise<T> {
    try {
      return await backendCall();
    } catch (err: any) {
      if (err && err.__backendValidationError) {
        throw err;
      }
      return cloudFallback();
    }
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        Accept: 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!this.isJsonResponse(res)) {
      throw new Error('Static host or non-JSON backend response');
    }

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
      const err: any = new Error(errMsg);
      if (res.status >= 400 && res.status < 500 && res.status !== 404 && res.status !== 405) {
        err.__backendValidationError = true;
      }
      throw err;
    }

    return res.json();
  }

  // Dashboard
  async getDashboardSummary(): Promise<DashboardSummary> {
    return this.withCloudFallback(
      () => this.request<DashboardSummary>('/dashboard/summary'),
      () => standaloneCloudApi.getDashboardSummary()
    );
  }

  async getDashboardActivity(): Promise<DashboardActivity> {
    return this.withCloudFallback(
      () => this.request<DashboardActivity>('/dashboard/activity'),
      () => standaloneCloudApi.getDashboardActivity()
    );
  }

  // Detection
  async analyzeImage(
    file: File,
    confidenceThreshold = 0.20,
    analysisType: 'image' | 'batch' | 'video' | 'live' = 'image'
  ): Promise<Analysis> {
    return this.withCloudFallback(
      async () => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('confidence_threshold', confidenceThreshold.toString());
        formData.append('analysis_type', analysisType);

        const res = await fetch(`${API_BASE}/detection/analyze`, {
          method: 'POST',
          body: formData,
        });

        if (!this.isJsonResponse(res)) {
          throw new Error('Static host response');
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({ detail: 'Failed to analyze image' }));
          const err: any = new Error(errData.detail || 'Image analysis failed');
          if (res.status === 400 || res.status === 422) err.__backendValidationError = true;
          throw err;
        }

        return res.json();
      },
      () => standaloneCloudApi.analyzeImage(file, confidenceThreshold, analysisType)
    );
  }

  async analyzeBatch(
    files: File[],
    batchName?: string,
    confidenceThreshold = 0.20
  ): Promise<any> {
    return this.withCloudFallback(
      async () => {
        const formData = new FormData();
        files.forEach((file) => formData.append('files', file));
        if (batchName) formData.append('batch_name', batchName);
        formData.append('confidence_threshold', confidenceThreshold.toString());

        const res = await fetch(`${API_BASE}/detection/batch`, {
          method: 'POST',
          body: formData,
        });

        if (!this.isJsonResponse(res)) {
          throw new Error('Static host response');
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({ detail: 'Batch analysis failed' }));
          const err: any = new Error(errData.detail || 'Batch analysis failed');
          if (res.status === 400 || res.status === 422) err.__backendValidationError = true;
          throw err;
        }

        return res.json();
      },
      () => standaloneCloudApi.analyzeBatch(files, batchName, confidenceThreshold)
    );
  }

  async analyzeVideo(file: File, maxFrames = 12): Promise<any> {
    return this.withCloudFallback(
      async () => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('max_frames', maxFrames.toString());

        const res = await fetch(`${API_BASE}/detection/video`, {
          method: 'POST',
          body: formData,
        });

        if (!this.isJsonResponse(res)) {
          throw new Error('Static host response');
        }

        if (!res.ok) {
          const errData = await res.json().catch(() => ({ detail: 'Video analysis failed' }));
          const err: any = new Error(errData.detail || 'Video analysis failed');
          if (res.status === 400 || res.status === 422) err.__backendValidationError = true;
          throw err;
        }

        return res.json();
      },
      () => standaloneCloudApi.analyzeVideo(file, maxFrames)
    );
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
    return this.withCloudFallback(
      () => this.request<AnalysisListResponse>(`/detection/history${qs ? `?${qs}` : ''}`),
      () => standaloneCloudApi.getHistory(params)
    );
  }

  async getAnalysisDetail(id: number): Promise<Analysis> {
    return this.withCloudFallback(
      () => this.request<Analysis>(`/detection/history/${id}`),
      () => standaloneCloudApi.getAnalysisDetail(id)
    );
  }

  async deleteAnalysis(id: number): Promise<{ message: string }> {
    return this.withCloudFallback(
      () =>
        this.request<{ message: string }>(`/detection/history/${id}`, {
          method: 'DELETE',
        }),
      () => standaloneCloudApi.deleteAnalysis(id)
    );
  }

  // System & Model
  async getSystemStatus(): Promise<SystemStatus> {
    return this.withCloudFallback(
      () => this.request<SystemStatus>('/system/status'),
      () => standaloneCloudApi.getSystemStatus()
    );
  }

  async getModelInfo(): Promise<ModelInfo> {
    return this.withCloudFallback(
      () => this.request<ModelInfo>('/model/info'),
      () => standaloneCloudApi.getModelInfo()
    );
  }

  // Settings
  async getSettings(): Promise<AppSettings> {
    return this.withCloudFallback(
      () => this.request<AppSettings>('/settings'),
      () => standaloneCloudApi.getSettings()
    );
  }

  async updateSettings(data: {
    confidence_threshold: number;
    inference_mode: string;
    theme_preference?: string;
  }): Promise<any> {
    return this.withCloudFallback(
      () =>
        this.request<any>('/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }),
      () => standaloneCloudApi.updateSettings(data)
    );
  }
}

export const api = new ApiService();
