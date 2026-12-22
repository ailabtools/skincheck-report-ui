const PRO_FIELD_COVERAGE = {
  PARSED: [
    'skin_age',
    'eye_pouch',
    'dark_circle',
    'skin_type',
    'pores_forehead',
    'pores_left_cheek',
    'pores_right_cheek',
    'pores_jaw',
    'blackhead',
    'skintone_ita',
    'skin_hue_ha',
    'sensitivity',
    'acne',
    'mole',
    'brown_spot',
    'closed_comedones',
    'acne_mark',
    'acne_nodule',
    'acne_pustule',
    'blackhead_count',
    'wrinkle_count',
    'oily_intensity',
    'enlarged_pore_count',
    'melanin',
    'red_spot',
    'right_dark_circle_rete',
    'left_dark_circle_rete',
    'right_dark_circle_pigment',
    'left_dark_circle_pigment',
    'right_dark_circle_structural',
    'left_dark_circle_structural',
    'water',
    'rough',
    'score_info',
    'image_quality',
  ],
  VISUAL_ONLY: [
    'face_maps',
    'dark_circle_mark',
    'melanin_mark',
    'sensitivity_mark',
    'left_eye_pouch_rect',
    'right_eye_pouch_rect',
    'dark_circle_outline',
    'wrinkle_mark',
    'enhanced_bw_info',
    'cheekbone_mark',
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
  ],
  RAW_ONLY: [
    'dark_circle_severity',
    'forehead_wrinkle',
    'crows_feet',
    'eye_finelines',
    'eye_finelines_severity',
    'glabella_wrinkle',
    'nasolabial_fold',
    'nasolabial_fold_severity',
    'skintone',
    'fine_line',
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
    'melasma',
    'freckle',
    'sensitivity_type_v1',
  ],
  UNMAPPED_WITH_ISSUE: [],
};

const BASIC_FIELD_COVERAGE = {
  PARSED: [
    'pores_left_cheek',
    'nasolabial_fold',
    'eye_pouch',
    'forehead_wrinkle',
    'acne',
    'pores_forehead',
    'pores_jaw',
    'eye_finelines',
    'dark_circle',
    'crows_feet',
    'pores_right_cheek',
    'blackhead',
    'glabella_wrinkle',
    'mole',
    'skin_type',
  ],
  VISUAL_ONLY: [],
  RAW_ONLY: [],
  UNMAPPED_WITH_ISSUE: ['skin_spot', 'left_eyelids', 'right_eyelids'],
};

const validateFieldCoverage = (fields, coverage) => {
  const categories = Object.entries(coverage);
  const categoryByField = new Map();

  categories.forEach(([category, categoryFields]) => {
    categoryFields.forEach(field => {
      if (categoryByField.has(field)) {
        throw new Error(`Duplicate field coverage: ${field}`);
      }
      categoryByField.set(field, category);
    });
  });

  return {
    missing: fields.filter(field => !categoryByField.has(field)),
    unexpected: [...categoryByField.keys()].filter(field => !fields.includes(field)),
    categories: Object.fromEntries(categories),
  };
};

module.exports = { BASIC_FIELD_COVERAGE, PRO_FIELD_COVERAGE, validateFieldCoverage };
