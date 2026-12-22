import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import test from 'node:test';
import {
  SkinCheckApiError,
  analyzeSkinPro,
  createSkincareAdviceTask,
  getTaskResult,
  getTaskStatus,
  waitForTask,
} from '../src/lib/skincheck-client.js';
import analyze from '../src/pages/api/analyze.js';

const photo = readFileSync(
  new URL('../src/config/skin-analyze-sample/front-portrait.jpg', import.meta.url)
);
const config = { apiKey: 'test-only' };
const api = 'https://www.skincheck.pro/api/developer/v1';
const success = data => ({ error_code: 'OK', code: 0, msg: '', data });
const pro = success({
  task_id: 'analysis-1',
  product: 'skin_analysis_pro',
  status: 'succeeded',
  created_at: 1,
  result: { result: { skin_age: { value: 31 } } },
  extension: true,
});
const task = (status, fields = {}) =>
  success({
    task_id: 'advice-1',
    product: 'skincare_recommendations',
    status,
    ...fields,
  });
const advice = { status: 'partial', guidance: [], extension: null };

function mockApi(t, ...replies) {
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, ...init });
    const next = replies.shift();
    if (!next) throw new Error('Unexpected request');
    if (typeof next === 'function') return next(init);
    return next instanceof Response ? next : Response.json(next);
  });
  return requests;
}

function apiError(code, details = {}) {
  return error => {
    assert.ok(error instanceof SkinCheckApiError);
    assert.equal(error.code, code);
    for (const [field, value] of Object.entries(details)) assert.equal(error[field], value);
    assert.ok(!JSON.stringify(error).includes(config.apiKey));
    assert.ok(!error.message.includes(config.apiKey));
    return true;
  };
}

test('Pro sends a JPEG multipart upload with the front maps and marks', async t => {
  const requests = mockApi(t, pro);
  assert.deepEqual(await analyzeSkinPro(config, photo), pro);
  assert.equal(requests.length, 1);
  const [req] = requests;
  assert.equal(req.url, api + '/skin-analysis-pro');
  assert.equal(req.method, 'POST');
  assert.equal(req.redirect, 'error');
  assert.equal(req.cache, 'no-store');
  assert.deepEqual(req.headers, { 'skincheck-api-key': config.apiKey });
  assert.equal(req.body.get('image').type, 'image/jpeg');
  assert.deepEqual(Buffer.from(await req.body.get('image').arrayBuffer()), photo);
  assert.equal(req.body.get('return_maps').split(',').length, 10);
  assert.ok(req.body.get('return_maps').includes('roi_outline_map'));
  assert.equal(req.body.get('return_marks').split(',').length, 17);
});

test('advice uses complete Pro data, polls status and reads a partial result once', async t => {
  const completed = task('succeeded', { result: advice });
  const requests = mockApi(t, task('queued'), task('processing'), task('succeeded'), completed);
  const queued = await createSkincareAdviceTask(config, pro.data);
  const result = await waitForTask(config, queued.data.task_id, { intervalMs: 2000 });
  assert.deepEqual(result, completed);
  assert.deepEqual(
    requests.map(req => req.url),
    [
      api + '/skincare-advice/tasks',
      api + '/tasks/advice-1',
      api + '/tasks/advice-1',
      api + '/tasks/advice-1/result',
    ]
  );
  const [create] = requests;
  assert.equal(create.method, 'POST');
  assert.equal(create.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(create.body), { skin_analysis_data: pro.data, language: 'en' });
  for (const req of requests) {
    assert.equal(req.headers['skincheck-api-key'], config.apiKey);
    assert.equal(req.redirect, 'error');
  }
});

test('invalid configuration and incomplete advice inputs never reach fetch', async t => {
  const requests = mockApi(t);
  await assert.rejects(analyzeSkinPro({}, photo), apiError('MISSING_KEY'));
  await assert.rejects(analyzeSkinPro(config, new Uint8Array()), apiError('INVALID_IMAGE'));
  for (const baseUrl of [
    'http://example.org',
    'https://example.org/?x=1',
    'https://example.org/path',
  ]) {
    await assert.rejects(
      analyzeSkinPro({ ...config, baseUrl }, photo),
      apiError('INVALID_BASE_URL')
    );
  }
  for (const invalid of [
    pro,
    { task_id: 'a' },
    { ...pro.data, product: 'skin_analysis_basic' },
    { ...pro.data, status: 'failed' },
    { ...pro.data, result: [] },
  ]) {
    await assert.rejects(createSkincareAdviceTask(config, invalid), apiError('INVALID_PRO_DATA'));
  }
  await assert.rejects(getTaskStatus(config, '..'), apiError('INVALID_TASK_ID'));
  await assert.rejects(getTaskResult(config, config.apiKey), apiError('INVALID_TASK_ID'));
  await assert.rejects(waitForTask(config, 'a', { intervalMs: 0 }), apiError('INVALID_INTERVAL'));
  await assert.rejects(
    waitForTask(config, 'a', { timeoutMs: Infinity }),
    apiError('INVALID_TIMEOUT')
  );
  assert.equal(requests.length, 0);
});

test('task ID is encoded as a single path segment on a configured HTTPS origin', async t => {
  const taskId = 'abc/789?x=#';
  const requests = mockApi(t, task('processing', { task_id: taskId }));
  await getTaskStatus({ ...config, baseUrl: 'https://example.org/' }, taskId);
  assert.equal(requests[0].url, 'https://example.org/api/developer/v1/tasks/abc%2F789%3Fx%3D%23');
});

test('both business status fields are checked on HTTP 200 without echoing upstream messages', async t => {
  const error = { error_code: 'ERROR_PARAM', code: 401, msg: config.apiKey, data: null };
  const requests = mockApi(t, error, { ...error, error_code: 'OK' }, { ...error, code: 0 });
  await assert.rejects(
    analyzeSkinPro(config, photo),
    apiError('ERROR_PARAM', { businessCode: 401, httpStatus: 200 })
  );
  await assert.rejects(createSkincareAdviceTask(config, pro.data), apiError('BUSINESS_ERROR'));
  await assert.rejects(getTaskResult(config, 'advice-1'), apiError('ERROR_PARAM'));
  assert.equal(requests.length, 3);
});

test('failed task carries the nested error code and stops polling before result retrieval', async t => {
  const failed = task('failed', { error: { code: 'queue_timeout' } });
  const failedPro = success({
    product: 'skin_analysis_pro',
    status: 'failed',
    task_id: 'a',
    error: { code: 'analysis_failed' },
  });
  const requests = mockApi(t, failed, failed, failedPro);
  await assert.rejects(waitForTask(config, 'advice-1'), apiError('queue_timeout'));
  assert.equal(requests.length, 1);
  await assert.rejects(getTaskResult(config, 'advice-1'), apiError('queue_timeout'));
  await assert.rejects(analyzeSkinPro(config, photo), apiError('analysis_failed'));
});

test('network, gateway, malformed JSON and inconsistent task data remain distinct', async t => {
  const requests = mockApi(
    t,
    () => {
      throw new Error(config.apiKey);
    },
    new Response('gateway', { status: 503 }),
    new Response('not JSON'),
    {},
    task('processing'),
    task('succeeded'),
    task('succeeded', { result: {} })
  );
  await assert.rejects(analyzeSkinPro(config, photo), apiError('NETWORK_ERROR'));
  await assert.rejects(analyzeSkinPro(config, photo), apiError('HTTP_ERROR', { httpStatus: 503 }));
  await assert.rejects(getTaskStatus(config, 'a'), apiError('INVALID_RESPONSE'));
  await assert.rejects(getTaskStatus(config, 'a'), apiError('INVALID_RESPONSE'));
  await assert.rejects(getTaskStatus(config, 'different'), apiError('INVALID_RESPONSE'));
  await assert.rejects(getTaskResult(config, 'advice-1'), apiError('INVALID_RESPONSE'));
  await assert.rejects(analyzeSkinPro(config, photo), apiError('INVALID_RESPONSE'));
  assert.equal(requests.length, 7);
});

test('deadlines stop polling during delay or fetch, and canceled requests are never submitted', async t => {
  const requests = mockApi(
    t,
    task('queued'),
    ({ signal }) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, 1000);
        signal.addEventListener(
          'abort',
          () => {
            clearTimeout(timer);
            reject(signal.reason);
          },
          { once: true }
        );
      })
  );
  await assert.rejects(waitForTask(config, 'advice-1', { timeoutMs: 20 }), apiError('TIMEOUT'));
  await assert.rejects(analyzeSkinPro({ ...config, timeoutMs: 20 }, photo), apiError('TIMEOUT'));
  await assert.rejects(
    analyzeSkinPro({ ...config, signal: AbortSignal.abort() }, photo),
    apiError('ABORTED')
  );
  assert.equal(requests.length, 2);
});

// Exercise the actual Next API handler with memory streams, never a network socket.
async function post({ method = 'POST', chunks = [photo], headers, advice: includeAdvice } = {}) {
  const req = Object.assign(Readable.from(chunks), {
    method,
    query: includeAdvice ? { advice: '1' } : {},
    headers: {
      host: 'example.org',
      origin: 'https://example.org',
      'content-type': 'image/jpeg',
      ...headers,
    },
  });
  const res = Object.assign(new EventEmitter(), {
    headers: {},
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
    },
  });
  await analyze(req, res);
  assert.equal(res.headers['Cache-Control'], 'private, no-store');
  assert.ok(!JSON.stringify(res.body).includes(config.apiKey));
  return res;
}

function mockServer(t, ...replies) {
  process.env.SKINCHECK_API_KEY = config.apiKey;
  delete process.env.SKINCHECK_API_BASE_URL;
  t.after(() => {
    delete process.env.SKINCHECK_API_KEY;
  });
  return mockApi(t, ...replies);
}

test('API route checks method and returns setup instructions without a key or upload', async t => {
  delete process.env.SKINCHECK_API_KEY;
  const requests = mockApi(t);
  const res = await post({ chunks: [], headers: { origin: undefined } });
  assert.equal(res.statusCode, 501);
  assert.match(res.body.error, /SKINCHECK_API_KEY.*\.env\.local/);
  const denied = await post({ method: 'GET' });
  assert.equal(denied.statusCode, 405);
  assert.equal(denied.headers.Allow, 'POST');
  assert.equal(requests.length, 0);
});

test('API route rejects cross-origin, oversized, unsupported, corrupt or out-of-bounds photos before fetch', async t => {
  const requests = mockServer(t);
  const tooSmall = Buffer.from(photo);
  const frame = photo.indexOf(Buffer.from([0xff, 0xc0]));
  assert.ok(frame > 0);
  tooSmall.writeUInt16BE(200, frame + 5);
  assert.equal((await post({ headers: { origin: 'https://other.example.org' } })).statusCode, 403);
  assert.equal((await post({ headers: { 'sec-fetch-site': 'cross-site' } })).statusCode, 403);
  assert.equal((await post({ headers: { 'content-type': 'image/png' } })).statusCode, 415);
  assert.equal((await post({ headers: { 'content-length': '8388609' } })).statusCode, 413);
  assert.equal((await post({ chunks: [photo, Buffer.alloc(8388608)] })).statusCode, 413);
  for (const bytes of [
    Buffer.from('no'),
    photo.subarray(0, 60),
    tooSmall,
    photo.subarray(0, -10),
  ]) {
    assert.equal((await post({ chunks: [bytes] })).statusCode, 400);
  }
  assert.equal(requests.length, 0);
});

test('API route defaults to Pro only and returns advice separately on opt-in', async t => {
  const requests = mockServer(
    t,
    pro,
    pro,
    task('queued'),
    task('succeeded'),
    task('succeeded', { result: advice })
  );
  const first = await post({ chunks: [photo.subarray(0, 500), photo.subarray(500)] });
  assert.equal(first.statusCode, 200);
  assert.deepEqual(first.body, { analysis: pro, advice: null });
  assert.equal(requests.length, 1);
  const second = await post({ advice: true });
  assert.equal(second.statusCode, 200);
  assert.deepEqual(second.body, { analysis: pro, advice });
  assert.equal(requests.length, 5);
});

test('API errors are sanitized and optional advice failure preserves the Pro response', async t => {
  const error = { error_code: 'ERROR_PARAM', code: 401, msg: config.apiKey, data: null };
  const requests = mockServer(t, error, pro, error);
  const failed = await post();
  assert.equal(failed.statusCode, 502);
  assert.ok(failed.body.error);
  const partial = await post({ advice: true });
  assert.equal(partial.statusCode, 200);
  assert.deepEqual(partial.body.analysis, pro);
  assert.equal(partial.body.advice, null);
  assert.match(partial.body.warning, /unavailable/);
  assert.equal(requests.length, 3);
});
