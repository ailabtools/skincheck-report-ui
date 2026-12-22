const SCORE_RANGES = {
  total: [
    { min: 95, max: 100, code: 'excellent' },
    { min: 88, max: 94, code: 'good' },
    { min: 76, max: 87, code: 'fair' },
    { min: 70, max: 75, code: 'poor' },
  ],
  general: [
    { min: 90, max: 100, code: 'none' },
    { min: 70, max: 89, code: 'mild' },
    { min: 50, max: 69, code: 'moderate' },
    { min: 30, max: 49, code: 'severe' },
  ],
};

// Score values are read from score_info. The source reference defines ranges,
// but does not define formulas or total-score composition.
const SCORE_DIMENSION_DEFINITIONS = [
  {
    id: 'dark_circle',
    metricKey: 'darkCircles',
    scorePath: 'result.score_info.dark_circle_score',
  },
  {
    id: 'skin_type',
    metricKey: 'skinType',
    scorePath: 'result.score_info.skin_type_score',
  },
  {
    id: 'wrinkle',
    metricKey: 'wrinkles',
    scorePath: 'result.score_info.wrinkle_score',
  },
  {
    id: 'oily_intensity',
    metricKey: 'oiliness',
    scorePath: 'result.score_info.oily_intensity_score',
  },
  {
    id: 'pores',
    metricKey: 'pores',
    scorePath: 'result.score_info.pores_score',
  },
  {
    id: 'blackhead',
    metricKey: 'blackheads',
    scorePath: 'result.score_info.blackhead_score',
  },
  {
    id: 'acne',
    metricKey: 'acne',
    scorePath: 'result.score_info.acne_score',
  },
  {
    id: 'sensitivity',
    metricKey: 'sensitivity',
    scorePath: 'result.score_info.sensitivity_score',
  },
  {
    id: 'melanin',
    metricKey: 'pigmentation',
    scorePath: 'result.score_info.melanin_score',
  },
  {
    id: 'water',
    metricKey: 'moisture',
    scorePath: 'result.score_info.water_score',
  },
  {
    id: 'rough',
    metricKey: 'roughness',
    scorePath: 'result.score_info.rough_score',
  },
];

const SKIN_TYPE_CODES = {
  0: 'oily',
  1: 'dry',
  2: 'neutral',
  3: 'combination',
};

const SKIN_TONE_CODES = {
  0: 'veryLight',
  1: 'light',
  2: 'intermediate',
  3: 'tan',
  4: 'brown',
  5: 'dark',
  6: 'abnormal',
};

const SKIN_HUE_CODES = {
  0: 'yellowish',
  1: 'neutral',
  2: 'reddish',
  3: 'abnormal',
};

const DARK_CIRCLE_CODES = {
  0: 'none',
  1: 'pigmented',
  2: 'vascular',
  3: 'structural',
};

const PRESENCE_CODES = {
  0: 'none',
  1: 'present',
};

const SEVERITY_CODES = {
  0: 'none',
  1: 'mild',
  2: 'moderate',
  3: 'severe',
};

const SCORE_RULES = {
  totalScore: { scorePath: 'result.score_info.total_score' },
  pores: { scorePath: 'result.score_info.pores_score' },
  poresForehead: { scorePath: 'result.score_info.pores_type_score.pores_forehead_score' },
  poresLeftCheek: { scorePath: 'result.score_info.pores_type_score.pores_leftcheek_score' },
  poresRightCheek: { scorePath: 'result.score_info.pores_type_score.pores_rightcheek_score' },
  poresJaw: { scorePath: 'result.score_info.pores_type_score.pores_jaw_score' },
  blackheads: { scorePath: 'result.score_info.blackhead_score' },
  acne: { scorePath: 'result.score_info.acne_score' },
  wrinkles: { scorePath: 'result.score_info.wrinkle_score' },
  darkCircles: { scorePath: 'result.score_info.dark_circle_score' },
  skinType: { scorePath: 'result.score_info.skin_type_score' },
  oiliness: { scorePath: 'result.score_info.oily_intensity_score' },
  moisture: { scorePath: 'result.score_info.water_score' },
  sensitivity: { scorePath: 'result.score_info.sensitivity_score' },
  pigmentation: { scorePath: 'result.score_info.melanin_score' },
  roughness: { scorePath: 'result.score_info.rough_score' },
};

module.exports = {
  DARK_CIRCLE_CODES,
  PRESENCE_CODES,
  SCORE_DIMENSION_DEFINITIONS,
  SCORE_RANGES,
  SCORE_RULES,
  SEVERITY_CODES,
  SKIN_HUE_CODES,
  SKIN_TONE_CODES,
  SKIN_TYPE_CODES,
};
