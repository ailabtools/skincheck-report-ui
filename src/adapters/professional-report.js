import copy from '../config/report-page-copy.en.js';
import { parseProSkinAnalysisResponse } from './skin-analysis-parser/index.js';
import { buildSkinEvidence } from './skin-evidence.js';

const moduleNumber = value => {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const sumRegions = (...values) => {
  const counts = values.map(moduleNumber);
  return counts.length && counts.every(Number.isFinite)
    ? counts.reduce((sum, count) => sum + count, 0)
    : null;
};

const percent = value => {
  const number = moduleNumber(value);
  return Number.isFinite(number) ? `${Math.round(number * 100)}%` : '—';
};

const formatNumber = (value, digits = 0) => {
  const number = moduleNumber(value);
  return number === null ? '—' : number.toFixed(digits);
};

const formatSampledAt = value => {
  if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
  const numericValue = Number(value);
  const date = Number.isFinite(numericValue)
    ? new Date(numericValue < 1e12 ? numericValue * 1000 : numericValue)
    : new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

const scoreBand = score => {
  if (score == null) return { code: 'unavailable', label: 'No score' };
  if (score < 40) return { code: 'extreme', label: 'Extreme' };
  if (score < 60) return { code: 'severe', label: 'Severe' };
  if (score < 80) return { code: 'moderate', label: 'Moderate' };
  return { code: 'mild', label: 'Mild' };
};

const scoreStatus = score => scoreBand(score).label;

const SCORE_DIMENSION_COPY = {
  dark_circle: 'Dark circles',
  skin_type: 'Skin type quality',
  wrinkle: 'Wrinkles',
  oily_intensity: 'Oiliness',
  pores: 'Pores',
  blackhead: 'Blackheads',
  acne: 'Acne',
  sensitivity: 'Sensitivity',
  melanin: 'Pigmentation',
  water: 'Hydration',
  rough: 'Roughness',
};

const SCORE_DIMENSION_EVIDENCE = {
  dark_circle: {
    layer: 'layerEye',
    label: 'View eye-area map',
  },
  skin_type: {
    layer: 'layerOil',
    label: 'View skin-quality map',
  },
  wrinkle: {
    layer: 'layerLines',
    label: 'View lines map',
  },
  oily_intensity: {
    layer: 'layerOil',
    label: 'View oil map',
  },
  pores: {
    layer: 'layerPore',
    label: 'View pore map',
  },
  blackhead: {
    layer: 'layerBlackhead',
    label: 'View blackhead map',
  },
  acne: {
    layer: 'layerBlemishes',
    label: 'View blemish map',
  },
  sensitivity: {
    layer: 'layerRedness',
    label: 'View redness map',
  },
  melanin: {
    layer: 'layerPigmentation',
    label: 'View pigmentation map',
  },
  water: {
    layer: 'layerHydration',
    label: 'View hydration map',
  },
  rough: {
    layer: 'layerRoughness',
    label: 'View roughness map',
  },
};

const ANALYSIS_MODULE_COPY = {
  skinQuality: 'Skin quality',
  skinTone: 'Skin tone',
  roughness: 'Texture and pores',
  pigmentation: 'Pigmentation',
  acne: 'Acne',
  sensitivity: 'Sensitivity',
  aging: 'Aging and wrinkles',
  eye: 'Eye area',
};

const ANALYSIS_MODULE_EVIDENCE = {
  skinQuality: {
    layers: ['layerHydration', 'layerOil'],
    label: 'View oil and hydration maps',
  },
  skinTone: {
    layers: [],
    label: 'View tone analysis',
  },
  roughness: {
    layers: ['layerPore', 'layerBlackhead', 'layerRoughness'],
    label: 'View texture and pore maps',
  },
  pigmentation: {
    layers: ['layerPigmentation'],
    label: 'View pigmentation map',
  },
  acne: {
    layers: ['layerBlemishes'],
    label: 'View blemish map',
  },
  sensitivity: {
    layers: ['layerRedness'],
    label: 'View redness map',
  },
  aging: {
    layers: ['layerLines'],
    label: 'View lines map',
  },
  eye: {
    layers: ['layerEye'],
    label: 'View eye-area map',
  },
};

const modulePercent = (value, digits = 1) => {
  const number = moduleNumber(value);
  if (number === null) return null;
  return `${(number * 100).toFixed(digits).replace(/\.0+$/, '')}%`;
};

const moduleConfidence = value => {
  const number = moduleNumber(value);
  if (number === null) return null;
  return `${(number * 100).toFixed(2).replace(/\.00$/, '')}%`;
};

const moduleDegree = value => {
  const number = moduleNumber(value);
  if (number === null) return null;
  const labels = ['None', 'Mild', 'Moderate', 'Severe'];
  return labels[number] || `${number}`;
};

const moduleScoreValue = value => {
  const number = moduleNumber(value);
  if (number === null) return null;
  return `${number} / 100`;
};

const moduleCount = value => {
  const number = moduleNumber(value);
  if (number === null) return null;
  return `${number}${number === 1 ? ' item' : ' items'}`;
};

const moduleAverageConfidence = value => {
  if (!Array.isArray(value) || !value.length) return null;
  const numbers = value.map(moduleNumber).filter(number => number !== null);
  if (!numbers.length) return null;
  return numbers.reduce((sum, number) => sum + number, 0) / numbers.length;
};

const moduleRow = (label, value, note = null) => {
  if (value === null || value === undefined || value === '') return null;
  return {
    label,
    value: String(value),
    ...(note
      ? {
          note: String(note),
        }
      : {}),
  };
};

const moduleSection = (id, title, rows) => {
  const visibleRows = rows.filter(Boolean);
  return visibleRows.length
    ? {
        id,
        title,
        rows: visibleRows,
      }
    : null;
};

const moduleDetailSections = module => {
  const raw = module.raw || {};
  const metrics = module.metrics || {};
  const sections = [];
  const add = section => section && sections.push(section);
  if (module.id === 'skinQuality') {
    const skinType = metrics.skinType;
    const typeNames = ['Oily', 'Dry', 'Normal', 'Combination'];
    const details = Array.isArray(raw.skin_type?.details) ? raw.skin_type.details : [];
    const confidences = details.map(item => moduleNumber(item?.confidence)).filter(Number.isFinite);
    const typeConfidenceRows = details.map((item, index) =>
      moduleRow(
        `${typeNames[index] || `Type ${index + 1}`} confidence`,
        moduleConfidence(item?.confidence)
      )
    );
    add(
      moduleSection('skin-type', 'Baseline skin type', [
        moduleRow('Skin type', skinType?.valueLabel),
        moduleRow(
          'Classification confidence',
          confidences.length ? moduleConfidence(Math.max(...confidences)) : null
        ),
        ...typeConfidenceRows,
      ])
    );
    const oilLabels = {
      t_zone: 'T-zone',
      left_cheek: 'Left cheek',
      right_cheek: 'Right cheek',
      chin_area: 'Chin',
      full_face: 'Full face',
    };
    add(
      moduleSection(
        'oil-distribution',
        'Oil distribution',
        Object.entries(oilLabels).map(([key, labels]) => {
          const item = raw.oily_intensity?.[key];
          if (!item) return null;
          return moduleRow(
            labels,
            [modulePercent(item.area), moduleDegree(item.intensity)].filter(Boolean).join(' · ')
          );
        })
      )
    );
    const water = raw.water || {};
    add(
      moduleSection('hydration', 'Hydration', [
        moduleRow('Dehydration level', moduleScoreValue(water.water_severity)),
        moduleRow('Dehydrated area', modulePercent(water.water_area)),
        moduleRow('Forehead area', modulePercent(water.water_forehead?.area)),
        moduleRow('Left cheek area', modulePercent(water.water_leftcheek?.area)),
        moduleRow('Right cheek area', modulePercent(water.water_rightcheek?.area)),
      ])
    );
  }
  if (module.id === 'skinTone') {
    const tone = metrics.skinTone;
    const hue = metrics.skinHue;
    add(
      moduleSection('tone-classification', 'Skin-tone classification', [
        moduleRow('Skin-tone class', tone?.valueLabel),
        moduleRow(
          'ITA angle',
          raw.skintone_ita?.ITA === undefined ? null : `${Number(raw.skintone_ita.ITA).toFixed(1)}°`
        ),
      ])
    );
    add(
      moduleSection('hue-classification', 'Skin hue', [
        moduleRow('Hue class', hue?.valueLabel),
        moduleRow(
          'HA angle',
          raw.skin_hue_ha?.HA === undefined ? null : `${Number(raw.skin_hue_ha.HA).toFixed(1)}°`
        ),
      ])
    );
  }
  if (module.id === 'roughness') {
    const poreLabels = {
      forehead: 'Forehead pores',
      leftCheek: 'Left cheek pores',
      rightCheek: 'Right cheek pores',
      jaw: 'Jaw pores',
    };
    const poreRawKeys = {
      forehead: 'forehead_count',
      leftCheek: 'left_cheek_count',
      rightCheek: 'right_cheek_count',
      jaw: 'chin_count',
    };
    add(
      moduleSection(
        'pore-counts',
        'Pore count and regional degree',
        Object.entries(poreLabels).map(([key, labels]) => {
          const metric = metrics.pores?.[key];
          const count = raw.enlarged_pore_count?.[poreRawKeys[key]];
          return moduleRow(
            labels,
            [moduleCount(count), moduleDegree(metric?.value)].filter(Boolean).join(' · '),
            moduleConfidence(metric?.confidence?.value)
          );
        })
      )
    );
    add(
      moduleSection('blackheads', 'Blackheads', [
        moduleRow('Blackhead count', moduleCount(raw.blackhead_count)),
        moduleRow('Blackhead degree', moduleDegree(raw.blackhead?.value)),
        moduleRow('Detection confidence', moduleConfidence(raw.blackhead?.confidence)),
      ])
    );
    const rough = raw.rough || {};
    const roughRegions = [
      ['Forehead area', rough.rough_forehead?.area],
      ['Left cheek area', rough.rough_leftcheek?.area],
      ['Right cheek area', rough.rough_rightcheek?.area],
      ['Jaw area', rough.rough_jaw?.area],
    ];
    add(
      moduleSection('roughness', 'Roughness regions', [
        moduleRow('Overall roughness degree', moduleScoreValue(rough.rough_severity)),
        moduleRow('Overall roughness area', modulePercent(rough.rough_area)),
        ...roughRegions.map(([en, value]) => moduleRow(en, modulePercent(value))),
      ])
    );
  }
  if (module.id === 'pigmentation') {
    const melanin = raw.melanin || {};
    add(
      moduleSection('pigment-coverage', 'Pigment coverage and concentration', [
        moduleRow('Overall pigment area', modulePercent(melanin.brown_area)),
        moduleRow('Pigment concentration', moduleScoreValue(melanin.melanin_concentration)),
        moduleRow('Forehead pigment area', modulePercent(melanin.brown_forehead)),
        moduleRow('Left cheek pigment area', modulePercent(melanin.brown_leftcheek)),
        moduleRow('Right cheek pigment area', modulePercent(melanin.brown_rightcheek)),
      ])
    );
    const pigmentItems = [
      ['brown_spot', 'Spots'],
      ['mole', 'Moles'],
      ['freckle', 'Freckles'],
      ['melasma', 'Melasma'],
    ];
    add(
      moduleSection(
        'visible-marks',
        'Visible pigment findings',
        pigmentItems.map(([key, en]) => {
          const item = raw[key];
          const count = item?.count;
          const presence =
            item?.value === 1 ? 'Detected' : item?.value === 0 ? 'Not detected' : null;
          const value = count !== undefined ? moduleCount(count) : presence;
          return moduleRow(
            en,
            value,
            moduleConfidence(moduleAverageConfidence(item?.confidence) ?? item?.confidence)
          );
        })
      )
    );
    add(
      moduleSection('pigment-location', 'Location mapping', [
        moduleRow(
          'Pigment-area mapping',
          raw.melanin_mark ? 'Available in the evidence map' : null
        ),
      ])
    );
  }
  if (module.id === 'acne') {
    const acneItems = [
      ['acne', 'Acne'],
      ['acne_pustule', 'Pustules'],
      ['acne_nodule', 'Nodules'],
      ['closed_comedones', 'Closed comedones'],
      ['acne_mark', 'Acne marks'],
    ];
    add(
      moduleSection(
        'acne-types',
        'Blemish types and counts',
        acneItems.map(([key, en]) => {
          const item = raw[key];
          return moduleRow(
            en,
            moduleCount(item?.count),
            moduleConfidence(moduleAverageConfidence(item?.confidence))
          );
        })
      )
    );
    add(
      moduleSection('acne-location', 'Location mapping', [
        moduleRow('Acne mapping', raw.acne ? 'Available in the evidence map' : null),
        moduleRow('Acne-mark mapping', raw.acne_mark ? 'Available in the evidence map' : null),
      ])
    );
  }
  if (module.id === 'sensitivity') {
    const sensitivity = raw.sensitivity || {};
    add(
      moduleSection('sensitivity-signal', 'Sensitivity signal', [
        moduleRow('Sensitive-area coverage', modulePercent(sensitivity.sensitivity_area)),
        moduleRow('Signal intensity', moduleScoreValue(sensitivity.sensitivity_intensity)),
      ])
    );
    add(
      moduleSection('sensitivity-location', 'Redness mapping', [
        moduleRow(
          'Redness-area mapping',
          raw.sensitivity_mark ? 'Available in the evidence map' : null
        ),
      ])
    );
  }
  if (module.id === 'aging') {
    const wrinkles = raw.wrinkle_count || {};
    const fineLines = raw.fine_line || {};
    add(
      moduleSection('skin-age', 'Skin age', [
        moduleRow(
          'Estimated skin age',
          raw.skin_age?.value == null ? null : `${raw.skin_age.value} years`
        ),
      ])
    );
    const presenceItems = [
      ['forehead_wrinkle', 'Forehead lines'],
      ['crows_feet', 'Crow’s feet'],
      ['eye_finelines', 'Eye fine lines'],
      ['glabella_wrinkle', 'Glabella lines'],
      ['nasolabial_fold', 'Nasolabial folds'],
    ];
    add(
      moduleSection(
        'wrinkle-presence',
        'Line detection',
        presenceItems.map(([key, en]) => {
          const item = raw[key];
          return moduleRow(
            en,
            item?.value === 1 ? 'Detected' : item?.value === 0 ? 'Not detected' : null,
            moduleConfidence(item?.confidence)
          );
        })
      )
    );
    const regionLabels = {
      forehead_count: 'Forehead',
      glabella_count: 'Glabella',
      left_undereye_count: 'Left under-eye',
      right_undereye_count: 'Right under-eye',
      left_crowsfeet_count: 'Left crow’s feet',
      right_crowsfeet_count: 'Right crow’s feet',
      left_mouth_count: 'Left mouth',
      right_mouth_count: 'Right mouth',
      left_nasolabial_count: 'Left nasolabial',
      right_nasolabial_count: 'Right nasolabial',
      left_cheek_count: 'Left cheek',
      right_cheek_count: 'Right cheek',
    };
    add(
      moduleSection(
        'wrinkle-counts',
        'Fine-line and wrinkle counts',
        Object.entries(regionLabels).map(([key, labels]) => {
          const wrinkleCount = wrinkles[key];
          const fineLineCount = fineLines[key];
          const value = [
            fineLineCount === undefined ? null : `Fine ${fineLineCount}`,
            wrinkleCount === undefined ? null : `Wrinkle ${wrinkleCount}`,
          ]
            .filter(Boolean)
            .join(' · ');
          return moduleRow(labels, value);
        })
      )
    );
    const infoLabels = {
      forehead_wrinkle_info: 'Forehead',
      left_eye_wrinkle_info: 'Left under-eye',
      right_eye_wrinkle_info: 'Right under-eye',
      left_crowsfeet_wrinkle_info: 'Left crow’s feet',
      right_crowsfeet_wrinkle_info: 'Right crow’s feet',
      glabella_wrinkle_info: 'Glabella',
      left_mouth_wrinkle_info: 'Left mouth',
      right_mouth_wrinkle_info: 'Right mouth',
      left_nasolabial_wrinkle_info: 'Left nasolabial',
      right_nasolabial_wrinkle_info: 'Right nasolabial',
      left_cheek_wrinkle_info: 'Left cheek',
      right_cheek_wrinkle_info: 'Right cheek',
    };
    add(
      moduleSection(
        'wrinkle-texture',
        'Regional wrinkle detail',
        Object.entries(infoLabels).map(([key, labels]) => {
          const item = raw[key];
          if (!item) return null;
          const value = [
            item.wrinkle_norm_length === undefined
              ? null
              : `Length ${Number(item.wrinkle_norm_length).toFixed(2)}`,
            item.wrinkle_norm_depth === undefined
              ? null
              : `Depth ${Number(item.wrinkle_norm_depth).toFixed(2)}`,
            item.wrinkle_pixel_density === undefined
              ? null
              : `Density ${Number(item.wrinkle_pixel_density).toFixed(2)}`,
            item.wrinkle_area_ratio === undefined
              ? null
              : `Area ${modulePercent(item.wrinkle_area_ratio)}`,
            item.wrinkle_deep_ratio === undefined
              ? null
              : `Deep ratio ${modulePercent(item.wrinkle_deep_ratio)}`,
            item.wrinkle_deep_num === undefined
              ? null
              : `Deep/shallow ${item.wrinkle_deep_num}/${item.wrinkle_shallow_num ?? '—'}`,
          ]
            .filter(Boolean)
            .join(' · ');
          return moduleRow(labels, value);
        })
      )
    );
  }
  if (module.id === 'eye') {
    const darkCircle = metrics.darkCircles;
    add(
      moduleSection('dark-circle-overview', 'Dark-circle overview', [
        moduleRow('Dark-circle type', darkCircle?.valueLabel),
        moduleRow('Overall degree', moduleDegree(raw.dark_circle_severity?.value)),
        moduleRow('Detection confidence', moduleConfidence(raw.dark_circle?.confidence)),
      ])
    );
    const eyeTypes = [
      ['rete', 'Vascular', 'left_dark_circle_rete', 'right_dark_circle_rete'],
      ['pigment', 'Pigmented', 'left_dark_circle_pigment', 'right_dark_circle_pigment'],
      ['structural', 'Structural', 'left_dark_circle_structural', 'right_dark_circle_structural'],
    ];
    add(
      moduleSection(
        'dark-circle-regions',
        'Per-eye type degree',
        eyeTypes.map(([, en, leftKey, rightKey]) => {
          const left = raw[leftKey]?.value;
          const right = raw[rightKey]?.value;
          return moduleRow(
            en,
            [
              left === undefined ? null : `L ${moduleDegree(left)}`,
              right === undefined ? null : `R ${moduleDegree(right)}`,
            ]
              .filter(Boolean)
              .join(' · ')
          );
        })
      )
    );
    const eyeBags = metrics.eyeBags;
    add(
      moduleSection('eye-bags', 'Eye bags', [
        moduleRow('Eye-bag result', eyeBags?.valueLabel),
        moduleRow('Detection confidence', moduleConfidence(raw.eye_pouch?.confidence)),
        moduleRow(
          'Eye-area mapping',
          raw.left_eye_pouch_rect || raw.right_eye_pouch_rect
            ? 'Available in the evidence map'
            : null
        ),
      ])
    );
  }
  return sections;
};

const buildScoreDimensionViewModel = scoreModel => {
  return (scoreModel?.dimensions || []).map(dimension => {
    const score = dimension.score?.value ?? null;
    const name = SCORE_DIMENSION_COPY[dimension.id] || dimension.id;
    return {
      ...dimension,
      name,
      score,
      scoreSource: score === null ? 'unavailable' : scoreModel.source || 'unknown',
      status: scoreStatus(score),
      severityBand: scoreBand(score).code,
      scorePath: dimension.source?.scorePath || null,
    };
  });
};

const buildAnalysisModuleViewModel = analysisModules => {
  return Object.values(analysisModules || {}).map(module => {
    const name = ANALYSIS_MODULE_COPY[module.id] || module.id;
    const singleScore = module.scoreRefs?.length === 1 ? module.scoreRefs[0].score : null;
    const score = singleScore?.value ?? null;
    return {
      ...module,
      name,
      detailSections: moduleDetailSections(module),
      evidence: (() => {
        const evidence = ANALYSIS_MODULE_EVIDENCE[module.id];
        return evidence
          ? {
              layers: evidence.layers,
              layer: evidence.layers[0] || null,
              label: evidence.label,
            }
          : {
              layers: [],
              layer: null,
              label: 'View related evidence',
            };
      })(),
      primaryScore: score,
      primaryScoreStatus: scoreStatus(score),
      status: module.available ? 'Analysis complete' : 'No result',
    };
  });
};

const buildScoreDimensionCards = ({ scoreDimensions, domains, profile }) => {
  const domainById = Object.fromEntries(domains.map(domain => [domain.id, domain]));
  const domainIdByDimension = {
    water: 'hydration',
    oily_intensity: 'oil_balance',
    pores: 'pores_blackheads',
    blackhead: 'pores_blackheads',
    rough: 'texture',
    acne: 'blemishes',
    melanin: 'pigmentation',
    sensitivity: 'sensitivity',
    wrinkle: 'lines_wrinkles',
    dark_circle: 'eye_area',
  };
  return scoreDimensions.map(dimension => {
    const domain = domainById[domainIdByDimension[dimension.id]];
    const domainRows = domain?.detailRows || [];
    const baseDetailRows =
      dimension.id === 'blackhead'
        ? domainRows.filter(row => /blackhead/i.test(row.label))
        : dimension.id === 'pores'
          ? domainRows.filter(row => !/blackhead/i.test(row.label))
          : domainRows;
    const detailRows =
      dimension.id === 'skin_type'
        ? [
            {
              label: 'Skin type',
              value: profile?.skinType || 'No result',
            },
          ]
        : baseDetailRows;
    const evidence = SCORE_DIMENSION_EVIDENCE[dimension.id];
    const summary =
      dimension.id === 'skin_type'
        ? `Skin type: ${profile?.skinType || 'no result'}.`
        : dimension.id === 'blackhead'
          ? dimension.count == null
            ? copy.qualityNoValue
            : `Blackhead count: ${dimension.count}.`
          : domain?.summary || 'No expanded detail was returned for this dimension.';
    const isReturned = Boolean(dimension.available || domain?.available);
    return {
      ...dimension,
      summary,
      detailRows,
      available: isReturned,
      evidence: evidence
        ? { ...evidence, layers: [evidence.layer] }
        : { layers: [], layer: null, label: 'View related evidence' },
    };
  });
};

const buildParsedSnapshot = (parsed, response) => {
  const metric = key => parsed.metrics[key]?.overall || parsed.metrics[key];
  const totalScore = parsed.summary.totalScore.score.value;
  const skinToneRaw = parsed.summary.skinTone.rawValue || {};
  const skinHueRaw = parsed.summary.skinHue.rawValue || {};
  const qualityRaw = parsed.face.imageQuality.rawValue || {};
  const qualityOrientation = qualityRaw.face_orientation || {};
  const sourceResult = response.result;
  const displayValue = value =>
    value === null || value === undefined || value === '' ? copy.qualityNoValue : String(value);
  const displayArea = value =>
    value === null || value === undefined ? copy.qualityNoValue : percent(value);
  const domainDefinitions = [
    {
      id: 'hydration',
      key: 'moisture',
      name: 'Hydration',
      details: ['area', 'intensity'],
    },
    {
      id: 'oil_balance',
      key: 'oiliness',
      name: 'Oil balance',
      details: ['full_face'],
    },
    {
      id: 'pores_blackheads',
      key: 'pores',
      name: 'Pores & blackheads',
      details: ['forehead_count', 'left_cheek_count', 'right_cheek_count'],
    },
    {
      id: 'texture',
      key: 'roughness',
      name: 'Texture',
      details: ['area', 'intensity'],
    },
    {
      id: 'blemishes',
      key: 'acne',
      name: 'Blemishes',
      details: ['count'],
    },
    {
      id: 'pigmentation',
      key: 'pigmentation',
      name: 'Pigmentation',
      details: ['area', 'intensity'],
    },
    {
      id: 'sensitivity',
      key: 'sensitivity',
      name: 'Sensitivity',
      details: ['area', 'intensity'],
    },
    {
      id: 'lines_wrinkles',
      key: 'wrinkles',
      name: 'Lines & wrinkles',
      details: ['count'],
    },
    {
      id: 'eye_area',
      key: 'darkCircles',
      name: 'Eye area',
      details: ['valueLabel'],
    },
  ];
  const poreCount = details =>
    sumRegions(
      details?.forehead_count,
      details?.left_cheek_count,
      details?.right_cheek_count,
      details?.chin_count
    );
  const domains = domainDefinitions.map(definition => {
    const selectedMetric = metric(definition.key);
    const selectedDetails = definition.details.reduce((result, field) => {
      if (field === 'valueLabel') result[field] = selectedMetric.valueLabel;
      else if (field === 'count') result[field] = selectedMetric.count;
      else if (field === 'area' || field === 'intensity') result[field] = selectedMetric[field];
      else if (field === 'full_face') result[field] = selectedMetric.value?.full_face || null;
      else result[field] = selectedMetric.details?.[field] ?? null;
      return result;
    }, {});
    const summary = (() => {
      const measuredArea = selectedMetric.area ?? selectedMetric.value?.full_face?.area;
      const area = measuredArea == null ? null : percent(measuredArea);
      const intensity =
        selectedMetric.intensity === null || selectedMetric.intensity === undefined
          ? null
          : selectedMetric.intensity;
      const details = selectedMetric.details || {};
      if (!selectedMetric.available) return copy.qualityNoValue;
      if (definition.key === 'moisture') {
        return `Hydration-related area ${area || 'not returned'}; signal level ${intensity ?? 'not returned'}.`;
      }
      if (definition.key === 'oiliness') {
        return `Full-face oil area ${area || 'not returned'}; T-zone area ${details.t_zone?.area === undefined ? 'not returned' : percent(details.t_zone.area)}.`;
      }
      if (definition.key === 'pores') {
        const count = selectedMetric.count ?? poreCount(details);
        return count === null
          ? copy.qualityNoValue
          : `${count} enlarged pores across the forehead, cheeks and chin.`;
      }
      if (definition.key === 'roughness') {
        return `Roughness area ${area || 'not returned'}; signal level ${intensity ?? 'not returned'}.`;
      }
      if (definition.key === 'acne') {
        return `${observation(selectedMetric.count)} active-blemish observations.`;
      }
      if (definition.key === 'pigmentation') {
        return `Pigment-related area ${area || 'not returned'}; melanin concentration ${intensity ?? 'not returned'}.`;
      }
      if (definition.key === 'sensitivity') {
        return `Sensitivity area ${area || 'not returned'}; signal level ${intensity ?? 'not returned'}.`;
      }
      if (definition.key === 'wrinkles') {
        return `${observation(selectedMetric.count)} fine-line observations.`;
      }
      return `Dark-circle type: ${selectedMetric.valueLabel || 'not returned'}.`;
    })();
    return {
      id: definition.id,
      key: definition.key,
      name: definition.name,
      score: selectedMetric.score?.value ?? null,
      status: scoreStatus(selectedMetric.score?.value),
      severityBand: scoreBand(selectedMetric.score?.value).code,
      summary,
      count:
        selectedMetric.count ??
        (definition.key === 'pores' ? poreCount(selectedMetric.details) : null),
      area: selectedMetric.area ?? selectedMetric.value?.full_face?.area ?? null,
      intensity: selectedMetric.intensity,
      details: selectedDetails,
    };
  });
  const countText = displayValue;
  const areaText = displayArea;
  const scoreText = displayValue;
  const regionalText = (regions, separator = ' · ') => regions.join(separator);
  const buildDomainDetails = definition => {
    const details = metric(definition.key)?.details || {};
    if (definition.key === 'moisture') {
      return [
        {
          label: 'Hydration by zone',
          value: regionalText([
            `Forehead ${areaText(details.water_forehead?.area)}`,
            `Left cheek ${areaText(details.water_leftcheek?.area)}`,
            `Right cheek ${areaText(details.water_rightcheek?.area)}`,
          ]),
        },
        {
          label: 'Hydration signal',
          value: scoreText(metric(definition.key).intensity),
        },
      ];
    }
    if (definition.key === 'oiliness') {
      return [
        {
          label: 'T-zone oil area',
          value: areaText(details.t_zone?.area),
        },
        {
          label: 'Cheek oil areas',
          value: regionalText([
            `L ${areaText(details.left_cheek?.area)}`,
            `R ${areaText(details.right_cheek?.area)}`,
          ]),
        },
      ];
    }
    if (definition.key === 'pores') {
      return [
        {
          label: 'Pores by zone',
          value: regionalText([
            `Forehead ${countText(details.forehead_count)}`,
            `Cheeks ${countText(sumRegions(details.left_cheek_count, details.right_cheek_count))}`,
            `Jaw ${countText(details.chin_count)}`,
          ]),
        },
        {
          label: 'Blackheads',
          value: countText(metric('blackheads').count),
          note:
            metric('blackheads').confidence?.percent == null
              ? copy.qualityNoValue
              : `${metric('blackheads').confidence.percent}%`,
        },
      ];
    }
    if (definition.key === 'roughness') {
      return [
        {
          label: 'Roughness by zone',
          value: regionalText([
            `Forehead ${areaText(details.rough_forehead?.area)}`,
            `Left cheek ${areaText(details.rough_leftcheek?.area)}`,
            `Right cheek ${areaText(details.rough_rightcheek?.area)}`,
            `Jaw ${areaText(details.rough_jaw?.area)}`,
          ]),
        },
        {
          label: 'Roughness signal',
          value: scoreText(metric(definition.key).intensity),
        },
      ];
    }
    if (definition.key === 'acne') {
      return [
        {
          label: 'Active / closed',
          value: regionalText([
            `Active ${countText(metric('acne').count)}`,
            `Closed ${countText(sourceResult.closed_comedones?.count)}`,
          ]),
        },
        {
          label: 'Marks / nodules / pustules',
          value: regionalText([
            countText(sourceResult.acne_mark?.count),
            countText(sourceResult.acne_nodule?.count),
            countText(sourceResult.acne_pustule?.count),
          ]),
        },
      ];
    }
    if (definition.key === 'pigmentation') {
      return [
        {
          label: 'Spots',
          value: countText(metric('spots').count),
        },
        {
          label: 'Moles',
          value: countText(metric('moles').count),
        },
        {
          label: 'Melanin concentration',
          value: scoreText(metric(definition.key).intensity),
        },
      ];
    }
    if (definition.key === 'sensitivity') {
      return [
        {
          label: 'Sensitivity signal',
          value: scoreText(metric(definition.key).intensity),
        },
      ];
    }
    if (definition.key === 'wrinkles') {
      return [
        {
          label: 'Forehead / glabella',
          value: regionalText([
            `Forehead ${countText(details.forehead_count)}`,
            `Glabella ${countText(details.glabella_count)}`,
          ]),
        },
        {
          label: 'Under-eye / crow’s feet',
          value: regionalText([
            `Under-eye ${countText(sumRegions(details.left_undereye_count, details.right_undereye_count))}`,
            `Crow’s feet ${countText(sumRegions(details.left_crowsfeet_count, details.right_crowsfeet_count))}`,
          ]),
        },
      ];
    }
    return [
      {
        label: 'Left / right dark circles',
        value: regionalText([
          `L ${scoreText(sourceResult.left_dark_circle_rete?.value)}`,
          `R ${scoreText(sourceResult.right_dark_circle_rete?.value)}`,
        ]),
      },
      {
        label: 'Eye-bag signal',
        value: scoreText(metric('eyeBags').valueLabel),
      },
    ];
  };
  const domainsWithDetails = domains.map(domain => ({
    ...domain,
    detailRows: buildDomainDetails(domain),
  }));
  const scoreDimensions = buildScoreDimensionViewModel(parsed.scoreModel);
  const analysisModules = buildAnalysisModuleViewModel(parsed.analysisModules);
  const scoreDimensionCards = buildScoreDimensionCards({
    scoreDimensions,
    domains: domainsWithDetails,
    profile: {
      skinType: parsed.summary.skinType.valueLabel || copy.qualityNoValue,
    },
  });
  const topConcerns = scoreDimensionCards
    .filter(item => Number.isFinite(item.score))
    .sort((left, right) => left.score - right.score)
    .slice(0, 3)
    .map((item, index) => ({
      id: item.id,
      rank: index + 1,
      name: item.name,
      score: item.score,
      severity: item.status,
      severityBand: item.severityBand,
      evidence: item.evidence,
      rows: (item.detailRows || []).slice(0, 2).map(row => [row.label, row.value]),
      summary: item.summary,
    }));
  return {
    edition: 'pro',
    schemaVersion: parsed.schemaVersion,
    scoreModel: parsed.scoreModel,
    scoreDimensions,
    scoreDimensionCards,
    analysisModules,
    locale: 'en',
    overall: {
      score: totalScore,
      status: scoreStatus(totalScore),
      severityBand: scoreBand(totalScore).code,
      summary: totalScore === null ? copy.noScore : copy.overallSummary(totalScore),
    },
    profile: {
      skinType: parsed.summary.skinType.valueLabel || copy.qualityNoValue,
      skinTone: `${parsed.summary.skinTone.valueLabel || copy.qualityNoValue}${skinToneRaw.ITA === undefined ? '' : ` · ITA° ${formatNumber(skinToneRaw.ITA, 1)}`}`,
      skinHue: `${parsed.summary.skinHue.valueLabel || copy.qualityNoValue}${skinHueRaw.HA === undefined ? '' : ` · HA° ${formatNumber(skinHueRaw.HA, 1)}`}`,
      skinAge:
        parsed.summary.skinAge.value === null
          ? copy.qualityNoValue
          : `${parsed.summary.skinAge.value} years`,
    },
    quality: {
      title: copy.qualityTitle,
      fields: [
        {
          label: copy.qualityFaceRatio,
          value:
            qualityRaw.face_ratio === undefined
              ? copy.qualityNoValue
              : percent(qualityRaw.face_ratio),
        },
        {
          label: copy.qualityHair,
          value:
            qualityRaw.hair_occlusion === undefined
              ? copy.qualityNoValue
              : percent(qualityRaw.hair_occlusion),
        },
        {
          label: copy.qualityGlasses,
          value:
            qualityRaw.glasses === 0
              ? copy.qualityNoGlasses
              : qualityRaw.glasses === undefined
                ? copy.qualityNoValue
                : String(qualityRaw.glasses),
        },
        {
          label: copy.qualityOrientation,
          value:
            qualityOrientation.yaw === undefined
              ? copy.qualityNoValue
              : `Y ${formatNumber(qualityOrientation.yaw, 1)}° · P ${formatNumber(qualityOrientation.pitch, 1)}° · R ${formatNumber(qualityOrientation.roll, 1)}°`,
        },
      ],
    },
    topConcerns,
    domains: domainsWithDetails,
    copy: {
      ...copy,
      issueSummary: copy.parserIssues(parsed.issues.length),
      totalScoreLabel: parsed.summary.totalScore.label,
      scoreUnit: copy.scoreUnit,
      countUnit: copy.countUnit,
      areaUnit: copy.areaUnit,
      severityUnit: copy.severityUnit,
      dataReturned: copy.dataReturned,
      noScore: copy.noScore,
    },
    issues: parsed.issues,
  };
};

const VIEW_CONCERN_IDS = {
  layerPore: ['ENLARGED_FACIAL_PORES'],
  layerBlackhead: ['OPEN_COMEDONES'],
  layerRedness: ['VISIBLE_REDNESS_SENSITIVITY'],
  layerHydration: ['SKIN_DEHYDRATION'],
  layerOil: ['EXCESS_SEBUM'],
  layerRoughness: ['ROUGH_SKIN_TEXTURE'],
  layerBlackheadPoreEnhanced: ['OPEN_COMEDONES', 'ENLARGED_FACIAL_PORES'],
  layerPigmentation: ['VISIBLE_HYPERPIGMENTATION'],
  layerLines: ['PHOTOAGING_FINE_LINES'],
  layerAcneSpot: [],
  'roi:redness-outlines': ['VISIBLE_REDNESS_SENSITIVITY'],
  'roi:pigmented-spots': ['BROWN_SPOT_UNSPECIFIED'],
  'roi:moles': ['PIGMENTED_LESION_MOLE_LIKE'],
  'roi:pigmentation-outlines': ['VISIBLE_HYPERPIGMENTATION'],
  'roi:papules': ['ACNE_PAPULAR'],
  'roi:red-purple-acne-marks': ['POST_ACNE_ERYTHEMA_OR_MARK'],
  'roi:pustules': ['ACNE_PUSTULAR'],
  'roi:nodules': [],
  'roi:closed-comedones': ['CLOSED_COMEDONES'],
  'roi:dark-circle-boxes': ['DARK_CIRCLE_STRUCTURAL'],
  'roi:left-eye-bag-box': [],
  'roi:right-eye-bag-box': [],
  'roi:dark-circle-outlines': ['DARK_CIRCLE_STRUCTURAL'],
  'roi:wrinkle-outlines': ['PHOTOAGING_FINE_LINES'],
  'roi:apple-cheek-outlines': ['STRUCTURAL_FACIAL_FOLDS'],
};

const statementList = (concern, key) => {
  const value = concern?.statements?.[key];
  return Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.trim()) : [];
};

const referenceList = concern => {
  if (Array.isArray(concern?.references)) {
    return concern.references.filter(
      reference =>
        reference &&
        typeof reference === 'object' &&
        (reference.pmid || reference.title || reference.url)
    );
  }
  return Array.isArray(concern?.pmids)
    ? concern.pmids.filter(Boolean).map(pmid => ({
        pmid,
        url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
      }))
    : [];
};

const buildConcernAdvice = (reportData, concernIds) => {
  if (!Array.isArray(reportData?.concerns)) return [];
  const concernsById = new Map(reportData.concerns.map(concern => [concern?.concern_id, concern]));
  return concernIds
    .map(concernId => concernsById.get(concernId))
    .filter(Boolean)
    .map(concern => ({
      concernId: concern.concern_id,
      displayName: concern.display_name || concern.concern_id,
      summary: typeof concern.summary === 'string' ? concern.summary : '',
      references: referenceList(concern),
      appearanceExplanation: statementList(concern, 'appearance_explanation'),
      relatedFactors: statementList(concern, 'related_factor'),
      dailyCare: statementList(concern, 'daily_care'),
      generalCare: statementList(concern, 'general_care'),
      misconceptionBoundary: statementList(concern, 'misconception_boundary'),
      useLimitations: statementList(concern, 'use_limitation'),
      professionalEvaluation: statementList(concern, 'professional_evaluation'),
    }));
};

const applyCareReportToMapAnalysis = (mapAnalysis, reportData) => {
  const analysisViews = (mapAnalysis.analysisViews || []).map(view => {
    const concernIds = VIEW_CONCERN_IDS[view.id] || [];
    const concernAdvice = buildConcernAdvice(reportData, concernIds);
    const appearanceExplanation = concernAdvice.flatMap(item => item.appearanceExplanation);
    const meaning = appearanceExplanation.length
      ? appearanceExplanation.join('\n')
      : concernAdvice
          .map(item => item.summary)
          .filter(Boolean)
          .join('\n');
    const factors = concernAdvice.flatMap(item => item.relatedFactors).join('\n');
    const action = concernAdvice
      .flatMap(item => [...item.dailyCare, ...item.generalCare])
      .join('\n');
    const boundary = concernAdvice
      .flatMap(item => [
        ...item.misconceptionBoundary,
        ...item.useLimitations,
        ...item.professionalEvaluation,
      ])
      .join('\n');
    return {
      ...view,
      concernIds,
      concernAdvice,
      meaning: meaning || view.meaning,
      factors: factors || view.factors,
      action: action || view.action,
      boundary: boundary || view.boundary,
    };
  });
  const enriched = {
    ...mapAnalysis,
    analysisViews,
    careAdviceLanguage: reportData?.language || null,
    careReportStatus: reportData?.status || null,
  };
  analysisViews.forEach(view => {
    if (Object.prototype.hasOwnProperty.call(mapAnalysis, view.id)) {
      enriched[view.id] = {
        ...mapAnalysis[view.id],
        ...view,
      };
    }
  });
  return enriched;
};
// Keep absent values distinct from measured zeros, especially for partial imports.

const observation = value => moduleNumber(value)?.toString() ?? '—';

const measurementsFor = result => {
  const pores = result.enlarged_pore_count || {};
  const lines = result.fine_line || {};
  const oil = result.oily_intensity || {};
  const redness = result.red_spot || {};
  const hydration = result.water || {};
  const texture = result.rough || {};
  const pigment = result.melanin || {};
  const poreTotal = sumRegions(
    pores.forehead_count,
    pores.left_cheek_count,
    pores.right_cheek_count,
    pores.chin_count
  );
  return {
    layerPore: {
      badge: 'Pore density',
      summary: 'Shows how visible pores are distributed across the forehead, cheeks and chin.',
      metrics: [
        ['Enlarged pores', observation(poreTotal), 'count'],
        ['Forehead', observation(pores.forehead_count), 'count'],
        [
          'Both cheeks',
          observation(sumRegions(pores.left_cheek_count, pores.right_cheek_count)),
          'count',
        ],
      ],
    },
    layerBlackhead: {
      badge: 'Blackheads',
      summary: 'Highlights the distribution of visible blackheads.',
      metrics: [
        ['Blackheads', observation(result.blackhead_count), 'count'],
        ['Confidence', percent(result.blackhead?.confidence), 'confidence'],
        ['Enlarged pores', observation(poreTotal), 'count'],
      ],
    },
    layerRedness: {
      badge: 'Visible redness',
      summary: 'Shows the area and intensity of visible redness.',
      metrics: [
        ['Red-area coverage', percent(redness.red_spot_area), 'facial share'],
        ['Signal intensity', observation(redness.red_spot_intensity), 'level'],
        ['Sensitivity signal', observation(result.sensitivity?.sensitivity_intensity), 'level'],
      ],
    },
    layerHydration: {
      badge: 'Hydration',
      summary: 'Shows areas with visible signs of dehydration.',
      metrics: [
        ['Hydration-related area', percent(hydration.water_area), 'facial share'],
        ['Hydration severity', observation(hydration.water_severity), 'level'],
        ['Forehead area', percent(hydration.water_forehead?.area), 'regional share'],
      ],
    },
    layerRoughness: {
      badge: 'Skin texture',
      summary: 'Shows the distribution of uneven skin texture.',
      metrics: [
        ['Roughness area', percent(texture.rough_area), 'facial share'],
        ['Roughness severity', observation(texture.rough_severity), 'level'],
        ['Forehead area', percent(texture.rough_forehead?.area), 'regional share'],
      ],
    },
    layerOil: {
      badge: 'Sebum distribution',
      summary: 'Compares visible oiliness across the face and in the T-zone.',
      metrics: [
        ['Full-face sebum area', percent(oil.full_face?.area), 'facial share'],
        ['Full-face intensity', observation(oil.full_face?.intensity), 'level'],
        ['T-zone sebum area', percent(oil.t_zone?.area), 'regional share'],
      ],
    },
    layerBlackheadPoreEnhanced: {
      badge: 'Texture detail',
      summary: 'A closer look at the texture around pores and blackheads.',
      metrics: [
        ['Blackheads', observation(result.blackhead_count), 'count'],
        ['Enlarged pores', observation(poreTotal), 'count'],
      ],
    },
    layerPigmentation: {
      badge: 'Pigmentation',
      summary: 'Shows areas with visible brown pigmentation.',
      metrics: [
        ['Brown-area coverage', percent(pigment.brown_area), 'facial share'],
        ['Melanin concentration', observation(pigment.melanin_concentration), 'raw value'],
        ['Forehead brown area', percent(pigment.brown_forehead), 'regional share'],
      ],
    },
    layerLines: {
      badge: 'Fine lines',
      summary: 'Highlights fine lines and wrinkles across facial regions.',
      metrics: [
        ['Fine lines', observation(sumRegions(...Object.values(lines))), 'count'],
        ['Forehead lines', observation(lines.forehead_count), 'count'],
        [
          'Under-eye lines',
          observation(sumRegions(lines.left_undereye_count, lines.right_undereye_count)),
          'count',
        ],
      ],
    },
  };
};

// All views share the same measurement rows in the interactive and printable
// reports. Care guidance is linked only from the supplied advice response.

const buildMapAnalysis = (response, careReportData) => {
  const evidence = buildSkinEvidence(response);
  const measurements = measurementsFor(evidence.visual.result);
  const analysisViews = evidence.analysisViews.map(view => {
    const measuredView = measurements[view.id];
    if (!measuredView) return view;
    const measured = measuredView.metrics
      .filter(([, value]) => value !== '—')
      .map(([name, value]) => `${name}: ${value}`)
      .join(' · ');
    return { ...view, ...measuredView, measured };
  });
  return applyCareReportToMapAnalysis(
    { ...evidence, ...evidence.mapById, analysisViews },
    careReportData
  );
};

const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

// The developer API wraps the original analysis payload in data.result.
// Local files may also contain the completed task or just the original payload.

export function normalizeProResponse(input) {
  const invalid = () => new TypeError('Choose a successful Skin Analysis Pro response.');
  if (!isRecord(input)) throw invalid();
  let payload = input;
  if (Object.hasOwn(input, 'data')) {
    if (input.code !== 0 || input.error_code !== 'OK' || !isRecord(input.data)) throw invalid();
    payload = input.data;
  }
  if (payload !== input || 'status' in payload || 'product' in payload) {
    if (payload.status !== 'succeeded' || payload.product !== 'skin_analysis_pro') throw invalid();
    payload = payload.result;
  }
  if (!isRecord(payload?.result) || Number(payload.error_code ?? 0) !== 0) throw invalid();
  const result = payload.result;
  if (
    ![
      'score_info',
      'skin_age',
      'face_maps',
      'image_quality',
      'oily_intensity',
      'enlarged_pore_count',
    ].some(key => isRecord(result[key]) && Object.keys(result[key]).length > 0)
  ) {
    throw invalid();
  }
  return payload;
}

// Demo fixtures, imported JSON and live data all use this path. No sample
// records, portraits or care guidance are injected for incomplete responses.

export function getProfessionalReport(_locale, { response: input, reportData, sampledAt } = {}) {
  const response = normalizeProResponse(input);
  const parsed = parseProSkinAnalysisResponse(response);
  const snapshot = buildParsedSnapshot(parsed, response);
  const sampledAtLabel = formatSampledAt(sampledAt ?? input.data?.created_at ?? input.created_at);
  if (sampledAtLabel) snapshot.copy.reportMeta = `Sampling time: ${sampledAtLabel}`;
  const mapAnalysis = buildMapAnalysis(response, reportData);
  return {
    edition: 'pro',
    report: { locale: 'en', edition: 'pro', generatedAt: sampledAtLabel },
    profile: {
      ...snapshot.profile,
      estimatedSkinAge: { value: parsed.summary.skinAge.value, unit: 'years' },
    },
    overall: snapshot.overall,
    scoreModel: snapshot.scoreModel,
    topConcerns: snapshot.topConcerns,
    domains: snapshot.domains,
    scoreDimensions: snapshot.scoreDimensions,
    scoreDimensionCards: snapshot.scoreDimensionCards,
    analysisModules: snapshot.analysisModules,
    snapshot,
    maps: {
      pore: mapAnalysis.layerPore?.image || '',
      blackhead: mapAnalysis.layerBlackhead?.image || '',
      redness: mapAnalysis.layerRedness?.image || '',
      hydration: mapAnalysis.layerHydration?.image || '',
      roughness: mapAnalysis.layerRoughness?.image || '',
      baseline: mapAnalysis.mapsByAngle.front || '',
    },
    mapAnalysis,
  };
}
