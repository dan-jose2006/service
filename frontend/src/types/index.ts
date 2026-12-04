export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectionItem {
  id?: number;
  class_label: string;
  scientific_name?: string;
  confidence: number;
  bbox: BoundingBox;
  is_weed: boolean;
  severity_level: 'low' | 'medium' | 'high';
  area_ratio?: number;
  metadata?: string;
}

export interface Analysis {
  id: number;
  filename: string;
  original_url: string;
  annotated_url: string | null;
  analysis_type: 'image' | 'batch' | 'video' | 'live';
  total_detections: number;
  weed_detections: number;
  confidence_avg: number;
  inference_mode: string;
  processing_time_ms: number;
  image_width: number;
  image_height: number;
  status: 'completed' | 'failed' | 'processing';
  error_message?: string;
  batch_id?: number;
  created_at: string;
  detections: DetectionItem[];
}

export interface AnalysisListResponse {
  items: Analysis[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface DashboardSummary {
  total_images_analyzed: number;
  total_weed_detections: number;
  average_confidence: number;
  total_sessions: number;
  processing_status: string;
  active_engine: string;
  inference_mode: string;
  storage_used_mb: number;
}

export interface ActivityTrendItem {
  date: string;
  images_count: number;
  weeds_count: number;
}

export interface WeedDistributionItem {
  name: string;
  scientific_name?: string;
  count: number;
  percentage: number;
  color?: string;
}

export interface ConfidenceBucketItem {
  range_label: string;
  count: number;
}

export interface DashboardActivity {
  trends: ActivityTrendItem[];
  distribution: WeedDistributionItem[];
  confidence_distribution: ConfidenceBucketItem[];
}

export interface SystemStatus {
  backend_online: boolean;
  database_connected: boolean;
  active_inference_engine: string;
  inference_device: string;
  inference_mode: string;
  cpu_percent: number;
  memory_percent: number;
  memory_total_gb: number;
  memory_used_gb: number;
  disk_percent: number;
  disk_free_gb: number;
  storage_directory: string;
  app_version: string;
  uptime_seconds: number;
  hpc_ready: boolean;
}

export interface ClassMetadata {
  class_id?: number;
  raw_name?: string;
  name: string;
  scientific_name: string;
  type: string;
  severity: string;
  is_weed?: boolean;
}

export interface ValidationTelemetry {
  platform?: string;
  dataset_size?: number;
  model_architecture?: string;
  input_resolution?: string;
  num_classes?: number;
  mAP50?: number;
  mAP50_95?: number;
  precision?: number;
  recall?: number;
}

export interface ModelInfo {
  engine_name: string;
  model_name: string;
  model_status: string;
  model_format: string;
  model_path: string;
  is_connected: boolean;
  device: string;
  cuda_available: boolean;
  input_dimensions: string;
  confidence_threshold: number;
  inference_mode: string;
  supported_classes: ClassMetadata[];
  training_metrics?: ValidationTelemetry | null;
  hpc_compatible: boolean;
  notes: string;
}

export interface AppSettings {
  project_name: string;
  version: string;
  environment: string;
  inference_mode: string;
  model_format: string;
  model_path: string;
  inference_device: string;
  confidence_threshold: number;
  max_upload_size_mb: number;
  allowed_image_extensions: string[];
  allowed_video_extensions: string[];
  storage_directory: string;
  database_backend: string;
  hpc_ready: boolean;
}
