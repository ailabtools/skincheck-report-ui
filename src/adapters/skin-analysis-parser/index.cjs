const messages = require('../../config/dermaPro.json');
const {
  DARK_CIRCLE_CODES,
  PRESENCE_CODES,
  SCORE_DIMENSION_DEFINITIONS,
  SCORE_RANGES,
  SCORE_RULES,
  SEVERITY_CODES,
  SKIN_HUE_CODES,
  SKIN_TONE_CODES,
  SKIN_TYPE_CODES,
} = require('./rules.cjs');

const DEFAULT_LOCALE = 'en';
const SCORE_MIN = 0;
const SCORE_MAX = 100;

const METRIC_LABEL_KEYS = {
  totalScore: 'skinAnalysis.metric.totalScore.label',
  skinAge: 'skinAnalysis.metric.skinAge.label',
  skinType: 'skinAnalysis.metric.skinType.label',
  skinTone: 'skinAnalysis.metric.skinTone.label',
  skinHue: 'skinAnalysis.metric.skinHue.label',
  imageQuality: 'skinAnalysis.metric.imageQuality.label',
  pores: 'skinAnalysis.metric.pores.label',
  poresForehead: 'skinAnalysis.metric.poresForehead.label',
  poresLeftCheek: 'skinAnalysis.metric.poresLeftCheek.label',
  poresRightCheek: 'skinAnalysis.metric.poresRightCheek.label',
  poresJaw: 'skinAnalysis.metric.poresJaw.label',
  blackheads: 'skinAnalysis.metric.blackheads.label',
  acne: 'skinAnalysis.metric.acne.label',
  wrinkles: 'skinAnalysis.metric.wrinkles.label',
  eyeBags: 'skinAnalysis.metric.eyeBags.label',
  darkCircles: 'skinAnalysis.metric.darkCircles.label',
  oiliness: 'skinAnalysis.metric.oiliness.label',
  moisture: 'skinAnalysis.metric.moisture.label',
  sensitivity: 'skinAnalysis.metric.sensitivity.label',
  pigmentation: 'skinAnalysis.metric.pigmentation.label',
  roughness: 'skinAnalysis.metric.roughness.label',
  spots: 'skinAnalysis.metric.spots.label',
  moles: 'skinAnalysis.metric.moles.label',
};

const hasValue = value => value !== undefined && value !== null;

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const getPath = (object, path) => {
  if (!path) return object;

  return path.split('.').reduce((value, key) => {
    if (!hasValue(value)) return undefined;
    return value[key];
  }, object);
};

const cloneValue = value => {
  if (!hasValue(value) || typeof value !== 'object') return value;

  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value);
    } catch {
      // Fall through for values that are not supported by structuredClone.
    }
  }

  return JSON.parse(JSON.stringify(value));
};

const numberOrNull = value => {
  if (value === '' || value === undefined || value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const integerOrNull = value => {
  const number = numberOrNull(value);
  return number === null ? null : Math.round(number);
};

const pathGet = (object, path) =>
  path
    .split('.')
    .reduce((value, key) => (value && value[key] !== undefined ? value[key] : undefined), object);

const interpolate = (value, variables = {}) =>
  String(value).replace(/{{\s*([^}]+?)\s*}}/g, (_, key) =>
    variables[key] === undefined ? `{{${key}}}` : String(variables[key])
  );

const createTranslator = issues => {
  const locale = DEFAULT_LOCALE;
  const translate = (key, variables) => {
    const value = pathGet(messages, key);

    if (value === undefined) {
      issues.push({
        code: 'MISSING_TRANSLATION',
        severity: 'warning',
        path: key,
        messageKey: 'skinAnalysis.issue.missingTranslation',
        message: key,
        details: { key, locale },
      });
      return key;
    }

    return interpolate(value, variables);
  };

  return { locale, translate };
};

const createIssue = (context, code, severity, path, messageKey, variables, details) => ({
  code,
  severity,
  path: path || null,
  messageKey,
  message: context.translate(messageKey, variables),
  ...(details ? { details } : {}),
});

const addIssue = (context, code, severity, path, messageKey, variables, details) => {
  const issue = createIssue(context, code, severity, path, messageKey, variables, details);
  context.issues.push(issue);
  return issue;
};

const resolveCode = (context, value, mapping, path, options = {}) => {
  if (!hasValue(value)) return null;

  const code = mapping[String(value)];
  if (code !== undefined) return code;

  addIssue(
    context,
    options.issueCode || 'UNKNOWN_ENUM_VALUE',
    'warning',
    path,
    options.messageKey || 'skinAnalysis.issue.unknownEnum',
    { value, path },
    { value }
  );
  return null;
};

const severityFromScore = (score, rangeType = 'general') => {
  const numeric = numberOrNull(score);
  if (numeric === null) return null;
  return (
    (SCORE_RANGES[rangeType] || SCORE_RANGES.general).find(
      range => numeric >= range.min && numeric <= range.max
    )?.code || 'unknown'
  );
};

const buildSeverity = (context, code) => ({
  code: code || null,
  labelKey: code ? `skinAnalysis.severity.${code}` : null,
  label: code ? context.translate(`skinAnalysis.severity.${code}`) : null,
});

const buildScore = (context, score, source = 'unavailable') => ({
  value: numberOrNull(score),
  min: source === 'unavailable' ? null : SCORE_MIN,
  max: source === 'unavailable' ? null : SCORE_MAX,
  source,
});

const buildConfidence = rawValue => {
  const value = numberOrNull(isObject(rawValue) ? rawValue.confidence : null);
  return {
    value,
    percent: value === null ? null : Math.round(value * 10000) / 100,
  };
};

const countFrom = rawValue => {
  if (!hasValue(rawValue)) return null;
  if (typeof rawValue === 'number') return integerOrNull(rawValue);
  if (isObject(rawValue)) return integerOrNull(rawValue.count);
  return null;
};

const areaFrom = rawValue => {
  if (!isObject(rawValue)) return null;
  return numberOrNull(
    rawValue.area ?? rawValue.brown_area ?? rawValue.water_area ?? rawValue.rough_area
  );
};

const intensityFrom = rawValue => {
  if (!isObject(rawValue)) return null;
  return numberOrNull(
    rawValue.intensity ?? rawValue.sensitivity_intensity ?? rawValue.melanin_concentration
  );
};

const buildMetric = (context, options = {}) => {
  const {
    key,
    labelKey = METRIC_LABEL_KEYS[key],
    rawValue = null,
    value = null,
    valueCode = null,
    valueLabelKey = valueCode ? `skinAnalysis.value.${key}.${valueCode}` : null,
    score = buildScore(context, null),
    severityCode = null,
    count = countFrom(rawValue),
    area = areaFrom(rawValue),
    intensity = intensityFrom(rawValue),
    details = isObject(rawValue) ? cloneValue(rawValue) : null,
    valuePath = null,
    scorePath = null,
    available = hasValue(rawValue) || hasValue(value) || score.value !== null,
  } = options;

  const finalValueLabelKey = valueCode ? valueLabelKey : null;

  return {
    key,
    available,
    labelKey,
    label: context.translate(labelKey),
    descriptionKey: null,
    description: null,
    rawValue: cloneValue(rawValue),
    value: cloneValue(value),
    valueCode,
    valueLabelKey: finalValueLabelKey,
    valueLabel: finalValueLabelKey ? context.translate(finalValueLabelKey) : null,
    severity: buildSeverity(context, severityCode),
    score,
    confidence: buildConfidence(rawValue),
    count,
    area,
    intensity,
    details: cloneValue(details),
    source: {
      valuePath: valuePath || null,
      scorePath: scorePath || null,
    },
  };
};

const emptyMetric = (context, key) => buildMetric(context, { key, rawValue: null, value: null });

const getValue = rawValue => (isObject(rawValue) ? rawValue.value : rawValue);

const scoreFor = (context, result, ruleKey, options = {}) => {
  const rule = SCORE_RULES[ruleKey] || {};
  const apiValue = numberOrNull(getPath({ result }, rule.scorePath));

  if (apiValue !== null) {
    if (apiValue < SCORE_MIN || apiValue > SCORE_MAX) {
      addIssue(
        context,
        'INVALID_SCORE_RANGE',
        'warning',
        rule.scorePath,
        'skinAnalysis.issue.invalidScoreRange',
        { value: apiValue },
        { value: apiValue }
      );
    }

    return buildScore(context, apiValue, 'api');
  }

  if (options.required) {
    addIssue(
      context,
      'MISSING_SCORE',
      'warning',
      rule.scorePath,
      'skinAnalysis.issue.missingScore',
      undefined
    );
  }

  return buildScore(context, null);
};

const createContext = (response, options = {}) => {
  const issues = [];
  const requestedLocale = options.locale || DEFAULT_LOCALE;
  const translator = createTranslator(issues);

  if (!/^en(?:[-_]|$)/i.test(requestedLocale)) {
    addIssue(
      { ...translator, issues },
      'UNSUPPORTED_LOCALE',
      'warning',
      'locale',
      'skinAnalysis.issue.unsupportedLocale',
      { locale: requestedLocale, fallback: translator.locale },
      { locale: requestedLocale, fallback: translator.locale }
    );
  }

  return {
    response,
    issues,
    includeVisuals: options.includeVisuals === true,
    includeRaw: options.includeRaw === true,
    ...translator,
  };
};

const buildStatus = (context, response) => {
  const errorCode = numberOrNull(response?.error_code);
  const errorDetail = response?.error_detail || {};
  const statusCode = numberOrNull(errorDetail.status_code);
  const apiHasError = errorCode !== null && errorCode !== 0;

  if (apiHasError) {
    addIssue(
      context,
      'API_ERROR',
      'error',
      'error_code',
      'skinAnalysis.issue.apiError',
      { code: errorCode },
      { errorCode, errorDetail: cloneValue(errorDetail) }
    );
  }

  const warningValues = Array.isArray(response?.warning) ? response.warning : [];
  warningValues.forEach((warning, index) => {
    addIssue(
      context,
      'API_WARNING',
      'warning',
      `warning.${index}`,
      'skinAnalysis.issue.apiWarning',
      { warning: typeof warning === 'string' ? warning : JSON.stringify(warning) },
      { warning: cloneValue(warning) }
    );
  });

  return {
    success: !apiHasError,
    errorCode,
    statusCode,
    message: errorDetail.message || errorDetail.code_message || null,
    requestId: response?.request_id || null,
    logId: response?.log_id || null,
  };
};

const buildRectangle = value => {
  if (!isObject(value)) return null;
  return {
    top: numberOrNull(value.top),
    left: numberOrNull(value.left),
    width: numberOrNull(value.width),
    height: numberOrNull(value.height),
  };
};

const buildRawMetric = (context, key, labelKey, rawValue, valuePath = null) =>
  buildMetric(context, {
    key,
    labelKey,
    rawValue,
    value: cloneValue(rawValue),
    valuePath,
  });

const buildScoreDimensions = (summary, metrics, edition) => {
  const getMetric = metricKey => {
    const candidate = summary[metricKey] || metrics[metricKey] || null;
    return candidate?.overall?.score ? candidate.overall : candidate;
  };

  return SCORE_DIMENSION_DEFINITIONS.map(definition => {
    const metric = getMetric(definition.metricKey);
    const score = metric?.score || buildScore({}, null);

    return {
      id: definition.id,
      metricKey: definition.metricKey,
      labelKey: metric?.labelKey || null,
      label: metric?.label || null,
      available: Boolean(metric?.available),
      includedInTotal: definition.includedInTotal ?? null,
      score,
      severity: metric?.severity || buildSeverity({}, null),
      value: metric?.value ?? null,
      rawValue: metric?.rawValue ?? null,
      count: metric?.count ?? null,
      area: metric?.area ?? null,
      intensity: metric?.intensity ?? null,
      details: metric?.details ?? null,
      source: {
        edition,
        valuePath: metric?.source?.valuePath || null,
        scorePath: definition.scorePath,
      },
    };
  });
};

const buildScoreModel = (summary, metrics, edition) => ({
  source: edition === 'pro' ? 'result.score_info' : null,
  total: summary.totalScore.score,
  dimensions: buildScoreDimensions(summary, metrics, edition),
});

const ANALYSIS_MODULE_CONFIG = {
  skinQuality: {
    scoreDimensionIds: ['skin_type', 'oily_intensity', 'water'],
    summaryMetricKeys: ['skinType'],
    metricKeys: ['oiliness', 'moisture'],
    rawFields: ['skin_type', 'oily_intensity', 'water'],
  },
  skinTone: {
    scoreDimensionIds: [],
    summaryMetricKeys: ['skinTone', 'skinHue'],
    metricKeys: [],
    rawFields: ['skin_tone', 'skintone_ita', 'skin_hue_ha'],
  },
  roughness: {
    scoreDimensionIds: ['rough', 'pores', 'blackhead'],
    summaryMetricKeys: [],
    metricKeys: ['pores', 'blackheads', 'roughness'],
    basicRawFields: ['pores'],
    rawFields: [
      'rough',
      'enlarged_pore_count',
      'pores_forehead',
      'pores_left_cheek',
      'pores_right_cheek',
      'pores_jaw',
      'blackhead',
      'blackhead_count',
    ],
  },
  pigmentation: {
    scoreDimensionIds: ['melanin'],
    summaryMetricKeys: [],
    metricKeys: ['pigmentation', 'spots', 'moles'],
    basicRawFields: ['skin_spot'],
    rawFields: ['melanin', 'melanin_mark', 'brown_spot', 'freckle', 'mole', 'melasma'],
  },
  acne: {
    scoreDimensionIds: ['acne'],
    summaryMetricKeys: [],
    metricKeys: ['acne'],
    rawFields: ['acne', 'acne_pustule', 'acne_nodule', 'closed_comedones', 'acne_mark'],
  },
  sensitivity: {
    scoreDimensionIds: ['sensitivity'],
    summaryMetricKeys: [],
    metricKeys: ['sensitivity'],
    rawFields: ['sensitivity', 'sensitivity_mark'],
  },
  aging: {
    scoreDimensionIds: ['wrinkle'],
    summaryMetricKeys: ['skinAge'],
    metricKeys: ['wrinkles'],
    rawFields: [
      'skin_age',
      'forehead_wrinkle',
      'crows_feet',
      'eye_finelines',
      'glabella_wrinkle',
      'nasolabial_fold',
      'nasolabial_fold_severity',
      'left_mouth_wrinkle_severity',
      'right_mouth_wrinkle_severity',
      'forehead_wrinkle_severity',
      'left_crows_feet_severity',
      'right_crows_feet_severity',
      'left_eye_finelines_severity',
      'right_eye_finelines_severity',
      'glabella_wrinkle_severity',
      'left_nasolabial_fold_severity',
      'right_nasolabial_fold_severity',
      'left_cheek_wrinkle_severity',
      'right_cheek_wrinkle_severity',
      'fine_line',
      'wrinkle_count',
      'forehead_wrinkle_info',
      'left_eye_wrinkle_info',
      'right_eye_wrinkle_info',
      'left_crowsfeet_wrinkle_info',
      'right_crowsfeet_wrinkle_info',
      'glabella_wrinkle_info',
      'left_mouth_wrinkle_info',
      'right_mouth_wrinkle_info',
      'left_nasolabial_wrinkle_info',
      'right_nasolabial_wrinkle_info',
      'left_cheek_wrinkle_info',
      'right_cheek_wrinkle_info',
      'wrinkle_mark',
      'cheekbone_mark',
    ],
  },
  eye: {
    scoreDimensionIds: ['dark_circle'],
    scoreInfoFields: ['dark_circle_type_score'],
    summaryMetricKeys: [],
    metricKeys: ['darkCircles', 'eyeBags'],
    rawFields: [
      'eye_pouch',
      'eye_pouch_severity',
      'left_eye_pouch_rectangle',
      'right_eye_pouch_rectangle',
      'dark_circle',
      'dark_circle_severity',
      'left_dark_circle_rete',
      'right_dark_circle_rete',
      'left_dark_circle_pigment',
      'right_dark_circle_pigment',
      'left_dark_circle_structural',
      'right_dark_circle_structural',
      'dark_circle_mark',
      'left_eye_pouch_rect',
      'right_eye_pouch_rect',
      'wrinkle_mark',
    ],
  },
};

const pickRawFields = (result, fields) =>
  Object.fromEntries(
    fields
      .filter(field => hasValue(result?.[field]))
      .map(field => [field, cloneValue(result[field])])
  );

const hasAvailableMetric = value => {
  if (!value || typeof value !== 'object') return false;
  if (value.available === true) return true;
  return Object.values(value).some(item => hasAvailableMetric(item));
};

const buildAnalysisModules = ({ edition, result, summary, metrics, scoreModel }) =>
  Object.entries(ANALYSIS_MODULE_CONFIG).reduce((modules, [id, config]) => {
    const moduleMetrics = {};
    config.summaryMetricKeys.forEach(key => {
      if (summary[key]) moduleMetrics[key] = summary[key];
    });
    config.metricKeys.forEach(key => {
      if (metrics[key]) moduleMetrics[key] = metrics[key];
    });

    const rawFields =
      edition === 'basic' && config.basicRawFields
        ? [...config.rawFields, ...config.basicRawFields]
        : config.rawFields;
    const raw = {
      ...pickRawFields(result, rawFields),
      ...pickRawFields(result.score_info || {}, config.scoreInfoFields || []),
    };
    const scoreRefs = scoreModel.dimensions
      .filter(dimension => config.scoreDimensionIds.includes(dimension.id))
      .map(dimension => ({
        id: dimension.id,
        score: dimension.score,
        includedInTotal: dimension.includedInTotal,
        scorePath: dimension.source.scorePath,
      }));

    modules[id] = {
      id,
      edition,
      available: hasAvailableMetric(moduleMetrics) || Object.keys(raw).length > 0,
      scoreDimensionIds: config.scoreDimensionIds,
      scoreRefs,
      metrics: moduleMetrics,
      raw,
      sourcePaths: [
        ...rawFields.map(field => `result.${field}`),
        ...(config.scoreInfoFields || []).map(field => `result.score_info.${field}`),
        ...scoreRefs.map(score => score.scorePath),
      ],
    };
    return modules;
  }, {});

const buildProMetric = (context, result, options) => {
  const rawValue = getPath(result, options.valuePath);
  const value = options.valueAccessor
    ? options.valueAccessor(rawValue, result)
    : getValue(rawValue);
  const valueCode = options.valueMap
    ? resolveCode(context, value, options.valueMap, options.valuePath, options.valueMapOptions)
    : null;
  const score = options.ruleKey
    ? scoreFor(context, result, options.ruleKey, options.scoreOptions)
    : buildScore(context, null);
  const severityCode = options.severityFromScore
    ? severityFromScore(score.value, options.severityFromScore)
    : options.severityAccessor
      ? options.severityAccessor(rawValue, result)
      : null;

  return buildMetric(context, {
    key: options.key,
    labelKey: options.labelKey,
    rawValue,
    value,
    valueCode,
    score,
    severityCode,
    count: options.countAccessor ? options.countAccessor(rawValue, result) : countFrom(rawValue),
    area: options.areaAccessor ? options.areaAccessor(rawValue, result) : areaFrom(rawValue),
    intensity: options.intensityAccessor
      ? options.intensityAccessor(rawValue, result)
      : intensityFrom(rawValue),
    details: options.detailsAccessor ? options.detailsAccessor(rawValue, result) : undefined,
    valuePath: options.valuePath,
    scorePath: SCORE_RULES[options.ruleKey]?.scorePath,
  });
};

const buildVisuals = (context, response, result) => {
  if (!context.includeVisuals) {
    return {
      available: false,
      faceMaps: null,
      marks: null,
      sideProfiles: { left: null, right: null },
    };
  }

  const visualEntries = Object.entries(result || {}).filter(([key]) =>
    /map|mark|rect|polygon|rectangle|outline|_info$/i.test(key)
  );
  const faceMaps = isObject(result?.face_maps) ? cloneValue(result.face_maps) : null;
  const marks = visualEntries.length
    ? Object.fromEntries(visualEntries.map(([key, value]) => [key, cloneValue(value)]))
    : null;
  const left = response?.left_side_result ? cloneValue(response.left_side_result) : null;
  const right = response?.right_side_result ? cloneValue(response.right_side_result) : null;

  return {
    available: Boolean(faceMaps || marks || left || right),
    faceMaps,
    marks,
    sideProfiles: { left, right },
  };
};

const buildProResult = (context, response) => {
  const result = isObject(response?.result) ? response.result : {};
  if (!isObject(response?.result)) {
    addIssue(
      context,
      'INVALID_RESPONSE_SHAPE',
      'error',
      'result',
      'skinAnalysis.issue.invalidResponseShape',
      undefined
    );
  }

  const status = buildStatus(context, response);
  const summary = {
    totalScore: buildProMetric(context, result, {
      key: 'totalScore',
      labelKey: METRIC_LABEL_KEYS.totalScore,
      valuePath: 'score_info.total_score',
      valueAccessor: value => value,
      ruleKey: 'totalScore',
      severityFromScore: 'total',
    }),
    skinAge: buildProMetric(context, result, {
      key: 'skinAge',
      labelKey: METRIC_LABEL_KEYS.skinAge,
      valuePath: 'skin_age',
      valueAccessor: getValue,
    }),
    skinType: buildProMetric(context, result, {
      key: 'skinType',
      labelKey: METRIC_LABEL_KEYS.skinType,
      valuePath: 'skin_type',
      valueAccessor: raw => raw?.skin_type,
      valueMap: SKIN_TYPE_CODES,
      ruleKey: 'skinType',
      valueMapOptions: { issueCode: 'UNKNOWN_SKIN_TYPE' },
    }),
    skinTone: buildProMetric(context, result, {
      key: 'skinTone',
      labelKey: METRIC_LABEL_KEYS.skinTone,
      valuePath: 'skintone_ita',
      valueAccessor: raw => raw?.skintone,
      valueMap: SKIN_TONE_CODES,
    }),
    skinHue: buildProMetric(context, result, {
      key: 'skinHue',
      labelKey: METRIC_LABEL_KEYS.skinHue,
      valuePath: 'skin_hue_ha',
      valueAccessor: raw => raw?.skin_hue,
      valueMap: SKIN_HUE_CODES,
    }),
  };

  const metric = (key, valuePath, ruleKey, options = {}) =>
    buildProMetric(context, result, {
      key,
      labelKey: METRIC_LABEL_KEYS[key],
      valuePath,
      ruleKey,
      ...options,
    });

  const metrics = {
    pores: {
      overall: metric('pores', 'enlarged_pore_count', 'pores', {
        valueAccessor: raw => raw,
        severityFromScore: 'general',
      }),
      forehead: metric('poresForehead', 'pores_forehead', 'poresForehead', {
        severityFromScore: 'general',
      }),
      leftCheek: metric('poresLeftCheek', 'pores_left_cheek', 'poresLeftCheek', {
        severityFromScore: 'general',
      }),
      rightCheek: metric('poresRightCheek', 'pores_right_cheek', 'poresRightCheek', {
        severityFromScore: 'general',
      }),
      jaw: metric('poresJaw', 'pores_jaw', 'poresJaw', { severityFromScore: 'general' }),
    },
    blackheads: metric('blackheads', 'blackhead', 'blackheads', {
      valueAccessor: raw => raw?.value,
      countAccessor: (_, source) => source.blackhead_count,
      severityFromScore: 'general',
    }),
    acne: metric('acne', 'acne', 'acne', {
      valueAccessor: raw => raw?.count,
      countAccessor: raw => raw?.count,
      severityFromScore: 'general',
    }),
    wrinkles: metric('wrinkles', 'wrinkle_count', 'wrinkles', {
      valueAccessor: raw => raw,
      countAccessor: raw =>
        isObject(raw)
          ? Object.values(raw).reduce((total, value) => total + Number(value || 0), 0)
          : null,
      severityFromScore: 'general',
    }),
    eyeBags: metric('eyeBags', 'eye_pouch', null, {
      valueAccessor: raw => raw?.value,
      valueMap: PRESENCE_CODES,
    }),
    darkCircles: metric('darkCircles', 'dark_circle', 'darkCircles', {
      valueAccessor: raw => raw?.value,
      valueMap: DARK_CIRCLE_CODES,
      severityFromScore: 'general',
    }),
    oiliness: metric('oiliness', 'oily_intensity', 'oiliness', { valueAccessor: raw => raw }),
    moisture: metric('moisture', 'water', 'moisture', {
      valueAccessor: raw => raw?.water_severity,
      areaAccessor: raw => raw?.water_area,
      intensityAccessor: raw => raw?.water_severity,
      severityFromScore: 'general',
    }),
    sensitivity: metric('sensitivity', 'sensitivity', 'sensitivity', {
      valueAccessor: raw => raw?.sensitivity_intensity,
      areaAccessor: raw => raw?.sensitivity_area,
      intensityAccessor: raw => raw?.sensitivity_intensity,
      severityFromScore: 'general',
    }),
    pigmentation: metric('pigmentation', 'melanin', 'pigmentation', {
      valueAccessor: raw => raw?.melanin_concentration,
      areaAccessor: raw => raw?.brown_area,
      intensityAccessor: raw => raw?.melanin_concentration,
      severityFromScore: 'general',
    }),
    roughness: metric('roughness', 'rough', 'roughness', {
      valueAccessor: raw => raw?.rough_severity,
      areaAccessor: raw => raw?.rough_area,
      intensityAccessor: raw => raw?.rough_severity,
      severityFromScore: 'general',
    }),
    spots: metric('spots', 'brown_spot', null, {
      valueAccessor: raw => raw?.count,
      countAccessor: raw => raw?.count,
    }),
    moles: metric('moles', 'mole', null, {
      valueAccessor: raw => raw?.count,
      countAccessor: raw => raw?.count,
    }),
  };

  const imageQuality = buildRawMetric(
    context,
    'imageQuality',
    METRIC_LABEL_KEYS.imageQuality,
    result.image_quality,
    'image_quality'
  );
  const scoreModel = buildScoreModel(summary, metrics, 'pro');

  return {
    schemaVersion: '1.2',
    edition: 'pro',
    locale: context.locale,
    status: { ...status, warnings: [] },
    face: {
      rectangle: buildRectangle(response?.face_rectangle),
      imageQuality,
    },
    summary,
    metrics,
    scoreModel,
    analysisModules: buildAnalysisModules({
      edition: 'pro',
      result,
      summary,
      metrics,
      scoreModel,
    }),
    visuals: buildVisuals(context, response, result),
    issues: context.issues,
    ...(context.includeRaw ? { raw: cloneValue(response) } : {}),
  };
};

const BASIC_FIELD_DEFINITIONS = {
  pores: { key: 'pores', map: SEVERITY_CODES },
  pores_left_cheek: { key: 'poresLeftCheek', map: SEVERITY_CODES },
  pores_forehead: { key: 'poresForehead', map: SEVERITY_CODES },
  pores_jaw: { key: 'poresJaw', map: SEVERITY_CODES },
  pores_right_cheek: { key: 'poresRightCheek', map: SEVERITY_CODES },
  nasolabial_fold: { key: 'wrinkles', map: SEVERITY_CODES },
  forehead_wrinkle: { key: 'wrinkles', map: SEVERITY_CODES },
  eye_finelines: { key: 'wrinkles', map: SEVERITY_CODES },
  crows_feet: { key: 'wrinkles', map: SEVERITY_CODES },
  glabella_wrinkle: { key: 'wrinkles', map: SEVERITY_CODES },
  blackhead: { key: 'blackheads', map: SEVERITY_CODES },
  acne: { key: 'acne', map: PRESENCE_CODES },
  eye_pouch: { key: 'eyeBags', map: PRESENCE_CODES },
  dark_circle: { key: 'darkCircles', map: DARK_CIRCLE_CODES },
  mole: { key: 'moles', map: PRESENCE_CODES },
};

const buildBasicFieldMetric = (context, result, field, definition) => {
  const rawValue = result[field];
  const value = getValue(rawValue);
  const valueCode = resolveCode(context, value, definition.map, `result.${field}.value`);
  const severityCode = definition.map === SEVERITY_CODES ? valueCode : null;

  return buildMetric(context, {
    key: definition.key,
    labelKey: METRIC_LABEL_KEYS[definition.key],
    rawValue,
    value,
    valueCode,
    valueLabelKey: valueCode
      ? definition.map === SEVERITY_CODES
        ? `skinAnalysis.severity.${valueCode}`
        : `skinAnalysis.value.${definition.key}.${valueCode}`
      : null,
    severityCode,
    valuePath: `result.${field}.value`,
  });
};

const buildBasicResult = (context, response) => {
  const result = isObject(response?.result) ? response.result : {};
  if (!isObject(response?.result)) {
    addIssue(
      context,
      'INVALID_RESPONSE_SHAPE',
      'error',
      'result',
      'skinAnalysis.issue.invalidResponseShape',
      undefined
    );
  }

  const status = buildStatus(context, response);
  const fieldMetrics = {};

  Object.entries(BASIC_FIELD_DEFINITIONS).forEach(([field, definition]) => {
    if (hasValue(result[field]))
      fieldMetrics[field] = buildBasicFieldMetric(context, result, field, definition);
  });

  ['skin_spot', 'left_eyelids', 'right_eyelids'].forEach(field => {
    if (hasValue(result[field])) {
      addIssue(
        context,
        'MISSING_FIELD_DEFINITION',
        'warning',
        `result.${field}`,
        'skinAnalysis.issue.missingFieldDefinition',
        { field },
        { field, rawValue: cloneValue(result[field]) }
      );
    }
  });

  const empty = key => emptyMetric(context, key);
  const wrinkles = Object.entries(BASIC_FIELD_DEFINITIONS)
    .filter(([, definition]) => definition.key === 'wrinkles')
    .reduce((details, [field]) => {
      if (hasValue(result[field])) details[field] = cloneValue(result[field]);
      return details;
    }, {});

  const metrics = {
    pores: {
      overall: fieldMetrics.pores || empty('pores'),
      forehead: fieldMetrics.pores_forehead || empty('poresForehead'),
      leftCheek: fieldMetrics.pores_left_cheek || empty('poresLeftCheek'),
      rightCheek: fieldMetrics.pores_right_cheek || empty('poresRightCheek'),
      jaw: fieldMetrics.pores_jaw || empty('poresJaw'),
    },
    blackheads: fieldMetrics.blackhead || empty('blackheads'),
    acne: fieldMetrics.acne || empty('acne'),
    wrinkles: Object.keys(wrinkles).length
      ? buildMetric(context, {
          key: 'wrinkles',
          labelKey: METRIC_LABEL_KEYS.wrinkles,
          rawValue: wrinkles,
          value: null,
          details: wrinkles,
          valuePath: 'result.*wrinkle.value',
        })
      : empty('wrinkles'),
    eyeBags: fieldMetrics.eye_pouch || empty('eyeBags'),
    darkCircles: fieldMetrics.dark_circle || empty('darkCircles'),
    oiliness: empty('oiliness'),
    moisture: empty('moisture'),
    sensitivity: empty('sensitivity'),
    pigmentation: empty('pigmentation'),
    roughness: empty('roughness'),
    spots: hasValue(result.skin_spot)
      ? buildMetric(context, {
          key: 'spots',
          labelKey: METRIC_LABEL_KEYS.spots,
          rawValue: result.skin_spot,
          value: getValue(result.skin_spot),
          valuePath: 'result.skin_spot.value',
        })
      : empty('spots'),
    moles: fieldMetrics.mole || empty('moles'),
  };

  const skinTypeRaw = result.skin_type;
  const skinTypeValue = skinTypeRaw?.skin_type;
  const skinType = hasValue(skinTypeRaw)
    ? buildMetric(context, {
        key: 'skinType',
        labelKey: METRIC_LABEL_KEYS.skinType,
        rawValue: skinTypeRaw,
        value: skinTypeValue,
        valueCode: resolveCode(
          context,
          skinTypeValue,
          SKIN_TYPE_CODES,
          'result.skin_type.skin_type'
        ),
        valuePath: 'result.skin_type.skin_type',
        details: skinTypeRaw?.details,
      })
    : empty('skinType');
  const basicSummary = {
    totalScore: empty('totalScore'),
    skinAge: empty('skinAge'),
    skinType,
    skinTone: empty('skinTone'),
    skinHue: empty('skinHue'),
  };
  const scoreModel = buildScoreModel(basicSummary, metrics, 'basic');

  return {
    schemaVersion: '1.2',
    edition: 'basic',
    locale: context.locale,
    status: { ...status, warnings: [] },
    face: {
      rectangle: buildRectangle(response?.face_rectangle),
      imageQuality: empty('imageQuality'),
    },
    summary: basicSummary,
    metrics,
    scoreModel,
    analysisModules: buildAnalysisModules({
      edition: 'basic',
      result,
      summary: basicSummary,
      metrics,
      scoreModel,
    }),
    visuals: {
      available: false,
      faceMaps: null,
      marks: null,
      sideProfiles: { left: null, right: null },
    },
    issues: context.issues,
    ...(context.includeRaw ? { raw: cloneValue(response) } : {}),
  };
};

const finalizeResult = (context, parsed) => {
  const errors = context.issues.filter(issue => issue.severity === 'error');
  parsed.status.success = parsed.status.success && errors.length === 0;
  parsed.status.warnings = context.issues.filter(issue => issue.severity !== 'error');
  return parsed;
};

const parseProSkinAnalysisResponse = (response, options = {}) => {
  const context = createContext(response, options);
  return finalizeResult(context, buildProResult(context, response));
};

const parseBasicSkinAnalysisResponse = (response, options = {}) => {
  const context = createContext(response, options);
  return finalizeResult(context, buildBasicResult(context, response));
};

module.exports = {
  DEFAULT_LOCALE,
  METRIC_LABEL_KEYS,
  parseBasicSkinAnalysisResponse,
  parseProSkinAnalysisResponse,
};
