import {
  analyzeSkinPro,
  createSkincareAdviceTask,
  waitForTask,
} from '../../lib/skincheck-client.js';

export const config = { api: { bodyParser: false, responseLimit: '32mb' } };
const MAX_BYTES = 8 * 1024 * 1024;

function isSameOrigin(req) {
  const { origin, host, 'sec-fetch-site': site } = req.headers;
  if (site && site !== 'same-origin') return false;
  return Boolean(host && (origin === `https://${host}` || origin === `http://${host}`));
}

// Check the JPEG signature, frame dimensions and scan before forwarding.
// Compressed data is decoded by the analysis service.
function validPortrait(bytes) {
  if (bytes.length < 4 || bytes.readUInt16BE(0) !== 0xffd8) return false;
  let frame = false;
  let offset = 2;
  while (offset + 3 < bytes.length) {
    if (bytes[offset++] !== 0xff) return false;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (offset + 2 > bytes.length) return false;
    const size = bytes.readUInt16BE(offset);
    if (size < 2 || offset + size > bytes.length) return false;
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (size < 11 || size !== 8 + 3 * bytes[offset + 7]) return false;
      const height = bytes.readUInt16BE(offset + 3);
      const width = bytes.readUInt16BE(offset + 5);
      if (height <= 200 || height >= 4096 || width <= 200 || width >= 4096) return false;
      frame = true;
    }
    if (marker === 0xda) {
      return frame && size >= 8 && bytes.indexOf(Buffer.from([0xff, 0xd9]), offset + size + 1) >= 0;
    }
    offset += size;
  }
  return false;
}

async function readImage(req) {
  const chunks = [];
  let size = 0;
  // Also enforce the limit on chunked uploads with no Content-Length.
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > MAX_BYTES) {
      req.resume();
      return null;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}

export default async function analyze(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST with a JPEG portrait.' });
  }
  const apiKey = process.env.SKINCHECK_API_KEY?.trim();
  if (!apiKey) {
    return res.status(501).json({
      error:
        'Set SKINCHECK_API_KEY in .env.local on your server and restart the app to enable live analysis.',
    });
  }

  // This template is for local use. Require authentication and enforce quotas
  // at your application gateway before exposing live analysis to other users.
  if (!isSameOrigin(req))
    return res.status(403).json({ error: 'Use the same origin as the report.' });
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'image/jpeg') {
    return res.status(415).json({ error: 'Upload a JPEG portrait.' });
  }
  const tooLarge = () => res.status(413).json({ error: 'Use a JPEG no larger than 8 MB.' });
  if (Number(req.headers['content-length']) > MAX_BYTES) return tooLarge();

  let jpeg;
  try {
    jpeg = await readImage(req);
  } catch {
    return res.status(400).json({ error: 'Unable to read the photo.' });
  }
  if (!jpeg) return tooLarge();
  if (!validPortrait(jpeg)) {
    return res
      .status(400)
      .json({ error: 'Use a valid JPEG with each dimension between 201 and 4095 pixels.' });
  }

  const controller = new AbortController();
  res.once('close', () => controller.abort());
  const client = {
    apiKey,
    baseUrl: process.env.SKINCHECK_API_BASE_URL?.trim() || undefined,
    signal: controller.signal,
  };
  let analysis;
  try {
    analysis = await analyzeSkinPro(client, jpeg);
  } catch (error) {
    if (controller.signal.aborted) return;
    if (error.code === 'TIMEOUT') {
      return res
        .status(504)
        .json({ error: 'Analysis timed out. Check the task status before resubmitting.' });
    }
    return res.status(502).json({ error: 'SkinCheck could not complete the analysis.' });
  }

  const report = { analysis, advice: null };
  if (req.query.advice === '1') {
    try {
      const task = await createSkincareAdviceTask(client, analysis.data);
      const { data } = await waitForTask(client, task.data.task_id);
      if (data.product !== 'skincare_recommendations') throw new Error('Unexpected advice result.');
      report.advice = data.result;
    } catch {
      if (controller.signal.aborted) return;
      // Preserve a successful analysis even if the optional second task fails.
      report.warning = 'Your analysis is ready. Care guidance is unavailable for this report.';
    }
  }
  return res.status(200).json(report);
}
