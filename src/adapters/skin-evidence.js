const FRONT_ANGLE = 'front';

export const ROI_COLORS = {
  acne: '#ba1a1a',
  pigmentation: '#9a5b00',
  sensitivity: '#c0266a',
  melanin: '#6d3bb2',
  eye: '#2e6f9e',
  wrinkles: '#5267b5',
  contours: '#00685f',
};

// These detection fields contain both bounding rectangles and small contour
// polygons. At report scale, drawing every contour makes the ROI markers look
// jagged; render one stable point marker from each detection rectangle instead.

export const ROI_POINT_MARKER_FIELDS = [
  'mole',
  'brown_spot',
  'melanin_mark',
  'acne',
  'acne_pustule',
  'closed_comedones',
  'acne_mark',
];

export const MAP_DIMENSION_DEFINITIONS = {
  hydration: { en: 'Hydration' },
  sensitivity: { en: 'Redness and sensitivity' },
  pigmentation: { en: 'Pigmentation' },
  texture: { en: 'Skin texture' },
  pores_blackheads: { en: 'Pores and blackheads' },
  eye_area: { en: 'Eye area' },
  oil_balance: { en: 'Oil balance' },
  blemishes: { en: 'Blemishes' },
  lines_wrinkles: { en: 'Lines and wrinkles' },
};

export const MAP_DEFINITIONS = [
  {
    id: 'layerPore',
    domain: 'pores_blackheads',
    sourceField: 'texture_enhanced_pores',
    en: 'Enlarged Pore Map',
    overlayOpacity: 0.9,
  },
  {
    id: 'layerBlackhead',
    domain: 'pores_blackheads',
    sourceField: 'texture_enhanced_blackheads',
    en: 'Blackhead Map',
    overlayOpacity: 0.9,
  },
  {
    id: 'layerRedness',
    domain: 'sensitivity',
    sourceField: 'red_area',
    en: 'Redness Map',
    overlayBlendMode: 'multiply',
    overlayOpacity: 0.62,
  },
  {
    id: 'layerHydration',
    domain: 'hydration',
    sourceField: 'water_area',
    en: 'Dehydration Map',
    overlayBlendMode: 'multiply',
    overlayOpacity: 0.2,
  },
  {
    id: 'layerOil',
    domain: 'oil_balance',
    sourceField: 'texture_enhanced_oily_area',
    en: 'Oil Map',
    overlayBlendMode: 'multiply',
    overlayOpacity: 0.72,
  },
  {
    id: 'layerRoughness',
    domain: 'texture',
    sourceField: 'rough_area',
    en: 'Roughness Map',
    overlayBlendMode: 'multiply',
    overlayOpacity: 0.36,
  },
  {
    id: 'layerBlackheadPoreEnhanced',
    domain: 'pores_blackheads',
    sourceField: 'texture_enhanced_bw',
    en: 'Blackhead & Pore Enhanced',
    overlayOpacity: 0.86,
    // This API image is a cropped portrait detail (466×653), not aligned to
    // the full-face 1672×941 source photo. Keep it as a standalone map.
    baseCompatible: false,
    dimensionIds: ['texture', 'pores_blackheads'],
    aliases: ['layerBlemishes'],
  },
  {
    id: 'layerPigmentation',
    domain: 'pigmentation',
    sourceField: 'brown_area',
    en: 'Pigmentation Map',
    overlayBlendMode: 'multiply',
    overlayOpacity: 0.68,
  },
  {
    id: 'layerLines',
    domain: 'lines_wrinkles',
    sourceField: 'texture_enhanced_lines',
    en: 'Wrinkle & Fine Line Map',
    overlayOpacity: 0.86,
  },
];

const ROI_DEFINITIONS = [
  {
    id: 'redness-outlines',
    domain: 'sensitivity',
    color: ROI_COLORS.sensitivity,
    en: 'Redness Outlines',
    fields: ['sensitivity_mark'],
  },
  {
    id: 'pigmented-spots',
    domain: 'pigmentation',
    color: ROI_COLORS.pigmentation,
    en: 'Pigmented Spots',
    fields: ['brown_spot'],
  },
  {
    id: 'moles',
    domain: 'pigmentation',
    color: ROI_COLORS.pigmentation,
    en: 'Moles',
    fields: ['mole'],
  },
  {
    id: 'pigmentation-outlines',
    domain: 'pigmentation',
    color: ROI_COLORS.melanin,
    en: 'Pigmentation Outlines',
    fields: ['melanin_mark'],
  },
  {
    id: 'papules',
    domain: 'blemishes',
    color: ROI_COLORS.acne,
    en: 'Papules',
    fields: ['acne'],
  },
  {
    id: 'red-purple-acne-marks',
    domain: 'blemishes',
    color: ROI_COLORS.acne,
    en: 'Red-Purple Acne Marks',
    fields: ['acne_mark'],
  },
  {
    id: 'pustules',
    domain: 'blemishes',
    color: ROI_COLORS.acne,
    en: 'Pustules',
    fields: ['acne_pustule'],
  },
  {
    id: 'nodules',
    domain: 'blemishes',
    color: ROI_COLORS.acne,
    en: 'Nodules',
    fields: ['acne_nodule'],
  },
  {
    id: 'closed-comedones',
    domain: 'blemishes',
    color: ROI_COLORS.acne,
    en: 'Closed Comedones',
    fields: ['closed_comedones'],
  },
  {
    id: 'dark-circle-boxes',
    domain: 'eye_area',
    color: ROI_COLORS.eye,
    en: 'Dark Circle Boxes',
    fields: ['dark_circle_mark'],
  },
  {
    id: 'left-eye-bag-box',
    domain: 'eye_area',
    color: ROI_COLORS.eye,
    en: 'Left Eye Bag Box',
    fields: ['left_eye_pouch_rect'],
  },
  {
    id: 'right-eye-bag-box',
    domain: 'eye_area',
    color: ROI_COLORS.eye,
    en: 'Right Eye Bag Box',
    fields: ['right_eye_pouch_rect'],
  },
  {
    id: 'dark-circle-outlines',
    domain: 'eye_area',
    color: ROI_COLORS.eye,
    en: 'Dark Circle Outlines',
    fields: ['dark_circle_outline'],
  },
  {
    id: 'wrinkle-outlines',
    domain: 'lines_wrinkles',
    color: ROI_COLORS.wrinkles,
    en: 'Wrinkle Outlines',
    fields: ['wrinkle_mark'],
  },
  {
    id: 'apple-cheek-outlines',
    domain: 'lines_wrinkles',
    color: ROI_COLORS.contours,
    en: 'Apple Cheek Outlines',
    fields: ['cheekbone_mark'],
  },
];

const isObject = value => value && typeof value === 'object';

const humanizeSourceField = sourceField =>
  String(sourceField || '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, character => character.toUpperCase());

const dynamicLayerId = sourceField =>
  `layer${String(sourceField || 'map')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')}`;

// A local import must never cause the browser to fetch an arbitrary map URL.
// Accept inline raster data only, with or without a data URL prefix.

export const toImageSource = source => {
  const value =
    typeof source === 'string' ? source : (source?.data ?? source?.image ?? source?.src);
  if (typeof value !== 'string') return '';
  const bytes = value.trim().replace(/^data:image\/(?:jpeg|png|webp);base64,/i, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(bytes)) return '';
  if (bytes.startsWith('iVBORw0KGgo')) return `data:image/png;base64,${bytes}`;
  if (bytes.startsWith('/9j/')) return `data:image/jpeg;base64,${bytes}`;
  if (/^UklGR.{6}XRUJQ/.test(bytes)) return `data:image/webp;base64,${bytes}`;
  return '';
};

export const getVisualPayload = response => {
  const payload = response || {};
  const result = isObject(payload.result) ? payload.result : {};
  const left = isObject(payload.left_side_result) ? payload.left_side_result : {};
  const right = isObject(payload.right_side_result) ? payload.right_side_result : {};
  const maps = {
    ...(isObject(result.face_maps) ? result.face_maps : {}),
    ...(isObject(payload.face_maps) ? payload.face_maps : {}),
    ...(isObject(left.left_face_maps) ? left.left_face_maps : {}),
    ...(isObject(right.right_face_maps) ? right.right_face_maps : {}),
  };
  return {
    payload,
    result,
    left,
    right,
    maps: Object.fromEntries(
      Object.entries(maps).map(([key, value]) => [key, toImageSource(value)])
    ),
  };
};

const sideResult = (visual, angle) => {
  if (angle === 'left') return visual.left;
  if (angle === 'right') return visual.right;
  return visual.result;
};

const sideValue = (value, angle, field) => {
  if (value?.[field]) return value[field];
  if (angle === 'left') return value?.left_acne_info?.[field] || value?.left_melanin_info?.[field];
  if (angle === 'right')
    return value?.right_acne_info?.[field] || value?.right_melanin_info?.[field];
  return undefined;
};

const coordinateCount = value => {
  if (!value) return 0;
  if (typeof value === 'object' && Number.isFinite(value.count)) return Number(value.count);
  if (isRectangle(value)) return 1;
  if (Array.isArray(value)) {
    if (!value.length) return 0;
    if (value.every(item => Number.isFinite(item?.x) && Number.isFinite(item?.y))) return 1;
    return value.reduce((sum, item) => sum + coordinateCount(item), 0);
  }
  if (!isObject(value)) return 0;
  return Object.entries(value)
    .filter(([key]) => !['description', 'description_en', 'confidence'].includes(key))
    .reduce((sum, [, item]) => sum + coordinateCount(item), 0);
};

function isRectangle(value) {
  return Boolean(
    isObject(value) &&
      Number.isFinite(value.left) &&
      Number.isFinite(value.top) &&
      Number.isFinite(value.width) &&
      Number.isFinite(value.height) &&
      value.width > 0 &&
      value.height > 0
  );
}

const hasUsableGeometry = value => {
  if (!value) return false;
  if (isRectangle(value)) return true;
  if (Array.isArray(value)) {
    if (
      value.length >= 2 &&
      value.every(item => Number.isFinite(item?.x) && Number.isFinite(item?.y))
    ) {
      return true;
    }
    return value.some(hasUsableGeometry);
  }
  if (!isObject(value)) return false;
  return Object.entries(value)
    .filter(
      ([key]) => !['description', 'description_en', 'count', 'confidence', 'ratio'].includes(key)
    )
    .some(([, item]) => hasUsableGeometry(item));
};

const averageConfidence = values => {
  const confidence = values
    .flatMap(value => (Array.isArray(value?.confidence) ? value.confidence : [value?.confidence]))
    .map(Number)
    .filter(Number.isFinite);
  if (!confidence.length) return null;
  return confidence.reduce((sum, value) => sum + value, 0) / confidence.length;
};

const buildRoiLegend = visual => {
  const angles = ['front', 'left', 'right'];
  return ROI_DEFINITIONS.map(definition => {
    const angleItems = angles.map(angle => {
      const source = sideResult(visual, angle);
      const layers = definition.fields
        .map(field => {
          let value = sideValue(source, angle, field);
          if (field === 'jawline_mark') {
            value =
              source?.left_jawline_info?.left_jawline_mark ||
              source?.right_jawline_info?.right_jawline_mark;
          }
          return value
            ? {
                field,
                value,
              }
            : null;
        })
        .filter(Boolean);
      const count = layers.reduce((sum, layer) => sum + coordinateCount(layer.value), 0);
      return {
        angle,
        layers,
        count,
        available: layers.some(layer => hasUsableGeometry(layer.value)),
        confidence: averageConfidence(layers.map(layer => layer.value)),
      };
    });
    const availableAngles = angleItems.filter(item => item.available).map(item => item.angle);
    return {
      ...definition,
      label: definition.en,
      available: availableAngles.length > 0,
      availableAngles,
      count: angleItems.reduce((sum, item) => sum + item.count, 0),
      confidence: averageConfidence(
        angleItems.flatMap(item => item.layers.map(layer => layer.value))
      ),
      angles: Object.fromEntries(angleItems.map(item => [item.angle, item])),
    };
  });
};

const dimensionLabel = (dimensionId, fallback) => {
  const definition = MAP_DIMENSION_DEFINITIONS[dimensionId];
  if (!definition) return fallback;
  return definition.en;
};

const buildAnalysisViews = (maps, roiLegend) => {
  const mapBySourceField = Object.fromEntries(maps.map(map => [map.sourceField, map]));
  const roiById = Object.fromEntries(roiLegend.map(item => [item.id, item]));
  const knownSourceFields = new Set(MAP_DEFINITIONS.map(definition => definition.sourceField));
  const imageViews = MAP_DEFINITIONS.map(definition => {
    const map = mapBySourceField[definition.sourceField];
    const dimensions = definition.dimensionIds || [definition.domain];
    const dimensionId = dimensions[0];
    const label = definition.en;
    return {
      ...(map || {}),
      ...definition,
      id: definition.id,
      key: definition.id,
      kind: 'map',
      layerId: definition.id,
      label,
      title: label,
      image: map?.image || '',
      available: Boolean(map?.image),
      baseCompatible: definition.baseCompatible !== false,
      availableAngles: map?.image ? ['front'] : [],
      dimensionId,
      dimensionIds: dimensions,
      dimensionLabel: dimensionLabel(dimensionId, label),
    };
  });
  const dynamicImageViews = maps
    .filter(map => !knownSourceFields.has(map.sourceField))
    .map(map => ({
      ...map,
      id: map.id,
      key: map.id,
      kind: 'map',
      layerId: map.id,
      label: map.en,
      title: map.en,
      image: map.image,
      available: Boolean(map.image),
      // Unknown API layers are kept standalone until their canvas geometry is
      // described by the API; overlaying them could misregister the result.
      baseCompatible: false,
      availableAngles: map.image ? ['front'] : [],
      dimensionIds: [map.dimensionId || map.domain],
    }));
  const coordinateViews = ROI_DEFINITIONS.map(definition => {
    const roi = roiById[definition.id];
    const label = definition.en;
    return {
      ...definition,
      id: `roi:${definition.id}`,
      key: definition.id,
      kind: 'coordinates',
      layerId: null,
      sourceField: definition.fields[0],
      label,
      title: label,
      roiId: definition.id,
      roi,
      dimensionId: definition.domain,
      dimensionIds: [definition.domain],
      dimensionLabel: dimensionLabel(definition.domain, label),
      availableAngles: roi?.availableAngles || [],
      available: Boolean(roi?.available),
      aliases: definition.id === 'dark-circle-boxes' ? ['layerEye', 'roi:dark-circle-points'] : [],
    };
  });
  const acneSpotLabel = 'Acne & Spot Map';
  const acneSpotMap = {
    id: 'layerAcneSpot',
    key: 'layerAcneSpot',
    kind: 'map',
    domain: 'blemishes',
    dimensionId: 'blemishes',
    dimensionIds: ['blemishes'],
    dimensionLabel: dimensionLabel('blemishes', acneSpotLabel),
    sourceField: null,
    layerId: null,
    label: acneSpotLabel,
    title: acneSpotLabel,
    image: '',
    available: false,
    availableAngles: [],
  };
  return [...imageViews, ...dynamicImageViews, acneSpotMap, ...coordinateViews];
};

export const buildSkinEvidence = response => {
  const visual = getVisualPayload(response);
  const knownDefinitions = Object.fromEntries(
    MAP_DEFINITIONS.map(definition => [definition.sourceField, definition])
  );
  const maps = Object.entries(visual.maps)
    .filter(
      ([sourceField, image]) =>
        Boolean(image) &&
        !sourceField.includes('roi_outline_map') &&
        !sourceField.startsWith('left_') &&
        !sourceField.startsWith('right_')
    )
    .map(([sourceField, image]) => {
      const knownDefinition = knownDefinitions[sourceField];
      const definition = knownDefinition || {
        id: dynamicLayerId(sourceField),
        domain: `api:${sourceField}`,
        sourceField,
        en: humanizeSourceField(sourceField),
        overlayOpacity: 0.86,
      };
      const dimension = MAP_DIMENSION_DEFINITIONS[definition.domain] || {
        en: definition.en,
      };
      return {
        ...definition,
        dimensionId: definition.domain,
        dimensionLabel: dimension.en,
        label: definition.en,
        image,
        baseline: visual.maps.roi_outline_map || '',
        available: true,
      };
    });
  const roiLegend = buildRoiLegend(visual);
  return {
    maps,
    mapById: Object.fromEntries(maps.map(map => [map.id, map])),
    roiLegend,
    analysisViews: buildAnalysisViews(maps, roiLegend),
    mapsByAngle: {
      front: visual.maps.roi_outline_map || '',
      left: visual.maps.left_roi_outline_map || '',
      right: visual.maps.right_roi_outline_map || '',
    },
    visual,
  };
};

export const getRoiLayers = (item, angle = FRONT_ANGLE) => item?.angles?.[angle]?.layers || [];
