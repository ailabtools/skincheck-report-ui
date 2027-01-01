const assert = require('node:assert/strict');
const test = require('node:test');

const basicFixture = require('./fixtures/basic-api-response.json');
const proFixture = require('../src/config/skin-analyze-sample/pro-api-response.json');
const {
  BASIC_FIELD_COVERAGE,
  PRO_FIELD_COVERAGE,
  validateFieldCoverage,
} = require('../src/adapters/skin-analysis-parser/coverage.cjs');
const { SCORE_RANGES } = require('../src/adapters/skin-analysis-parser/rules.cjs');
const { parseBasicSkinAnalysisResponse, parseProSkinAnalysisResponse } = require('../src/adapters/skin-analysis-parser/index.cjs');

const clone = value => structuredClone(value);

test('parses the Pro fixture into the stable schema without using page data', () => {
  const parsed = parseProSkinAnalysisResponse(proFixture, { locale: 'en' });

  assert.equal(parsed.schemaVersion, '1.2');
  assert.equal(parsed.edition, 'pro');
  assert.equal(parsed.locale, 'en');
  assert.equal(parsed.status.success, true);
  assert.equal(parsed.summary.totalScore.score.value, 73);
  assert.equal(parsed.summary.totalScore.score.source, 'api');
  assert.equal(parsed.summary.skinType.valueCode, 'combination');
  assert.equal(parsed.summary.skinType.valueLabel, 'Combination skin');
  assert.equal(parsed.metrics.moisture.score.value, 57);
  assert.equal(parsed.metrics.roughness.score.value, 83);
  assert.equal(parsed.scoreModel.source, 'result.score_info');
  assert.equal(parsed.scoreModel.total.value, 73);
  assert.equal(parsed.scoreModel.dimensions.length, 11);
  assert.equal(
    parsed.scoreModel.dimensions.find(dimension => dimension.id === 'pores').score.value,
    68
  );
  assert.deepEqual(
    parsed.scoreModel.dimensions.map(dimension => dimension.id),
    [
      'dark_circle',
      'skin_type',
      'wrinkle',
      'oily_intensity',
      'pores',
      'blackhead',
      'acne',
      'sensitivity',
      'melanin',
      'water',
      'rough',
    ]
  );
  assert.equal(
    parsed.scoreModel.dimensions.find(dimension => dimension.id === 'skin_type').includedInTotal,
    null
  );
  assert.deepEqual(Object.keys(parsed.analysisModules), [
    'skinQuality',
    'skinTone',
    'roughness',
    'pigmentation',
    'acne',
    'sensitivity',
    'aging',
    'eye',
  ]);
  assert.equal(parsed.analysisModules.skinQuality.available, true);
  assert.equal(parsed.analysisModules.skinQuality.scoreRefs.length, 3);
  assert.equal(parsed.analysisModules.roughness.metrics.pores.overall.score.value, 68);
  assert.equal(parsed.analysisModules.acne.raw.acne_pustule.count, 0);
  assert.equal(parsed.analysisModules.aging.raw.wrinkle_count.right_undereye_count, 18);
  assert.equal(parsed.analysisModules.eye.metrics.eyeBags.value, 0);
  assert.equal(parsed.visuals.available, false);
  assert.equal('raw' in parsed, false);
  assert.deepEqual(parsed.issues, []);
});

test('parses the Basic fixture without fabricating numeric scores', () => {
  const parsed = parseBasicSkinAnalysisResponse(basicFixture, { locale: 'en' });

  assert.equal(parsed.schemaVersion, '1.2');
  assert.equal(parsed.edition, 'basic');
  assert.equal(parsed.summary.totalScore.score.value, null);
  assert.equal(parsed.summary.totalScore.score.source, 'unavailable');
  assert.equal(parsed.scoreModel.source, null);
  assert.equal(parsed.scoreModel.dimensions.length, 11);
  assert.equal(
    parsed.scoreModel.dimensions.find(dimension => dimension.id === 'pores').score.value,
    null
  );
  assert.equal(
    parsed.scoreModel.dimensions.find(dimension => dimension.id === 'pores').score.source,
    'unavailable'
  );
  assert.deepEqual(Object.keys(parsed.analysisModules), [
    'skinQuality',
    'skinTone',
    'roughness',
    'pigmentation',
    'acne',
    'sensitivity',
    'aging',
    'eye',
  ]);
  assert.equal(parsed.analysisModules.skinQuality.available, true);
  assert.equal(
    parsed.analysisModules.skinQuality.scoreRefs.every(ref => ref.score.value === null),
    true
  );
  assert.equal(parsed.analysisModules.skinTone.available, false);
  assert.equal(parsed.summary.skinType.valueCode, 'combination');
  assert.equal(parsed.metrics.pores.overall.available, false);
  assert.equal(parsed.metrics.pores.leftCheek.severity.code, 'mild');
  assert.equal(parsed.metrics.pores.leftCheek.valueLabel, 'Mild');
  assert.equal(parsed.metrics.moles.valueLabel, 'Moles detected');
  assert.equal(parsed.issues.filter(issue => issue.code === 'MISSING_FIELD_DEFINITION').length, 3);
  assert.equal(
    parsed.issues.some(issue => issue.code === 'MISSING_TRANSLATION'),
    false
  );
});

test('keeps full-face pores separate from regional readings and preserves raw Basic spots', () => {
  const input = clone(basicFixture);
  input.result.pores = { value: 0, confidence: 0.92 };

  const parsed = parseBasicSkinAnalysisResponse(input, { locale: 'en' });
  const { roughness, pigmentation } = parsed.analysisModules;
  const { overall, leftCheek } = parsed.metrics.pores;

  assert.equal(overall.available, true);
  assert.equal(overall.value, 0);
  assert.equal(overall.valueLabel, 'None');
  assert.equal(overall.source.valuePath, 'result.pores.value');
  assert.equal(overall.score.value, null);
  assert.equal(leftCheek.valueLabel, 'Mild');
  assert.deepEqual(roughness.raw.pores, input.result.pores);
  assert.deepEqual(pigmentation.raw.skin_spot, input.result.skin_spot);
  assert.ok(roughness.sourcePaths.includes('result.pores'));
  assert.ok(pigmentation.sourcePaths.includes('result.skin_spot'));
  assert.deepEqual(
    parsed.issues
      .filter(issue => issue.code === 'MISSING_FIELD_DEFINITION' && issue.severity === 'warning')
      .map(issue => issue.path)
      .sort(),
    ['result.left_eyelids', 'result.right_eyelids', 'result.skin_spot']
  );
});

test('excludes Basic-only fields and source paths even if present in a Pro response', () => {
  const input = clone(proFixture);
  input.result.pores = { value: 2, confidence: 0.8 };
  input.result.skin_spot = clone(basicFixture.result.skin_spot);

  const { roughness, pigmentation } = parseProSkinAnalysisResponse(input).analysisModules;
  assert.ok(!Object.hasOwn(roughness.raw, 'pores'));
  assert.ok(!Object.hasOwn(pigmentation.raw, 'skin_spot'));
  assert.ok(!roughness.sourcePaths.includes('result.pores'));
  assert.ok(!pigmentation.sourcePaths.includes('result.skin_spot'));
  assert.equal(roughness.metrics.pores.overall.score.value, 68);
});

test('does not mutate the API response and keeps raw/visual data opt-in', () => {
  const input = clone(proFixture);
  const before = clone(input);
  const parsed = parseProSkinAnalysisResponse(input, {
    locale: 'en',
    includeVisuals: true,
    includeRaw: true,
  });

  assert.deepEqual(input, before);
  assert.equal(parsed.visuals.available, true);
  assert.equal('raw' in parsed, true);
  assert.notEqual(parsed.raw, input);
  assert.notEqual(parsed.visuals.faceMaps, input.result.face_maps);
});

test('keeps a Pro score unavailable when the API omits it and the source defines no formula', () => {
  const input = clone(proFixture);
  delete input.result.score_info.total_score;

  const parsed = parseProSkinAnalysisResponse(input, { locale: 'en' });

  assert.equal(parsed.summary.totalScore.score.value, null);
  assert.equal(parsed.summary.totalScore.score.source, 'unavailable');
});

test('uses inclusive score boundaries from the documented total-score ranges', () => {
  const cases = [
    [70, 'poor'],
    [75, 'poor'],
    [76, 'fair'],
    [87, 'fair'],
    [88, 'good'],
    [94, 'good'],
    [95, 'excellent'],
    [100, 'excellent'],
  ];

  cases.forEach(([score, expected]) => {
    const input = clone(proFixture);
    input.result.score_info.total_score = score;
    const parsed = parseProSkinAnalysisResponse(input, { locale: 'en' });
    assert.equal(parsed.summary.totalScore.severity.code, expected);
  });

  assert.equal(SCORE_RANGES.total[0].min, 95);
  assert.equal(SCORE_RANGES.total.at(-1).min, 70);
});

test('falls back to English and reports unsupported parser locales', () => {
  const parsed = parseProSkinAnalysisResponse(proFixture, { locale: 'fr' });

  assert.equal(parsed.locale, 'en');
  assert.equal(parsed.summary.totalScore.label, 'Overall score');
  assert.match(parsed.issues.find(issue => issue.code === 'UNSUPPORTED_LOCALE').message, /using en\./);
  assert.equal(
    parsed.issues.some(issue => issue.code === 'UNSUPPORTED_LOCALE'),
    true
  );
});

test('keeps fixture fields covered by an explicit parser decision', () => {
  const proCoverage = validateFieldCoverage(Object.keys(proFixture.result), PRO_FIELD_COVERAGE);
  const basicCoverage = validateFieldCoverage(
    Object.keys(basicFixture.result),
    BASIC_FIELD_COVERAGE
  );

  assert.deepEqual(proCoverage.missing, []);
  assert.deepEqual(proCoverage.unexpected, []);
  assert.deepEqual(basicCoverage.missing, []);
  assert.deepEqual(basicCoverage.unexpected, []);
});
