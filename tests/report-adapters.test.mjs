import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  getProfessionalReport,
  normalizeProResponse,
} from '../src/adapters/professional-report.js';
import { buildCarePlanViewModel, isProductUrl } from '../src/adapters/care-plan-view-model.js';
import { getRoiLayers, toImageSource } from '../src/adapters/skin-evidence.js';

const sample = file =>
  JSON.parse(readFileSync(new URL('../src/config/skin-analyze-sample/' + file, import.meta.url)));
const demo = sample('pro-api-response.json');
const care = sample('care-report.en.json');
const recommendations = sample('product-recommendation.en.json');

test('the demo joins measured scores, front maps, facial markers and care references', () => {
  const report = getProfessionalReport('en', { response: demo, reportData: care });
  assert.equal(report.overall.score, 73);
  assert.equal(report.profile.estimatedSkinAge.value, 31);
  assert.equal(report.scoreDimensionCards.length, 11);
  assert.equal(report.analysisModules.length, 8);
  const { analysisViews, layerPore } = report.mapAnalysis;
  assert.equal(analysisViews.filter(view => view.kind === 'map' && view.available).length, 9);
  assert.equal(layerPore.metrics[0][1], '850');
  assert.match(layerPore.image, /^data:image\/png;base64,/);
  const mark = analysisViews.find(view => view.id === 'roi:papules');
  assert.ok(getRoiLayers(mark.roi, 'front').some(layer => layer.field === 'acne'));
  assert.equal(layerPore.concernAdvice[0].concernId, 'ENLARGED_FACIAL_PORES');
  assert.ok(layerPore.concernAdvice[0].references.length > 0);
});

test('raw analysis, completed task and successful API envelope read the same payload', () => {
  const raw = { result: { skin_age: { value: 48 }, score_info: { total_score: 81 } } };
  const data = { product: 'skin_analysis_pro', status: 'succeeded', result: raw };
  const envelope = { error_code: 'OK', code: 0, data };
  for (const response of [raw, data, envelope]) {
    assert.equal(normalizeProResponse(response), raw);
    const report = getProfessionalReport('en', { response });
    assert.equal(report.overall.score, 81);
    assert.equal(report.profile.estimatedSkinAge.value, 48);
    assert.equal(
      report.mapAnalysis.analysisViews.some(view => view.available),
      false
    );
    assert.equal(
      report.mapAnalysis.analysisViews.some(view => view.concernAdvice.length),
      false
    );
    assert.equal(report.mapAnalysis.careReportStatus, null);
    assert.equal(report.domains.find(item => item.key === 'pores').count, null);
    assert.equal(report.topConcerns.length, 0);
  }
  const timed = getProfessionalReport('en', {
    response: { ...envelope, data: { ...data, created_at: 1705320000 } },
  });
  assert.match(timed.report.generatedAt, /2024/);
  assert.equal(timed.snapshot.copy.reportMeta, `Sampling time: ${timed.report.generatedAt}`);
});

test('an absent reading stays unavailable while measured zero is preserved', () => {
  const response = { result: { score_info: { water_score: 0 }, water: { water_area: 0 } } };
  const report = getProfessionalReport('en', { response });
  assert.equal(report.overall.score, null);
  assert.equal(report.overall.summary, 'No score');
  assert.deepEqual(
    report.topConcerns.map(item => item.score),
    [0]
  );
  const { metrics } = report.mapAnalysis.analysisViews.find(view => view.id === 'layerHydration');
  assert.equal(metrics[0][1], '0%');
  assert.equal(metrics[1][1], '—');
});

test('invalid input, wrong editions and failed tasks cannot fall back to the demo', () => {
  const data = { product: 'skin_analysis_pro', status: 'succeeded', result: demo };
  for (const response of [
    undefined,
    null,
    [],
    {},
    { result: { score_info: {} } },
    { ...demo, error_code: 1 },
    { ...data, status: 'failed' },
    { ...data, status: 'queued' },
    { ...data, product: 'skin_analysis_basic' },
    { code: 0, error_code: 'ERROR_PARAM', data },
    { code: 500, error_code: 'OK', data },
  ]) {
    assert.throws(() => getProfessionalReport('en', { response }), /Skin Analysis Pro/);
  }
});

test('maps use inline raster content only, never navigable or active sources', () => {
  const { red_area: jpeg, water_area: png } = demo.result.face_maps;
  assert.equal(toImageSource(jpeg), 'data:image/jpeg;base64,' + jpeg);
  assert.equal(toImageSource('data:image/png;base64,' + png), 'data:image/png;base64,' + png);
  for (const value of [
    'https://example.com/face.png',
    '/image',
    '//example.com',
    'data:image/svg+xml;base64,PHN2Zz4=',
  ]) {
    assert.equal(toImageSource(value), '');
    assert.equal(toImageSource({ src: value }), '');
  }
});

test('advice remains usable without a product catalog, and catalog links require HTTPS', () => {
  const adviceOnly = buildCarePlanViewModel(care, null);
  assert.equal(adviceOnly.priorityConcerns.length, care.concerns.length);
  assert.equal(adviceOnly.priorityConcerns[0].severity, care.concerns[0].assessment.severity);
  assert.deepEqual(adviceOnly.morning, []);
  assert.ok(adviceOnly.dailyCare.length > 0);
  const demoPlan = buildCarePlanViewModel(care, recommendations);
  assert.equal(demoPlan.priorityConcerns.length, recommendations.priority_concerns.length);
  assert.ok(demoPlan.priorityConcerns.some(item => item.linkedSteps.length));
  assert.equal(isProductUrl('https://example.com/shop/sku'), true);
  for (const url of [
    null,
    'http://example.com',
    'javascript:void(0)',
    'https://user@example.com',
  ]) {
    assert.equal(isProductUrl(url), false);
  }
});
