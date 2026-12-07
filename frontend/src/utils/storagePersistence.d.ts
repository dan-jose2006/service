export interface PersistedMediaRecord {
  key: string;
  blob: Blob;
  url: string;
  name: string;
  mimeType: string;
  size: number;
  timestamp: number;
  [extra: string]: any;
}

export function saveMediaBlob(
  key: string,
  fileOrBlob: File | Blob,
  metadata?: Record<string, any>
): Promise<boolean>;

export function loadMediaBlob(key: string): Promise<PersistedMediaRecord | null>;

export function clearMediaBlob(key: string): Promise<boolean>;

export function saveWorkspaceState<T = any>(workspaceKey: string, stateObj: T): boolean;

export function loadWorkspaceState<T = any>(workspaceKey: string): T | null;

export function clearWorkspaceState(workspaceKey: string): void;

export function getPersistedDetectionHistory(): any[];

export function appendDetectionHistoryLog(entry: any): any[];

export function removePersistedDetectionHistoryItem(id: string | number): any[];

export function clearPersistedDetectionHistory(): void;

export function mergeAndDeduplicateHistory(
  backendItems?: any[],
  persistedItems?: any[]
): any[];
