export interface SkinCheckConfig {
  apiKey: string;
  /** HTTPS origin, defaults to https://www.skincheck.pro */
  baseUrl?: string;
  /** Per request, defaults to 90 seconds. */
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface PollOptions {
  /** End-to-end polling timeout, defaults to six minutes. */
  timeoutMs?: number;
  /** 2000 to 5000 milliseconds. */
  intervalMs?: number;
}

export class SkinCheckApiError extends Error {
  constructor(
    code: string,
    message: string,
    details?: { httpStatus?: number; businessCode?: number }
  );
  /** Business error_code, task error.code or a local error identifier. */
  readonly code: string;
  readonly httpStatus?: number;
  readonly businessCode?: number;
}

export interface Task {
  task_id: string;
  product: string;
  status: 'queued' | 'processing' | 'succeeded';
  created_at?: number;
  completed_at?: number | null;
  expires_at?: number | null;
  [key: string]: unknown;
}

export interface Envelope<T extends Task> {
  error_code: 'OK';
  code: 0;
  msg: string;
  data: T;
  [key: string]: unknown;
}

export interface CompletedTask extends Task {
  status: 'succeeded';
  result: Record<string, unknown>;
}

export interface ProTask extends CompletedTask {
  product: 'skin_analysis_pro';
}

export interface QueuedAdviceTask extends Task {
  product: 'skincare_recommendations';
  status: 'queued';
}

export function analyzeSkinPro(
  config: SkinCheckConfig,
  jpeg: Uint8Array
): Promise<Envelope<ProTask>>;
export function createSkincareAdviceTask(
  config: SkinCheckConfig,
  proData: ProTask
): Promise<Envelope<QueuedAdviceTask>>;
export function getTaskStatus(config: SkinCheckConfig, taskId: string): Promise<Envelope<Task>>;
export function getTaskResult(
  config: SkinCheckConfig,
  taskId: string
): Promise<Envelope<CompletedTask>>;
export function waitForTask(
  config: SkinCheckConfig,
  taskId: string,
  options?: PollOptions
): Promise<Envelope<CompletedTask>>;
