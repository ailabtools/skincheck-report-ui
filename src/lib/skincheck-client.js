// Node.js only. Pass credentials from a trusted server, never from the request.
import { setTimeout as sleep } from 'node:timers/promises';

const FRONT_MAPS = [
  'red_area',
  'brown_area',
  'texture_enhanced_pores',
  'texture_enhanced_blackheads',
  'texture_enhanced_oily_area',
  'texture_enhanced_lines',
  'water_area',
  'rough_area',
  'roi_outline_map',
  'texture_enhanced_bw',
];
const FRONT_MARKS = [
  'wrinkle_mark',
  'right_nasolabial_list',
  'right_mouth_list',
  'right_eye_wrinkle_list',
  'right_crowsfeet_list',
  'right_cheek_list',
  'left_nasolabial_list',
  'left_mouth_list',
  'left_eye_wrinkle_list',
  'left_crowsfeet_list',
  'left_cheek_list',
  'glabella_wrinkle_list',
  'forehead_wrinkle_list',
  'dark_circle_outline',
  'sensitivity_mark',
  'melanin_mark',
  'cheekbone_mark',
];

export class SkinCheckApiError extends Error {
  constructor(code, message, { httpStatus, businessCode } = {}) {
    super(message);
    this.name = 'SkinCheckApiError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.businessCode = businessCode;
  }
}

function deadline(ms, signal) {
  if (!Number.isSafeInteger(ms) || ms < 1 || ms > 2_147_483_647) {
    throw new SkinCheckApiError('INVALID_TIMEOUT', 'Set a positive timeout in milliseconds.');
  }
  const timeout = AbortSignal.timeout(ms);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

function interrupted(signal) {
  return signal.reason?.name === 'TimeoutError'
    ? new SkinCheckApiError('TIMEOUT', 'The SkinCheck request timed out.')
    : new SkinCheckApiError('ABORTED', 'The SkinCheck request was canceled.');
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function invalidResponse() {
  throw new SkinCheckApiError('INVALID_RESPONSE', 'Unexpected SkinCheck response.');
}

function safeCode(value, fallback, key) {
  return typeof value === 'string' && /^[\w.-]{1,128}$/.test(value) && !value.includes(key)
    ? value
    : fallback;
}

async function request(
  { apiKey, baseUrl = 'https://www.skincheck.pro', timeoutMs = 90000, signal },
  path,
  init = {}
) {
  if (!apiKey?.trim()) {
    throw new SkinCheckApiError('MISSING_KEY', 'Set an API key on the server.');
  }
  // Accept an HTTPS origin only. Never forward the authentication header to redirects.
  const origin = URL.canParse(baseUrl) && new URL(baseUrl);
  if (
    !origin ||
    origin.protocol !== 'https:' ||
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash
  ) {
    throw new SkinCheckApiError('INVALID_BASE_URL', 'Use an HTTPS origin for the API.');
  }

  const timeout = deadline(timeoutMs, signal);
  let response;
  let body;
  try {
    timeout.throwIfAborted();
    response = await fetch(`${origin.origin}/api/developer/v1/${path}`, {
      ...init,
      headers: { ...init.headers, 'skincheck-api-key': apiKey },
      redirect: 'error',
      cache: 'no-store',
      signal: timeout,
    });
    if (response.ok) body = await response.json();
    timeout.throwIfAborted();
  } catch (error) {
    if (timeout.aborted) throw interrupted(timeout);
    if (error instanceof SyntaxError) invalidResponse();
    throw new SkinCheckApiError('NETWORK_ERROR', 'Unable to reach SkinCheck.');
  }
  const httpStatus = response.status;
  if (!response.ok) {
    throw new SkinCheckApiError('HTTP_ERROR', 'SkinCheck returned an HTTP error.', { httpStatus });
  }
  // Business errors may arrive with HTTP 200. Do not forward localized upstream
  // messages, request headers or transport errors to callers.
  if (typeof body?.error_code !== 'string' || !Number.isInteger(body.code)) invalidResponse();
  if (body.error_code !== 'OK' || body.code !== 0) {
    const code =
      body.error_code === 'OK'
        ? 'BUSINESS_ERROR'
        : safeCode(body.error_code, 'BUSINESS_ERROR', apiKey);
    throw new SkinCheckApiError(code, 'SkinCheck rejected the request.', {
      httpStatus,
      businessCode: body.code,
    });
  }
  const task = body.data;
  if (task?.status === 'failed') {
    const code = safeCode(task.error?.code, 'TASK_FAILED', apiKey);
    throw new SkinCheckApiError(code, 'The SkinCheck task failed.', { httpStatus });
  }
  if (
    typeof task?.task_id !== 'string' ||
    !task.task_id.trim() ||
    task.task_id.includes(apiKey) ||
    !['queued', 'processing', 'succeeded'].includes(task.status) ||
    !task.product
  )
    invalidResponse();
  return body;
}

function isPro(data) {
  return (
    data?.product === 'skin_analysis_pro' && data.status === 'succeeded' && isObject(data.result)
  );
}

export async function analyzeSkinPro(config, jpeg) {
  if (!(jpeg instanceof Uint8Array) || !jpeg.length || jpeg.byteLength > 8 * 1024 * 1024) {
    throw new SkinCheckApiError('INVALID_IMAGE', 'Supply a JPEG portrait up to 8 MB.');
  }
  const form = new FormData();
  form.set('image', new Blob([jpeg], { type: 'image/jpeg' }), 'portrait.jpg');
  form.set('return_maps', FRONT_MAPS.join(','));
  form.set('return_marks', FRONT_MARKS.join(','));
  const analysis = await request(config, 'skin-analysis-pro', { method: 'POST', body: form });
  if (!isPro(analysis.data)) invalidResponse();
  return analysis;
}

export async function createSkincareAdviceTask(config, proData) {
  if (!isPro(proData) || !proData.task_id) {
    throw new SkinCheckApiError(
      'INVALID_PRO_DATA',
      'Pass the complete data object from a successful Pro response.'
    );
  }
  const task = await request(config, 'skincare-advice/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skin_analysis_data: proData, language: 'en' }),
  });
  if (task.data.product !== 'skincare_recommendations' || task.data.status !== 'queued')
    invalidResponse();
  return task;
}

async function readTask(config, taskId, suffix) {
  if (
    typeof taskId !== 'string' ||
    !taskId.trim() ||
    taskId === '.' ||
    taskId === '..' ||
    taskId.includes(config.apiKey)
  ) {
    throw new SkinCheckApiError('INVALID_TASK_ID', 'Supply the task ID returned by SkinCheck.');
  }
  const response = await request(config, `tasks/${encodeURIComponent(taskId)}${suffix}`);
  if (response.data.task_id !== taskId) invalidResponse();
  return response;
}

export async function getTaskStatus(config, taskId) {
  return readTask(config, taskId, '');
}

export async function getTaskResult(config, taskId) {
  const response = await readTask(config, taskId, '/result');
  if (response.data.status !== 'succeeded' || !isObject(response.data.result)) invalidResponse();
  return response;
}

// One deadline covers polling, sleeps and final result retrieval. Submissions
// are never retried because a repeat submission may create a second paid task.
export async function waitForTask(config, taskId, { timeoutMs = 360000, intervalMs = 2500 } = {}) {
  if (!Number.isInteger(intervalMs) || intervalMs < 2000 || intervalMs > 5000) {
    throw new SkinCheckApiError('INVALID_INTERVAL', 'Poll at intervals of 2000 to 5000 ms.');
  }
  const signal = deadline(timeoutMs, config.signal);
  const options = { ...config, signal };
  while (true) {
    const { data } = await getTaskStatus(options, taskId);
    if (data.status === 'succeeded') return getTaskResult(options, taskId);
    try {
      await sleep(intervalMs, undefined, { signal });
    } catch {
      throw interrupted(signal);
    }
  }
}
