import React from 'react';
import Image from 'next/image';
import { brand } from '../config/brand';
import { formatReading, hasReading } from './report-localizer';
const SCORE_TONES = {
  mild: {
    card: 'border-emerald-200 hover:border-emerald-400',
    badge: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    dot: 'bg-emerald-500',
    accent: 'text-emerald-700',
    hover: 'group-hover:text-emerald-800',
    bar: 'bg-emerald-500',
    soft: 'bg-emerald-50/40 border-emerald-200/60',
  },
  moderate: {
    card: 'border-yellow-200 hover:border-yellow-400',
    badge: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    dot: 'bg-yellow-500',
    accent: 'text-yellow-700',
    hover: 'group-hover:text-yellow-800',
    bar: 'bg-yellow-500',
    soft: 'bg-yellow-50/40 border-yellow-200/60',
  },
  severe: {
    card: 'border-orange-200 hover:border-orange-400',
    badge: 'bg-orange-50 border-orange-200 text-orange-800',
    dot: 'bg-orange-500',
    accent: 'text-orange-700',
    hover: 'group-hover:text-orange-800',
    bar: 'bg-orange-500',
    soft: 'bg-orange-50/40 border-orange-200/60',
  },
  extreme: {
    card: 'border-red-200 hover:border-red-400',
    badge: 'bg-red-50 border-red-200 text-red-800',
    dot: 'bg-red-500',
    accent: 'text-red-700',
    hover: 'group-hover:text-red-800',
    bar: 'bg-red-500',
    soft: 'bg-red-50/40 border-red-200/60',
  },
  unavailable: {
    card: 'border-slate-200 hover:border-slate-300',
    badge: 'bg-slate-100 border-slate-200 text-slate-600',
    dot: 'bg-slate-400',
    accent: 'text-slate-600',
    hover: 'group-hover:text-slate-700',
    bar: 'bg-slate-400',
    soft: 'bg-slate-50/60 border-slate-200/60',
  },
};
const getScoreTone = score => {
  const value = Number(score);
  if (!hasReading(score)) return SCORE_TONES.unavailable;
  if (value < 40) return SCORE_TONES.extreme;
  if (value < 60) return SCORE_TONES.severe;
  if (value < 80) return SCORE_TONES.moderate;
  return SCORE_TONES.mild;
};
const evidenceActionFor = item =>
  `view-evidence${item?.evidence?.layer ? `:${item.evidence.layer}` : ''}`;
const evidenceLabelFor = item => item?.evidence?.label || 'View related evidence';
const ANALYSIS_MODULE_DESCRIPTIONS = {
  skinQuality: {
    en: 'Summarizes the current baseline from skin type, hydration and sebum distribution.',
  },
  skinTone: {
    en: 'Uses ITA skin-tone classification and HA hue to describe lightness and hue characteristics.',
  },
  roughness: {
    en: 'Combines pore counts, blackheads and roughness regions to describe surface texture.',
  },
  pigmentation: {
    en: 'Describes visible tone evenness using pigment coverage, concentration and visible marks.',
  },
  acne: {
    en: 'Shows the observed locations and counts of blemishes, pustules, nodules, comedones and marks for appearance reference.',
  },
  sensitivity: {
    en: 'Uses redness coverage and sensitivity intensity to describe visible sensitivity signals.',
  },
  aging: {
    en: 'Combines estimated skin age and regional fine-line or wrinkle counts.',
  },
  eye: {
    en: 'Shows dark-circle type and severity together with the eye-bag finding.',
  },
};
function ScoreDimensionDetailGrid({ snapshot }) {
  const dimensions = snapshot?.scoreDimensionCards || snapshot?.scoreDimensions || [];
  const noValue = snapshot?.copy?.qualityNoValue || 'No result';
  const dimensionGroups = [
    {
      id: 'barrier',
      number: '01',
      title: 'Barrier and oil',
      icon: 'health_and_safety',
      color: 'red',
      ids: ['sensitivity', 'oily_intensity', 'water', 'skin_type'],
    },
    {
      id: 'aging',
      number: '02',
      title: 'Pigmentation and aging',
      icon: 'timelapse',
      color: 'amber',
      ids: ['dark_circle', 'wrinkle', 'melanin'],
    },
    {
      id: 'texture',
      number: '03',
      title: 'Texture and pore care',
      icon: 'grain',
      color: 'emerald',
      ids: ['pores', 'blackhead', 'acne', 'rough'],
    },
  ];
  const dimensionById = new Map(dimensions.map(dimension => [dimension.id, dimension]));
  if (!dimensions.length) return null;
  return (
    <section className="space-y-4" id="domain-grid">
      <div className="flex flex-col justify-between gap-2 border-b border-outline-variant/30 pb-2 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2">
            <div className="h-6 w-2 rounded-full bg-stitch-primary" />
            <h2 className="font-headline-md text-lg text-on-background sm:text-headline-md">
              {'Overview of 11 base scores'}
            </h2>
          </div>
          <p className="mt-1 text-sm text-on-surface-variant">
            {
              'Scores are grouped by skin concern and ordered from more to less severe; lower scores indicate greater concern.'
            }
          </p>
        </div>
      </div>
      <div className="space-y-8">
        {dimensionGroups.map(group => {
          const groupedDimensions = group.ids
            .map(id => dimensionById.get(id))
            .filter(Boolean)
            .sort((left, right) => {
              const leftScore = Number(left.score);
              const rightScore = Number(right.score);
              const leftHasScore =
                left.score !== null &&
                left.score !== undefined &&
                left.score !== '' &&
                Number.isFinite(leftScore);
              const rightHasScore =
                right.score !== null &&
                right.score !== undefined &&
                right.score !== '' &&
                Number.isFinite(rightScore);
              if (!leftHasScore) return rightHasScore ? 1 : 0;
              if (!rightHasScore) return -1;
              return leftScore - rightScore;
            });
          if (!groupedDimensions.length) return null;
          const groupTone =
            group.color === 'red'
              ? 'bg-red-100 text-red-800'
              : group.color === 'amber'
                ? 'bg-amber-100 text-amber-900'
                : 'bg-emerald-100 text-emerald-900';
          const groupIconTone =
            group.color === 'red'
              ? 'text-red-600'
              : group.color === 'amber'
                ? 'text-amber-600'
                : 'text-emerald-600';
          return (
            <section key={group.id} aria-label={group.title} className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-bold tracking-[0.14em] ${groupTone}`}
                >
                  {`GROUP ${group.number}`}
                </span>
                <span
                  className={`material-symbols-outlined text-[22px] ${groupIconTone}`}
                  aria-hidden="true"
                  data-icon={group.icon}
                >
                  {group.icon}
                </span>
                <h3 className="text-base font-semibold text-on-surface sm:text-lg">
                  {group.title}
                </h3>
                <span className="text-sm text-slate-500">
                  {groupedDimensions.length}
                  {' items'}
                </span>
              </div>
              <div
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                style={{
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 15rem), 1fr))',
                }}
              >
                {groupedDimensions.map(dimension => {
                  const tone = getScoreTone(dimension.score);
                  const hasScore =
                    dimension.score !== null &&
                    dimension.score !== undefined &&
                    dimension.score !== '' &&
                    Number.isFinite(Number(dimension.score));
                  const iconById = {
                    sensitivity: 'warning',
                    oily_intensity: 'water_drop',
                    water: 'opacity',
                    skin_type: 'layers',
                    dark_circle: 'visibility',
                    wrinkle: 'gesture',
                    melanin: 'blur_on',
                    pores: 'grain',
                    blackhead: 'radio_button_checked',
                    acne: 'flare',
                    rough: 'texture',
                  };
                  return (
                    <article
                      className={`flex min-h-44 flex-col justify-between rounded-[22px] border-2 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] ${tone.card}`}
                      key={dimension.id}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl border ${tone.soft} ${tone.accent}`}
                            aria-hidden="true"
                          >
                            <span
                              className="material-symbols-outlined text-[25px]"
                              data-icon={iconById[dimension.id] || 'circle'}
                            >
                              {iconById[dimension.id] || 'circle'}
                            </span>
                          </span>
                          <h4 className="text-lg font-semibold text-on-surface [overflow-wrap:anywhere]">
                            {dimension.name}
                          </h4>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${tone.badge}`}
                        >
                          {hasScore
                            ? dimension.status
                            : dimension.available
                              ? snapshot?.copy?.dataReturned || 'Analysis complete'
                              : noValue}
                        </span>
                      </div>
                      <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-3">
                        <span className="pb-1 text-sm text-slate-500">{'Score'}</span>
                        <span
                          className={`font-mono text-4xl font-bold leading-none ${tone.accent}`}
                        >
                          {formatReading(dimension.score)}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
const ANALYSIS_MODULE_PRESENTATION = {
  skinQuality: {
    ordinal: '01',
    icon: 'opacity',
    en: 'Skin, oil and hydration',
  },
  skinTone: {
    ordinal: '02',
    icon: 'palette',
    en: 'Skin tone and hue',
  },
  roughness: {
    ordinal: '03',
    icon: 'texture',
    en: 'Pores, blackheads and texture',
  },
  pigmentation: {
    ordinal: '04',
    icon: 'blur_on',
    en: 'Pigmentation and visible spots',
  },
  acne: {
    ordinal: '05',
    icon: 'coronavirus',
    en: 'Blemishes and acne-like features',
  },
  sensitivity: {
    ordinal: '06',
    icon: 'sensors',
    en: 'Redness and sensitivity signals',
  },
  aging: {
    ordinal: '07',
    icon: 'analytics',
    en: 'Fine lines and wrinkles',
    wide: true,
  },
  eye: {
    ordinal: '08',
    icon: 'visibility',
    en: 'Eye-area analysis',
    wide: true,
  },
};
const analysisModuleName = module => {
  const presentation = ANALYSIS_MODULE_PRESENTATION[module.id];
  return presentation ? presentation.en : module.name;
};
const ANALYSIS_SECTION_ICONS = {
  'skin-type': 'face_3',
  'oil-distribution': 'opacity',
  hydration: 'water_drop',
  'tone-classification': 'palette',
  'hue-classification': 'contrast',
  'pore-counts': 'grid_view',
  blackheads: 'grain',
  roughness: 'texture',
  'pigment-coverage': 'blur_on',
  'visible-marks': 'receipt_long',
  'pigment-location': 'location_searching',
  'acne-types': 'coronavirus',
  'acne-location': 'my_location',
  'sensitivity-signal': 'sensors',
  'sensitivity-location': 'emergency_heat',
  'skin-age': 'calendar_month',
  'wrinkle-presence': 'analytics',
  'wrinkle-counts': 'format_list_numbered',
  'wrinkle-texture': 'table_chart',
  'dark-circle-overview': 'visibility',
  'dark-circle-regions': 'compare_arrows',
  'eye-bags': 'remove_red_eye',
};
const TILE_SECTION_IDS = new Set([
  'oil-distribution',
  'pore-counts',
  'visible-marks',
  'acne-types',
  'wrinkle-presence',
  'wrinkle-counts',
]);
const PANEL_SECTION_IDS = new Set([
  'blackheads',
  'pigment-location',
  'acne-location',
  'sensitivity-location',
]);
const MODULE_TYPOGRAPHY = {
  sectionTitle: 'text-sm font-semibold text-on-surface',
  metricLabel: 'text-xs font-medium text-on-surface-variant',
  compactValue: 'font-mono text-lg font-bold',
  primaryValue: 'font-mono text-2xl font-bold leading-none tracking-tight',
  badge: 'text-xs font-semibold',
};
const splitModuleValue = value =>
  String(value || '')
    .split(' · ')
    .map(item => item.trim())
    .filter(Boolean);
function ModuleSectionHeading({ section }) {
  return (
    <div className="mb-2 flex items-center gap-1.5">
      <span
        className="material-symbols-outlined text-[16px] text-primary"
        data-icon={ANALYSIS_SECTION_ICONS[section.id] || 'data_usage'}
      >
        {ANALYSIS_SECTION_ICONS[section.id] || 'data_usage'}
      </span>
      <h4 className={MODULE_TYPOGRAPHY.sectionTitle}>{section.title}</h4>
    </div>
  );
}
function ModuleMetricTile({ row, emphasis = false }) {
  const parts = splitModuleValue(row.value);
  return (
    <div className="min-w-0 rounded border border-outline-variant/40 bg-surface-container-low p-2">
      <span className={`block truncate ${MODULE_TYPOGRAPHY.metricLabel}`}>{row.label}</span>
      <span
        className={`mt-0.5 block truncate ${MODULE_TYPOGRAPHY.compactValue} ${emphasis ? 'text-primary' : 'text-on-surface'}`}
      >
        {parts[0] || row.value}
      </span>
      {parts.slice(1).map((part, index) => (
        <span
          className={`mt-0.5 block truncate text-xs ${index === 0 ? 'text-stitch-primary' : 'text-on-surface-variant'}`}
          key={`${row.label}-${part}`}
        >
          {part}
        </span>
      ))}
      {row.note ? (
        <span className="mt-0.5 block truncate text-xs text-on-surface-variant">{row.note}</span>
      ) : null}
    </div>
  );
}
function ModuleMetricRows({ rows, compact = false }) {
  return (
    <div className="space-y-2">
      {rows.map(row => (
        <div
          className={`flex items-start justify-between gap-3 rounded border border-outline-variant/30 bg-surface-container-lowest ${compact ? 'px-3 py-2' : 'px-3 py-2'} text-xs`}
          key={row.label}
        >
          <span className="min-w-0 text-on-surface-variant">{row.label}</span>
          <span className="max-w-[70%] text-right font-semibold leading-5 text-on-surface">
            {row.value}
            {row.note ? (
              <span className="ml-1.5 rounded-full border border-outline-variant/60 bg-surface-container-low px-1.5 py-0.5 text-xs font-medium text-on-surface-variant">
                {row.note}
              </span>
            ) : null}
          </span>
        </div>
      ))}
    </div>
  );
}
function SkinTypeModuleSection({ section }) {
  const [typeRow, confidenceRow, ...confidenceRows] = section.rows || [];
  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <ModuleSectionHeading section={section} />
        {typeRow ? (
          <span className="rounded bg-primary/10 px-2 py-0.5 font-title-sm text-title-sm text-primary">
            {typeRow.value}
            {confidenceRow ? ` (${confidenceRow.value})` : ''}
          </span>
        ) : null}
      </div>
      {confidenceRows.length ? (
        <div className="grid grid-cols-2 gap-2 rounded-lg border border-outline-variant/50 bg-surface-container-low p-3 sm:grid-cols-4">
          {confidenceRows.map((row, index) => (
            <div
              className={`rounded bg-surface-container-lowest p-1.5 text-center ${index === 0 ? 'border border-primary/20' : ''}`}
              key={row.label}
            >
              <span className="block truncate font-label-sm text-label-sm text-on-surface-variant">
                {row.label}
              </span>
              <span
                className={`font-title-sm text-title-sm font-bold ${index === 0 ? 'text-primary' : 'text-on-surface'}`}
              >
                {row.value}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <ModuleMetricRows rows={section.rows || []} />
      )}
    </div>
  );
}
function SkinQualityModuleBody({ module, detailSections, snapshot, onAction }) {
  const sectionById = Object.fromEntries(detailSections.map(section => [section.id, section]));
  const skinType = sectionById['skin-type']?.rows?.[0];
  const oilRows = sectionById['oil-distribution']?.rows || [];
  const waterRows = sectionById.hydration?.rows || [];
  const oilyScore = module.scoreRefs?.find(ref => ref.id === 'oily_intensity');
  const waterScore = module.scoreRefs?.find(ref => ref.id === 'water');
  const scoreDimensions = snapshot?.scoreDimensions || [];
  const scoreStatusFor = ref =>
    scoreDimensions.find(dimension => dimension.id === ref?.id)?.status || null;
  const oilStatus = scoreStatusFor(oilyScore);
  const waterStatus = scoreStatusFor(waterScore);

  const oilRegionLabels = {
    T: 'T-zone',
    L: 'Left cheek',
    R: 'Right cheek',
    C: 'Chin',
    F: 'Full face',
  };
  const degreeTone = value => {
    if (/Extreme|Severe/i.test(value || '')) return 'border-red-200 bg-red-50 text-red-700';
    if (/Moderate/i.test(value || '')) return 'border-amber-200 bg-amber-50 text-amber-800';
    if (/Mild/i.test(value || '')) return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    if (/None|No signal/i.test(value || '')) return 'border-teal-200 bg-teal-50 text-teal-800';
    return 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
  };
  return (
    <div className="space-y-5">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200/70 bg-teal-50/30 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-lg text-primary" data-icon="face_3">
            face_3
          </span>
          <h4 className="text-sm font-semibold text-on-surface">{'Baseline skin type'}</h4>
        </div>
        {skinType?.value ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {skinType.value}
          </span>
        ) : (
          <span className="text-xs text-on-surface-variant">
            {'Skin-type classification unavailable'}
          </span>
        )}
      </section>

      <section>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              className="material-symbols-outlined text-lg text-amber-600"
              data-icon="water_drop"
            >
              water_drop
            </span>
            <h4 className="text-sm font-semibold text-on-surface">{'Oil distribution'}</h4>
            <a
              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-teal-200/80 bg-white px-2 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
              href="#maps"
              onClick={event => onAction?.('view-evidence:layerOil', event)}
            >
              {'View oil map'}
              <span
                className="material-symbols-outlined text-sm"
                aria-hidden="true"
                data-icon="arrow_forward"
              >
                {'arrow_forward'}
              </span>
            </a>
          </div>
          {oilyScore?.score?.value !== null && oilyScore?.score?.value !== undefined ? (
            <span
              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${degreeTone(oilStatus)}`}
            >
              {'Oiliness score'}
              <strong className="font-mono text-sm">{oilyScore.score.value}</strong>
              {oilStatus ? (
                <span className="rounded border border-current/20 bg-white/70 px-1.5 py-0.5 text-xs font-semibold">
                  {oilStatus}
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
        {oilRows.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
            {oilRows.map(row => {
              const values = splitModuleValue(row.value);
              const regionKey = row.label.includes('T-zone')
                ? 'T'
                : row.label.includes('Left cheek')
                  ? 'L'
                  : row.label.includes('Right cheek')
                    ? 'R'
                    : row.label.includes('Chin')
                      ? 'C'
                      : 'F';
              const degree = values[1] || '';
              return (
                <div
                  className={`min-w-0 rounded-xl border px-3 py-3 ${degreeTone(degree)}`}
                  key={row.label}
                >
                  <div className="flex flex-wrap items-start justify-between gap-1.5 [overflow-wrap:anywhere]">
                    <span className="text-xs font-medium text-on-surface-variant">
                      {oilRegionLabels[regionKey]}
                    </span>
                    {degree ? (
                      <span className="max-w-full rounded border border-current/20 bg-white/70 px-1.5 py-0.5 text-xs font-semibold">
                        {degree}
                      </span>
                    ) : null}
                  </div>
                  <strong
                    className={`mt-2 block ${MODULE_TYPOGRAPHY.primaryValue} text-on-surface`}
                  >
                    {values[0] || '—'}
                  </strong>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-outline-variant px-3 py-4 text-sm text-on-surface-variant">
            {'Oil distribution unavailable'}
          </p>
        )}
      </section>

      <section>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span
              className="material-symbols-outlined text-lg text-teal-600"
              data-icon="water_drop"
            >
              water_drop
            </span>
            <h4 className="text-sm font-semibold text-on-surface">{'Hydration'}</h4>
            <a
              className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-teal-200/80 bg-white px-2 py-1 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 hover:text-teal-900"
              href="#maps"
              onClick={event => onAction?.('view-evidence:layerHydration', event)}
            >
              {'View hydration map'}
              <span
                className="material-symbols-outlined text-sm"
                aria-hidden="true"
                data-icon="arrow_forward"
              >
                {'arrow_forward'}
              </span>
            </a>
          </div>
          {waterRows[0]?.value ? (
            <span
              className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${degreeTone(waterStatus)}`}
            >
              {'Dehydration signal'}
              <strong className="font-mono text-sm">
                {waterRows[0].value.replace(/\s*\/\s*100$/, '')}
              </strong>
              {waterStatus ? (
                <span className="rounded border border-current/20 bg-white/70 px-1.5 py-0.5 text-xs font-semibold">
                  {waterStatus}
                </span>
              ) : null}
            </span>
          ) : null}
        </div>
        {waterRows.length > 1 ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {waterRows.slice(1).map(row => {
              const isFullFace = row.label === 'Dehydrated area';
              const tone = isFullFace
                ? waterStatus
                  ? degreeTone(waterStatus)
                  : 'border-outline-variant/40 bg-surface-container-lowest text-on-surface'
                : 'border-outline-variant/40 bg-surface-container-lowest text-on-surface';
              return (
                <div className={`min-w-0 rounded-xl border px-3 py-3 ${tone}`} key={row.label}>
                  <span className="block text-xs font-medium text-on-surface-variant [overflow-wrap:anywhere]">
                    {isFullFace ? 'Full-face dehydrated area' : row.label}
                  </span>
                  <strong className={`mt-2 block ${MODULE_TYPOGRAPHY.primaryValue}`}>
                    {row.value}
                  </strong>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-outline-variant px-3 py-4 text-sm text-on-surface-variant">
            {'Hydration information unavailable'}
          </p>
        )}
      </section>
    </div>
  );
}
function SkinToneModuleBody({ module, detailSections }) {
  const sections = Object.fromEntries(detailSections.map(section => [section.id, section]));
  const rawTone = module.raw?.skintone_ita || {};
  const rawHue = module.raw?.skin_hue_ha || {};
  const toneRows = sections['tone-classification']?.rows || [];
  const hueRows = sections['hue-classification']?.rows || [];
  const toneLabel = toneRows[0]?.value || null;
  const hueLabel = hueRows[0]?.value || null;
  const ita =
    rawTone.ITA != null && rawTone.ITA !== '' && Number.isFinite(Number(rawTone.ITA))
      ? Number(rawTone.ITA)
      : null;
  const ha =
    rawHue.HA != null && rawHue.HA !== '' && Number.isFinite(Number(rawHue.HA))
      ? Number(rawHue.HA)
      : null;
  const tonePalette = code => {
    const tones = {
      0: 'border-sky-200 bg-sky-50 text-sky-800',
      1: 'border-cyan-200 bg-cyan-50 text-cyan-800',
      2: 'border-teal-200 bg-teal-50 text-teal-800',
      3: 'border-amber-200 bg-amber-50 text-amber-900',
      4: 'border-orange-200 bg-orange-50 text-orange-900',
      5: 'border-slate-700 bg-slate-800 text-white',
      6: 'border-outline-variant bg-surface-container-low text-on-surface-variant',
    };
    return (
      tones[code] || 'border-outline-variant/60 bg-surface-container-low text-on-surface-variant'
    );
  };
  const huePalette = code => {
    const tones = {
      0: 'border-amber-200 bg-amber-50 text-amber-900',
      1: 'border-teal-200 bg-teal-50 text-teal-800',
      2: 'border-rose-200 bg-rose-50 text-rose-800',
      3: 'border-outline-variant bg-surface-container-low text-on-surface-variant',
    };
    return (
      tones[code] || 'border-outline-variant/60 bg-surface-container-low text-on-surface-variant'
    );
  };
  const anglePosition = (value, min, max, reverse = false) => {
    if (value === null) return null;
    const normalized = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
    return reverse ? 100 - normalized : normalized;
  };
  const angleLabel = value => (value === null ? '—' : `${value.toFixed(1)}°`);
  const itAStops = [60, 40, 20, -10];
  const haStops = [40, 52, 58, 65, 75];
  const missingText = 'This result is unavailable';
  const renderParameterCard = ({
    ordinal,
    title,
    subtitle,
    value,
    classification,
    classificationCode,
    palette,
    position,
    min,
    max,
    reverse = false,
    stops,
    gradient,
    explanation,
  }) => (
    <section className="min-w-0 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ordinal === 'A' ? 'bg-teal-50 text-teal-700' : 'bg-rose-50 text-rose-700'}`}
          >
            <span
              className="material-symbols-outlined text-xl"
              data-icon={ordinal === 'A' ? 'light_mode' : 'tonality'}
            >
              {ordinal === 'A' ? 'light_mode' : 'tonality'}
            </span>
          </span>
          <div className="min-w-0">
            <span className="block text-xs font-bold tracking-[0.14em] text-on-surface-variant/70">
              PARAMETER {ordinal}
            </span>
            <h4 className="mt-0.5 text-base font-semibold text-on-surface">{title}</h4>
          </div>
        </div>
        {classification ? (
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${palette(classificationCode)}`}
          >
            <span className="h-2 w-2 rounded-full bg-current opacity-80" />
            {classification}
          </span>
        ) : null}
      </div>

      {value === null ? (
        <div className="mt-6 rounded-lg border border-dashed border-outline-variant px-3 py-5 text-sm text-on-surface-variant">
          {missingText}
        </div>
      ) : (
        <>
          <div className="mt-6">
            <span className="text-sm font-medium text-on-surface-variant">{subtitle}</span>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <strong className="font-mono text-4xl font-bold tracking-tight text-on-surface sm:text-5xl">
                {angleLabel(value)}
              </strong>
              <span className="text-xs text-on-surface-variant">
                {ordinal === 'A' ? 'ITA · Individual Typology Angle' : 'HA · Hue Angle'}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <div
              aria-label={`${subtitle}: ${angleLabel(value)}`}
              className="relative h-3 rounded-full border border-outline-variant/50 shadow-inner"
              role="img"
              style={{
                background: gradient,
              }}
            >
              {stops.map(stop => {
                const tickPosition = anglePosition(stop, min, max, reverse);
                return (
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 h-4 w-px -translate-y-1/2 bg-white/90 shadow-[0_0_1px_rgba(15,23,42,0.65)]"
                    key={`${ordinal}-${stop}`}
                    style={{
                      left: `${tickPosition}%`,
                    }}
                  />
                );
              })}
              {position !== null ? (
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-[0_1px_5px_rgba(15,23,42,0.35)] ring-2 ${ordinal === 'A' ? 'bg-slate-800 ring-slate-300' : 'bg-rose-600 ring-rose-300'}`}
                  style={{
                    left: `${position}%`,
                  }}
                />
              ) : null}
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-medium text-on-surface-variant">
              <span>{reverse ? `${max}°` : `${min}°`}</span>
              <span className="rounded-full bg-surface-container-low px-2 py-0.5 font-semibold text-on-surface">
                {classification ? `${angleLabel(value)} · ${classification}` : angleLabel(value)}
              </span>
              <span>{reverse ? `${min}°` : `${max}°`}</span>
            </div>
          </div>

          <div className="mt-5 flex min-h-[84px] items-start gap-2.5 rounded-xl border border-outline-variant/30 bg-surface-container-low px-3.5 py-3 text-sm leading-6 text-on-surface-variant">
            <span
              className="material-symbols-outlined mt-0.5 shrink-0 text-lg text-primary"
              data-icon="info"
            >
              info
            </span>
            <p>{explanation}</p>
          </div>
        </>
      )}
    </section>
  );
  const toneExplanation =
    'ITA is a standard skin-tone classification based on Lab color attributes and is sensitive to lighting. Use flash for a clear, high-resolution face photo; natural or dim light may produce inaccurate or abnormal values.';
  const hueExplanation =
    'HA is a standard hue classification based on Lab color attributes and is sensitive to lighting. Use flash for a clear, high-resolution face photo; natural or dim light may produce inaccurate or abnormal values.';
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
      {renderParameterCard({
        ordinal: 'A',
        title: 'Skin-tone classification',
        subtitle: 'ITA angle',
        value: ita,
        classification: toneLabel,
        classificationCode: rawTone.skintone,
        palette: tonePalette,
        position: anglePosition(ita, -10, 60, true),
        min: -10,
        max: 60,
        reverse: true,
        stops: itAStops,
        gradient:
          'linear-gradient(90deg, #f5e8dc 0%, #e9ccb4 28%, #c89470 58%, #83543e 82%, #33251f 100%)',
        explanation: toneExplanation,
      })}
      {renderParameterCard({
        ordinal: 'B',
        title: 'Skin hue',
        subtitle: 'HA angle',
        value: ha,
        classification: hueLabel,
        classificationCode: rawHue.skin_hue,
        palette: huePalette,
        position: anglePosition(ha, 40, 75),
        min: 40,
        max: 75,
        stops: haStops,
        gradient: 'linear-gradient(90deg, #d84a35 0%, #e88d39 45%, #e5bd31 72%, #c5aa28 100%)',
        explanation: hueExplanation,
      })}
    </div>
  );
}
function RoughnessModuleBody({ module, onAction }) {
  const raw = module.raw || {};
  const poreMetrics = module.metrics?.pores || {};
  const rough = raw.rough || {};
  const scoreFor = id => module.scoreRefs?.find(ref => ref.id === id)?.score?.value ?? null;
  const blackheadScore = scoreFor('blackhead');
  const poreScore = scoreFor('pores');
  const roughScore = scoreFor('rough');
  const numberText = value => {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${number}` : `${value}`;
  };
  const scoreText = value => (value === null ? '—' : `${Math.round(value)}`);
  const scoreStatus = value => {
    if (value === null) return null;
    if (value >= 80) return 'Good';
    if (value >= 70) return 'Mild';
    if (value >= 50) return 'Moderate';
    return 'Severe';
  };
  const statusTone = status => {
    if (!status)
      return 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
    if (/good|normal|none|mild/i.test(status)) return 'border-teal-200 bg-teal-50 text-teal-800';
    if (/moderate/i.test(status)) return 'border-amber-200 bg-amber-50 text-amber-900';
    if (/severe|extreme/i.test(status)) return 'border-rose-200 bg-rose-50 text-rose-800';
    return 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
  };
  const regionBorder = status => {
    if (/good|normal|none|mild/i.test(status || '')) return 'border-emerald-200';
    if (/moderate/i.test(status || '')) return 'border-amber-300';
    if (/severe|extreme/i.test(status || '')) return 'border-rose-300';
    return 'border-outline-variant/40';
  };
  const scoreAccent = status => {
    if (/good|normal|none|mild/i.test(status || '')) return 'text-teal-700';
    if (/moderate/i.test(status || '')) return 'text-amber-700';
    if (/severe|extreme/i.test(status || '')) return 'text-rose-700';
    return 'text-on-surface';
  };
  const badge = status =>
    status ? (
      <span
        className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${statusTone(status)}`}
      >
        {status}
      </span>
    ) : null;
  const blackheadSeverity =
    ['None', 'Mild', 'Moderate', 'Severe'][raw.blackhead?.value] ||
    raw.blackhead?.score_level_en ||
    '—';
  const blackheadCount = raw.blackhead_count ?? raw.blackhead?.detected_count;
  const poreRegions = [
    {
      key: 'pores_forehead',
      label: 'Forehead',
      count: raw.enlarged_pore_count?.forehead_count,
      metric: poreMetrics.forehead,
    },
    {
      key: 'pores_left_cheek',
      label: 'Left cheek',
      count: raw.enlarged_pore_count?.left_cheek_count,
      metric: poreMetrics.leftCheek,
    },
    {
      key: 'pores_right_cheek',
      label: 'Right cheek',
      count: raw.enlarged_pore_count?.right_cheek_count,
      metric: poreMetrics.rightCheek,
    },
    {
      key: 'pores_jaw',
      label: 'Chin',
      count: raw.enlarged_pore_count?.chin_count,
      metric: poreMetrics.jaw,
    },
  ];
  const roughRegions = [
    {
      label: 'Full face',
      value: rough.rough_area,
      data: rough,
    },
    {
      label: 'Forehead',
      value: rough.rough_forehead?.area,
      data: rough.rough_forehead,
    },
    {
      label: 'Left cheek',
      value: rough.rough_leftcheek?.area,
      data: rough.rough_leftcheek,
    },
    {
      label: 'Right cheek',
      value: rough.rough_rightcheek?.area,
      data: rough.rough_rightcheek,
    },
    {
      label: 'Chin',
      value: rough.rough_jaw?.area,
      data: rough.rough_jaw,
    },
  ];
  const percentText = value => {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${(number * 100).toFixed(1).replace(/\.0$/, '')}%` : '—';
  };
  const sectionCard = (title, icon, trailing, children) => (
    <section className="rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 border-b border-outline-variant/30 pb-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <span className="material-symbols-outlined text-lg" data-icon={icon}>
              {icon}
            </span>
          </span>
          <h4 className="text-sm font-semibold text-on-surface">{title}</h4>
        </div>
        {trailing}
      </div>
      {children}
    </section>
  );
  const mapLink = (layer, text) => (
    <a
      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-900"
      href="#maps"
      onClick={event => onAction?.(`view-evidence:${layer}`, event)}
    >
      {text}
      <span className="material-symbols-outlined text-base" data-icon="arrow_forward">
        arrow_forward
      </span>
    </a>
  );
  return (
    <div className="space-y-3">
      {sectionCard(
        'Blackhead analysis',
        'grain',
        mapLink('layerBlackhead', 'View blackhead map'),
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {[
            {
              title: 'Blackhead score',
              value: scoreText(blackheadScore),
              status: scoreStatus(blackheadScore),
            },
            {
              title: 'Severity level',
              value: blackheadSeverity || '—',
              status: blackheadSeverity || null,
            },
            {
              title: 'Detected blackheads',
              value:
                blackheadCount === null || blackheadCount === undefined
                  ? '—'
                  : `${numberText(blackheadCount)}${''}`,
              status: null,
            },
          ].map(item => (
            <div
              className="min-w-0 rounded-lg border border-outline-variant/40 bg-surface-container-low px-3 py-2.5"
              key={item.title}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`truncate ${MODULE_TYPOGRAPHY.metricLabel}`}>{item.title}</span>
                {item.status ? badge(item.status) : null}
              </div>
              <strong className={`mt-2 block ${MODULE_TYPOGRAPHY.primaryValue} text-on-surface`}>
                {item.value}
              </strong>
            </div>
          ))}
        </div>
      )}

      {sectionCard(
        'Pore analysis',
        'blur_on',
        <span className="flex flex-wrap items-center justify-end gap-3">
          {poreScore === null ? null : (
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${statusTone(scoreStatus(poreScore))}`}
            >
              {'Pore score:'}
              <strong className="font-mono text-sm">{scoreText(poreScore)}</strong>
              {badge(scoreStatus(poreScore))}
            </span>
          )}
          {mapLink('layerPore', 'View pore map')}
        </span>,
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {poreRegions.map(region => {
            const data = raw[region.key] || {};
            const metricStatus = region.metric?.severity?.label;
            const status = data.score_level_en || null;
            const displayStatus = status || metricStatus || null;
            const regionalScore =
              region.metric?.score?.value ?? (data.score == null ? null : Number(data.score));
            return (
              <div
                className={`min-w-0 rounded-xl border bg-white p-3 ${regionBorder(displayStatus)}`}
                key={region.key}
              >
                <div className="flex items-center justify-between gap-2">
                  <h5 className={MODULE_TYPOGRAPHY.metricLabel}>{region.label}</h5>
                  {badge(displayStatus)}
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">{'Pore score'}</span>
                    <strong className="font-mono text-sm text-on-surface">
                      {numberText(regionalScore)}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-on-surface-variant">{'Enlarged pores'}</span>
                    <strong className={`font-mono text-sm ${scoreAccent(displayStatus)}`}>
                      {numberText(region.count)}
                    </strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {sectionCard(
        'Roughness and area coverage',
        'texture',
        roughScore === null ? null : (
          <span
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${statusTone(scoreStatus(roughScore))}`}
          >
            {'Roughness score'}
            <strong className="font-mono text-base">{scoreText(roughScore)}</strong>
            {badge(scoreStatus(roughScore))}
          </span>
        ),
        <>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            {roughRegions.map((region, index) => (
              <div
                className={`min-w-0 rounded-xl border bg-white p-3 ${regionBorder(region.data?.score_level_en)} ${index === 0 ? 'bg-teal-50/40' : ''}`}
                key={region.label}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="block truncate text-xs font-semibold text-on-surface">
                    {region.label}
                  </span>
                  {badge(region.data?.score_level_en || 'Coverage')}
                </div>
                <strong
                  className={`mt-2 block ${MODULE_TYPOGRAPHY.primaryValue} ${scoreAccent(region.data?.score_level_en)}`}
                >
                  {percentText(region.value)}
                </strong>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function PigmentationModuleBody({ module, onAction }) {
  const raw = module.raw || {};
  const melanin = raw.melanin || {};
  const melaninMetric = module.metrics?.pigmentation;
  const score =
    melaninMetric?.score?.value ??
    module.scoreRefs?.find(ref => ref.id === 'melanin')?.score?.value ??
    null;
  const scoreStatus =
    score === null
      ? null
      : score >= 80
        ? 'Good'
        : score >= 70
          ? 'Mild'
          : score >= 50
            ? 'Moderate'
            : 'Severe';
  const statusTone = status => {
    if (/good|normal|none|mild/i.test(status || ''))
      return 'border-teal-200 bg-teal-50 text-teal-800';
    if (/moderate/i.test(status || '')) return 'border-amber-200 bg-amber-50 text-amber-900';
    if (/severe|extreme/i.test(status || '')) return 'border-rose-200 bg-rose-50 text-rose-800';
    return 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
  };
  const badge = text =>
    text ? (
      <span
        className={`shrink-0 rounded-full border px-2 py-0.5 ${MODULE_TYPOGRAPHY.badge} ${statusTone(text)}`}
      >
        {text}
      </span>
    ) : null;
  const percentText = value => {
    if (value === null || value === undefined || value === '') return '—';
    const number = Number(value);
    return Number.isFinite(number) ? `${(number * 100).toFixed(1).replace(/\.0$/, '')}%` : '—';
  };
  const scoreText = value => (value === null ? '—' : `${Math.round(value)}`);
  const mapLink = (text, layer = 'layerPigmentation') => (
    <a
      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-900"
      href="#maps"
      onClick={event => onAction?.(`view-evidence:${layer}`, event)}
    >
      {text}
      <span className="material-symbols-outlined text-base" data-icon="arrow_forward">
        arrow_forward
      </span>
    </a>
  );
  const areaCards = [
    {
      key: 'full',
      label: 'Full face',
      value: melanin.brown_area,
    },
    {
      key: 'forehead',
      label: 'Forehead',
      value: melanin.brown_forehead,
    },
    {
      key: 'left-cheek',
      label: 'Left cheek',
      value: melanin.brown_leftcheek,
    },
    {
      key: 'right-cheek',
      label: 'Right cheek',
      value: melanin.brown_rightcheek,
    },
  ];
  const visibleItems = [
    ['brown_spot', 'Spots'],
    ['mole', 'Moles'],
    ['freckle', 'Freckles'],
    ['melasma', 'Melasma'],
  ].map(([key, title]) => {
    const item = raw[key] || {};
    const hasCount = item.count !== null && item.count !== undefined;
    const count = hasCount ? Number(item.count) : null;
    const detected = hasCount
      ? count > 0
      : item.value === 1
        ? true
        : item.value === 0
          ? false
          : null;
    const status = detected === null ? 'Unavailable' : detected ? 'Detected' : 'Not seen';
    const value = hasCount
      ? Number.isFinite(count)
        ? `${count}`
        : '—'
      : detected === null
        ? '—'
        : detected
          ? 'Detected'
          : '0';
    return {
      key,
      title,
      status,
      value,
      detected,
    };
  });
  const sectionPanel = (title, icon, trailing, children) => (
    <section className="rounded-xl border border-outline-variant/50 bg-surface-container-low p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="material-symbols-outlined text-lg text-primary" data-icon={icon}>
            {icon}
          </span>
          <h4 className={MODULE_TYPOGRAPHY.sectionTitle}>{title}</h4>
        </div>
        {trailing}
      </div>
      {children}
    </section>
  );
  const overviewCard = (title, value, status, link, icon) => (
    <article className="min-w-0 rounded-2xl border border-outline-variant/40 bg-surface-container-low p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-on-surface-variant">
          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
          <span className="truncate">{title}</span>
        </span>
        {status ? badge(status) : null}
      </div>
      <strong className={`mt-3 block truncate ${MODULE_TYPOGRAPHY.primaryValue} text-on-surface`}>
        {value}
      </strong>
      {link ? (
        <div className="mt-3">{link}</div>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-on-surface-variant">
          <span className="material-symbols-outlined text-sm text-primary" data-icon={icon}>
            {icon}
          </span>
          {scoreStatus === 'Good' ? 'Overall signal is stable' : 'Based on this analysis result'}
        </p>
      )}
    </article>
  );
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {overviewCard(
          'Pigment-area score',
          scoreText(score),
          scoreStatus,
          mapLink('View pigment-area map')
        )}
        {overviewCard('Severity', scoreStatus || '—', null, null, 'check_circle')}
        {overviewCard(
          'Pigment concentration',
          melanin.melanin_concentration ?? '—',
          null,
          mapLink('View pigment coverage map')
        )}
      </div>

      <div className="border-t border-outline-variant/40 pt-5">
        <div className="space-y-4">
          {sectionPanel(
            'Pigment coverage area',
            'blur_on',
            <span className="rounded-full bg-surface-container-high px-3 py-1 text-xs font-medium text-on-surface-variant">
              {'4 measured areas'}
            </span>,
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {areaCards.map((area, index) => (
                <div
                  className={`min-w-0 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-3.5 sm:p-4 ${index === 0 ? 'shadow-sm' : ''}`}
                  key={area.key}
                >
                  <span className={MODULE_TYPOGRAPHY.sectionTitle}>{area.label}</span>
                  <strong
                    className={`mt-3 block ${MODULE_TYPOGRAPHY.primaryValue} text-on-surface`}
                  >
                    {percentText(area.value)}
                  </strong>
                </div>
              ))}
            </div>
          )}

          {sectionPanel(
            'Visible pigment findings',
            'receipt_long',
            null,
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {visibleItems.map(item => (
                <article
                  className="flex min-w-0 flex-col rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-3.5 sm:p-4"
                  key={item.key}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-on-surface">
                      {item.title}
                    </span>
                    {badge(item.status)}
                  </div>
                  <strong
                    className={`mt-4 block text-center ${MODULE_TYPOGRAPHY.primaryValue} ${item.detected === false ? 'text-on-surface' : item.detected === true ? 'text-primary' : 'text-on-surface-variant'}`}
                  >
                    {item.value}
                  </strong>
                  {item.detected === true && (item.key === 'brown_spot' || item.key === 'mole') ? (
                    <div className="mt-3 flex justify-center">
                      {mapLink(
                        'View map',
                        item.key === 'brown_spot' ? 'roi:pigmented-spots' : 'roi:moles'
                      )}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
function ModuleTextureTable({ section }) {
  const columns = [
    ['Length', ['Length']],
    ['Depth', ['Depth']],
    ['Density', ['Density']],
    ['Area', ['Area']],
    ['Deep ratio', ['Deep ratio']],
    ['Deep/shallow', ['Deep/shallow']],
  ];
  const valueFor = (value, labels) => {
    const part = splitModuleValue(value).find(item =>
      labels.some(label => item.toLowerCase().startsWith(`${label.toLowerCase()} `))
    );
    if (!part) return '—';
    const label = labels.find(candidate =>
      part.toLowerCase().startsWith(`${candidate.toLowerCase()} `)
    );
    return label ? part.slice(label.length).trim() : part;
  };
  return (
    <div className="overflow-x-auto rounded-lg border border-outline-variant/50">
      <table className="w-full min-w-[640px] text-left text-xs">
        <thead className="border-b border-outline-variant/40 bg-surface-container-low text-xs text-on-surface-variant">
          <tr>
            <th className="px-3 py-2.5 font-semibold">{'Region'}</th>
            {columns.map(([label]) => (
              <th className="px-3 py-2.5 font-semibold" key={label}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/20 bg-surface-container-lowest">
          {section.rows.map(row => (
            <tr className="hover:bg-surface-container-low/60" key={row.label}>
              <td className="whitespace-nowrap px-3 py-2 font-semibold text-on-surface">
                {row.label}
              </td>
              {columns.map(([label, labels]) => (
                <td className="whitespace-nowrap px-3 py-2 text-on-surface-variant" key={label}>
                  {valueFor(row.value, labels)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function AnalysisModuleSection({ section, module }) {
  const rows = section.rows || [];
  if (!rows.length) return null;
  if (section.id === 'skin-type') {
    return <SkinTypeModuleSection section={section} />;
  }
  if (section.id === 'wrinkle-texture') {
    return (
      <div className="mb-4">
        <ModuleSectionHeading section={section} />
        <ModuleTextureTable section={section} />
      </div>
    );
  }
  if (TILE_SECTION_IDS.has(section.id)) {
    const columns =
      section.id === 'oil-distribution' || section.id === 'acne-types'
        ? 'grid-cols-5'
        : section.id === 'wrinkle-presence'
          ? 'grid-cols-2 sm:grid-cols-5'
          : section.id === 'wrinkle-counts'
            ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-6'
            : 'grid-cols-2 sm:grid-cols-4';
    return (
      <div className="mb-4">
        <ModuleSectionHeading section={section} />
        <div className={`grid gap-1.5 text-center ${columns}`}>
          {rows.map(row => (
            <ModuleMetricTile
              emphasis={module.id === 'aging' && section.id === 'wrinkle-counts'}
              key={row.label}
              row={row}
            />
          ))}
        </div>
      </div>
    );
  }
  if (
    PANEL_SECTION_IDS.has(section.id) ||
    [
      'tone-classification',
      'hue-classification',
      'dark-circle-overview',
      'dark-circle-regions',
      'eye-bags',
    ].includes(section.id)
  ) {
    return (
      <div className="mb-4 rounded-lg border border-outline-variant/50 bg-surface-container-low p-4">
        <ModuleSectionHeading section={section} />
        <ModuleMetricRows rows={rows} compact />
      </div>
    );
  }
  if (
    section.id === 'hydration' ||
    section.id === 'roughness' ||
    section.id === 'pigment-coverage'
  ) {
    const summaryRows = rows.slice(0, 2);
    const regionRows = rows.slice(2);
    return (
      <div className="mb-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <ModuleSectionHeading section={section} />
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-on-surface-variant">
            {summaryRows.map(row => (
              <span key={row.label}>
                {row.label}: <strong className="text-stitch-primary">{row.value}</strong>
              </span>
            ))}
          </div>
        </div>
        {regionRows.length ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {regionRows.map(row => (
              <ModuleMetricTile key={row.label} row={row} />
            ))}
          </div>
        ) : null}
      </div>
    );
  }
  if (section.id === 'sensitivity-signal') {
    return (
      <div className="mb-4">
        <ModuleSectionHeading section={section} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rows.map(row => (
            <div
              className="flex items-center justify-between rounded-lg border border-outline-variant/40 bg-surface-container-low p-3.5"
              key={row.label}
            >
              <span className="text-xs text-on-surface-variant">{row.label}</span>
              <span className={`${MODULE_TYPOGRAPHY.compactValue} text-primary`}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="mb-4">
      <ModuleSectionHeading section={section} />
      <ModuleMetricRows rows={rows} />
    </div>
  );
}
function AcneModuleBody({ module, detailSections, snapshot, onAction }) {
  const raw = module.raw || {};
  const sections = Object.fromEntries(detailSections.map(section => [section.id, section]));
  const typeRows = sections['acne-types']?.rows || [];
  const acneScore =
    module.scoreRefs?.find(ref => ref.id === 'acne')?.score?.value ?? raw.acne?.score ?? null;
  const acneDimension = snapshot?.scoreDimensions?.find(item => item.id === 'acne');
  const scoreStatus = raw.acne?.score_level_en || acneDimension?.status || null;
  const typeItems = [
    {
      key: 'acne',
      layer: 'roi:papules',
    },
    {
      key: 'acne_pustule',
      layer: 'roi:pustules',
    },
    {
      key: 'acne_nodule',
      layer: 'roi:nodules',
    },
    {
      key: 'closed_comedones',
      layer: 'roi:closed-comedones',
    },
    {
      key: 'acne_mark',
      layer: 'roi:red-purple-acne-marks',
    },
  ];
  const rowByLabel = Object.fromEntries(typeRows.map(row => [row.label, row]));
  const mapLink = (layer, text) => (
    <a
      className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-900"
      href="#maps"
      onClick={event => onAction?.(`view-evidence:${layer}`, event)}
    >
      {text}
      <span className="material-symbols-outlined text-base" data-icon="arrow_forward">
        arrow_forward
      </span>
    </a>
  );
  const scoreTone = status =>
    /good|none|mild/i.test(status || '')
      ? 'text-teal-700'
      : /moderate/i.test(status || '')
        ? 'text-amber-700'
        : /severe|extreme/i.test(status || '')
          ? 'text-rose-700'
          : 'text-on-surface';
  const severityBadgeTone = status =>
    /severe|extreme/i.test(status || '')
      ? 'border-rose-200 bg-rose-50 text-rose-800'
      : /moderate/i.test(status || '')
        ? 'border-amber-200 bg-amber-50 text-amber-800'
        : /none|mild|good/i.test(status || '')
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 sm:p-5">
        <ModuleSectionHeading
          section={{
            id: 'acne-status',
            title: 'Overall assessment',
          }}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <article className="min-w-0 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-on-surface-variant">{'Acne score'}</span>
              {scoreStatus ? (
                <span
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${severityBadgeTone(scoreStatus)}`}
                >
                  {scoreStatus}
                </span>
              ) : null}
            </div>
            <strong className="mt-4 block font-mono text-4xl font-bold leading-none tracking-tight text-primary">
              {acneScore ?? '—'}
              <span className="ml-1.5 text-sm font-medium text-on-surface-variant">/100</span>
            </strong>
            <p className="mt-4 border-t border-outline-variant/30 pt-3 text-xs leading-5 text-on-surface-variant">
              {'The score summarizes acne-related findings from this scan.'}
            </p>
          </article>
          <article className="min-w-0 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-on-surface-variant">
                {'Overall severity'}
              </span>
              {raw.acne?.score_level_range ? (
                <span className="rounded-full border border-outline-variant/40 bg-surface-container-low px-2.5 py-1 text-xs font-medium text-on-surface-variant">
                  {raw.acne.score_level_range}
                </span>
              ) : null}
            </div>
            <strong
              className={`mt-4 block text-3xl font-bold leading-none ${scoreTone(scoreStatus)}`}
            >
              {scoreStatus || '—'}
            </strong>
            <p className="mt-4 border-t border-outline-variant/30 pt-3 text-xs leading-5 text-on-surface-variant">
              {
                'Severity is based on the overall score. This is for appearance reference and is not a medical diagnosis.'
              }
            </p>
          </article>
        </div>
      </section>

      <section>
        <div className="mb-2.5 flex flex-wrap items-end justify-between gap-2">
          <ModuleSectionHeading
            section={{
              id: 'acne-types',
              title: 'Detected features and distribution',
            }}
          />
          <span className="text-xs font-medium text-on-surface-variant">
            {'Observed counts and locations'}
          </span>
        </div>
        {typeItems.length ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
            {typeItems.map(item => {
              const rawItem = raw[item.key] || {};
              const row =
                rowByLabel[
                  {
                    acne: 'Acne',
                    acne_pustule: 'Pustules',
                    acne_nodule: 'Nodules',
                    closed_comedones: 'Closed comedones',
                    acne_mark: 'Acne marks',
                  }[item.key]
                ];
              const count = Number(rawItem.count);
              const hasCount = Number.isFinite(count);
              const detected = hasCount && count > 0;
              const rawSeverity =
                rawItem.severity ??
                rawItem.severity_level ??
                rawItem.severity_label ??
                rawItem.acne_severity_level ??
                rawItem.score_level ??
                rawItem.severity_description;
              const itemSeverity =
                typeof rawSeverity === 'object' && rawSeverity !== null
                  ? (rawSeverity.label ?? rawSeverity.description ?? rawSeverity.value)
                  : rawSeverity;
              const hasSeverity =
                itemSeverity !== null &&
                itemSeverity !== undefined &&
                String(itemSeverity).trim() !== '';
              const hasGeometry =
                (rawItem.rectangle?.length || 0) > 0 || (rawItem.polygon?.length || 0) > 0;
              const confidence = row?.note;
              return (
                <article
                  className="flex min-w-0 flex-col rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-3.5 shadow-sm"
                  key={item.key}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-sm font-semibold text-on-surface">
                      {row?.label || item.key}
                    </span>
                    {hasSeverity ? (
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${severityBadgeTone(String(itemSeverity))}`}
                      >
                        {'Severity'} · {String(itemSeverity)}
                      </span>
                    ) : null}
                  </div>
                  <strong
                    className={`mt-3 block font-mono text-3xl font-bold leading-none tracking-tight ${detected ? 'text-primary' : 'text-on-surface'}`}
                  >
                    {hasCount ? count : '—'}
                  </strong>
                  <span className="mt-1 text-xs text-on-surface-variant">
                    {'areas'}
                    {confidence ? ` · ${confidence}` : ''}
                  </span>
                  {detected && hasGeometry ? (
                    <div className="mt-auto pt-3">{mapLink(item.layer, 'View map')}</div>
                  ) : null}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-outline-variant px-4 py-5 text-sm text-on-surface-variant">
            {'No acne details are available for this scan.'}
          </p>
        )}
      </section>
    </div>
  );
}
function SensitivityModuleBody({ module, snapshot, onAction }) {
  const raw = module.raw || {};
  const sensitivity = raw.sensitivity || {};
  const score =
    module.scoreRefs?.find(ref => ref.id === 'sensitivity')?.score?.value ??
    sensitivity.score ??
    null;
  const dimension = snapshot?.scoreDimensions?.find(item => item.id === 'sensitivity');
  const status = sensitivity.score_level_en || dimension?.status || null;
  const intensity = sensitivity.sensitivity_intensity;
  const coverage = sensitivity.sensitivity_area;
  const coverageText =
    coverage === null || coverage === undefined || coverage === ''
      ? '—'
      : `${(Number(coverage) * 100).toFixed(1).replace(/\.0$/, '')}%`;
  const hasMapGeometry =
    (raw.sensitivity_mark?.rectangle?.length || 0) > 0 ||
    (raw.sensitivity_mark?.polygon?.length || 0) > 0;
  const severityTone = /severe|extreme/i.test(status || '')
    ? 'text-rose-700'
    : /moderate/i.test(status || '')
      ? 'text-amber-700'
      : /none|mild|good/i.test(status || '')
        ? 'text-teal-700'
        : 'text-on-surface';
  const mapLink = (
    <a
      className="group flex w-full items-center justify-between gap-4 rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-4 py-3.5 shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      href="#maps"
      onClick={event => onAction?.('view-evidence:roi:redness-outlines', event)}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <span className="material-symbols-outlined text-lg" data-icon="blur_on">
            blur_on
          </span>
        </span>
        <span className="min-w-0">
          <strong className="block text-sm font-semibold text-on-surface">
            {'View redness distribution map'}
          </strong>
          <span className="mt-0.5 block text-xs text-on-surface-variant">
            {'Review redness areas marked in this scan'}
          </span>
        </span>
      </span>
      <span
        className="material-symbols-outlined shrink-0 text-xl text-primary transition-transform group-hover:translate-x-0.5"
        data-icon="arrow_forward"
      >
        arrow_forward
      </span>
    </a>
  );
  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 sm:p-5">
        <ModuleSectionHeading
          section={{
            id: 'sensitivity-status',
            title: 'Overall assessment',
          }}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <article className="min-w-0 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
            <span className="text-xs font-semibold text-on-surface-variant">
              {'Sensitivity score'}
            </span>
            <strong
              className={`mt-4 block font-mono text-4xl font-bold leading-none tracking-tight ${severityTone}`}
            >
              {score ?? '—'}
            </strong>
          </article>
          <article className="min-w-0 rounded-xl border border-outline-variant/40 bg-surface-container-lowest p-4 shadow-sm">
            <span className="text-xs font-semibold text-on-surface-variant">
              {'Overall severity'}
            </span>
            <strong
              className={`mt-4 flex items-center gap-2 text-3xl font-bold leading-none ${severityTone}`}
            >
              {status || '—'}
              {/severe|extreme/i.test(status || '') ? (
                <span className="material-symbols-outlined text-2xl" data-icon="warning">
                  warning
                </span>
              ) : null}
            </strong>
          </article>
        </div>
      </section>
      <section className="rounded-2xl border border-outline-variant/30 bg-surface-container-low p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <ModuleSectionHeading
            section={{
              id: 'sensitivity-signal',
              title: 'Sensitivity area',
            }}
          />
          {intensity !== null && intensity !== undefined && intensity !== '' ? (
            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${severityTone} border-current/20 bg-white/70`}
            >
              {'Signal intensity'}: {intensity}
            </span>
          ) : null}
        </div>
        <article className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-outline-variant/40 bg-surface-container-lowest px-4 py-4 shadow-sm">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <strong className="text-sm font-semibold text-on-surface">
                {'Sensitive-area coverage'}
              </strong>
              <span className="text-xs text-on-surface-variant">
                {'Visible redness and affected area'}
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-on-surface-variant">
              {coverage === null || coverage === undefined || coverage === ''
                ? 'Sensitive-area coverage is unavailable for this scan.'
                : `Sensitive/redness-related regions cover ${coverageText} of the face in this scan.`}
            </p>
          </div>
          <strong
            className={`shrink-0 font-mono text-4xl font-bold leading-none tracking-tight ${severityTone}`}
          >
            {coverageText}
          </strong>
        </article>
      </section>
      {hasMapGeometry ? mapLink : null}
    </div>
  );
}
const AGING_REGIONS = [
  {
    id: 'forehead',
    en: 'Forehead',
    info: 'forehead_wrinkle_info',
    list: 'forehead_wrinkle_list',
    fine: 'forehead_count',
    deep: 'forehead_count',
    outline: 'head_wrinkle_outline',
    side: 'left',
  },
  {
    id: 'glabella',
    en: 'Glabella',
    info: 'glabella_wrinkle_info',
    list: 'glabella_wrinkle_list',
    fine: 'glabella_count',
    deep: 'glabella_count',
    outline: 'glabella_wrinkle_outline',
    side: 'right',
  },
  {
    id: 'left-under-eye',
    en: 'Left under-eye',
    info: 'left_eye_wrinkle_info',
    list: 'left_eye_wrinkle_list',
    fine: 'left_undereye_count',
    deep: 'left_undereye_count',
    outline: 'left_eye_wrinkle_outline',
    side: 'left',
  },
  {
    id: 'right-under-eye',
    en: 'Right under-eye',
    info: 'right_eye_wrinkle_info',
    list: 'right_eye_wrinkle_list',
    fine: 'right_undereye_count',
    deep: 'right_undereye_count',
    outline: 'right_eye_wrinkle_outline',
    side: 'right',
  },
  {
    id: 'left-crows-feet',
    en: 'Left crow’s feet',
    info: 'left_crowsfeet_wrinkle_info',
    list: 'left_crowsfeet_wrinkle_list',
    fine: 'left_crowsfeet_count',
    deep: 'left_crowsfeet_count',
    outline: 'left_crowsfeet_wrinkle_outline',
    side: 'left',
  },
  {
    id: 'right-crows-feet',
    en: 'Right crow’s feet',
    info: 'right_crowsfeet_wrinkle_info',
    list: 'right_crowsfeet_wrinkle_list',
    fine: 'right_crowsfeet_count',
    deep: 'right_crowsfeet_count',
    outline: 'right_crowsfeet_wrinkle_outline',
    side: 'right',
  },
  {
    id: 'left-mouth',
    en: 'Left mouth',
    info: 'left_mouth_wrinkle_info',
    list: 'left_mouth_wrinkle_list',
    fine: 'left_mouth_count',
    deep: 'left_mouth_count',
    outline: 'left_mouth_wrinkle_outline',
    side: 'left',
  },
  {
    id: 'right-mouth',
    en: 'Right mouth',
    info: 'right_mouth_wrinkle_info',
    list: 'right_mouth_wrinkle_list',
    fine: 'right_mouth_count',
    deep: 'right_mouth_count',
    outline: 'right_mouth_wrinkle_outline',
    side: 'right',
  },
  {
    id: 'left-nasolabial',
    en: 'Left nasolabial',
    info: 'left_nasolabial_wrinkle_info',
    list: 'left_nasolabial_wrinkle_list',
    fine: 'left_nasolabial_count',
    deep: 'left_nasolabial_count',
    outline: 'left_nasolabial_wrinkle_outline',
    side: 'left',
  },
  {
    id: 'right-nasolabial',
    en: 'Right nasolabial',
    info: 'right_nasolabial_wrinkle_info',
    list: 'right_nasolabial_wrinkle_list',
    fine: 'right_nasolabial_count',
    deep: 'right_nasolabial_count',
    outline: 'right_nasolabial_wrinkle_outline',
    side: 'right',
  },
  {
    id: 'left-cheek',
    en: 'Left cheek',
    info: 'left_cheek_wrinkle_info',
    list: 'left_cheek_wrinkle_list',
    fine: 'left_cheek_count',
    deep: 'left_cheek_count',
    outline: 'left_cheek_wrinkle_outline',
    side: 'left',
  },
  {
    id: 'right-cheek',
    en: 'Right cheek',
    info: 'right_cheek_wrinkle_info',
    list: 'right_cheek_wrinkle_list',
    fine: 'right_cheek_count',
    deep: 'right_cheek_count',
    outline: 'right_cheek_wrinkle_outline',
    side: 'right',
  },
];
const collectCoordinatePoints = value => {
  if (!value) return [];
  if (Array.isArray(value)) return value.flatMap(collectCoordinatePoints);
  if (typeof value !== 'object') return [];
  if (Number.isFinite(value.x) && Number.isFinite(value.y)) return [value];
  return Object.values(value).flatMap(collectCoordinatePoints);
};
const getCoordinateCenter = value => {
  const points = collectCoordinatePoints(value);
  if (!points.length) return null;
  const sortedX = points.map(point => point.x).sort((a, b) => a - b);
  const sortedY = points.map(point => point.y).sort((a, b) => a - b);
  const middle = Math.floor(points.length / 2);
  return {
    x: points.length % 2 ? sortedX[middle] : (sortedX[middle - 1] + sortedX[middle]) / 2,
    y: points.length % 2 ? sortedY[middle] : (sortedY[middle - 1] + sortedY[middle]) / 2,
  };
};
const formatAgingMetric = (value, suffix = '') => {
  const number = Number(value);
  return value === null || value === undefined || value === '' || !Number.isFinite(number)
    ? '—'
    : `${number.toFixed(2)}${suffix}`;
};
const getAgingSeverity = info => {
  const raw = info?.wrinkle_severity_level;
  if (typeof raw === 'string') return raw;
  const labels = ['None', 'Mild', 'Moderate', 'Severe'];
  return raw !== null && raw !== undefined && raw !== '' && Number.isInteger(Number(raw))
    ? labels[Number(raw)] || null
    : null;
};
const agingSeverityRank = info => {
  const severity = info?.wrinkle_severity_level;
  if (severity !== null && severity !== undefined && severity !== '') {
    const numeric = Number(severity);
    if (Number.isInteger(numeric)) return numeric;
    if (/severe/i.test(String(severity))) return 3;
    if (/moderate/i.test(String(severity))) return 2;
    if (/mild/i.test(String(severity))) return 1;
    if (/none/i.test(String(severity))) return 0;
  }
  return -1;
};
function AgingFaceMap({ portrait, portraitAlt, regions }) {
  const boardRef = React.useRef(null);
  const imageRef = React.useRef(null);
  const cardRefs = React.useRef({});
  const [activeRegion, setActiveRegion] = React.useState(null);
  const [geometry, setGeometry] = React.useState({
    width: 0,
    height: 0,
    links: [],
  });
  const leftRegions = regions.filter(region => region.definition.side === 'left');
  const rightRegions = regions.filter(region => region.definition.side === 'right');
  const measure = React.useCallback(() => {
    const board = boardRef.current;
    const image = imageRef.current;
    if (!board || !image || !image.naturalWidth || !image.naturalHeight) {
      setGeometry({
        width: 0,
        height: 0,
        links: [],
      });
      return;
    }
    const boardRect = board.getBoundingClientRect();
    const canvasLeft = boardRect.left + board.clientLeft;
    const canvasTop = boardRect.top + board.clientTop;
    const imageRect = image.getBoundingClientRect();
    const scale = Math.min(
      imageRect.width / image.naturalWidth,
      imageRect.height / image.naturalHeight
    );
    const drawnWidth = image.naturalWidth * scale;
    const drawnHeight = image.naturalHeight * scale;
    const imageLeft = imageRect.left - canvasLeft + (imageRect.width - drawnWidth) / 2;
    const imageTop = imageRect.top - canvasTop + (imageRect.height - drawnHeight) / 2;
    const links = regions.flatMap(region => {
      const point = region.anchor;
      const card = cardRefs.current[region.definition.id];
      if (!point || !card) return [];
      const cardRect = card.getBoundingClientRect();
      const side = region.definition.side;
      const source = {
        x: imageLeft + point.x * scale,
        y: imageTop + point.y * scale,
      };
      const target = {
        x: side === 'left' ? cardRect.right - canvasLeft + 5 : cardRect.left - canvasLeft - 5,
        y: cardRect.top + cardRect.height / 2 - canvasTop,
      };
      return [
        {
          id: region.definition.id,
          side,
          source,
          target,
        },
      ];
    });
    setGeometry({
      width: board.clientWidth,
      height: board.clientHeight,
      links,
    });
  }, [regions]);
  React.useEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;
    let frame = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleMeasure) : null;
    observer?.observe(board);
    window.addEventListener('resize', scheduleMeasure);
    scheduleMeasure();
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
    };
  }, [measure]);
  const renderRegionCard = region => {
    const definition = region.definition;
    const hasAnchor = Boolean(region.anchor);
    const severity = getAgingSeverity(region.info);
    const highlighted = activeRegion === definition.id;
    return (
      <article
        className={`relative z-[3] rounded-xl border px-3 py-2.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${highlighted ? 'border-amber-400 bg-amber-50 shadow-sm' : 'border-outline-variant/50 bg-surface-container-lowest'}`}
        key={definition.id}
        ref={node => {
          cardRefs.current[definition.id] = node;
        }}
        onMouseEnter={() => setActiveRegion(definition.id)}
        onMouseLeave={() => setActiveRegion(null)}
        onFocus={() => setActiveRegion(definition.id)}
        onBlur={() => setActiveRegion(null)}
        tabIndex={0}
      >
        <div className="flex items-center justify-between gap-2">
          <strong className="truncate text-xs font-semibold text-on-surface">
            {definition.en}
          </strong>
          <span
            className={`shrink-0 rounded-full px-1.5 py-0.5 text-xs font-semibold ${severity && /severe/i.test(severity) ? 'bg-rose-100 text-rose-800' : severity && /moderate/i.test(severity) ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}
          >
            {severity || 'Unrated'}
          </span>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant">
          <span className="mr-auto">
            {'Score'}{' '}
            <b className="font-mono text-on-surface">{region.info?.wrinkle_score ?? '—'}</b>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-surface-container-low px-1.5 py-0.5">
            {'Fine lines'}
            <b className="font-mono text-on-surface">{region.fineCount ?? 0}</b>
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-surface-container-low px-1.5 py-0.5">
            {'Wrinkles'}
            <b className="font-mono text-on-surface">{region.deepCount ?? 0}</b>
          </span>
        </div>
        {!hasAnchor && (
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {'No location coordinates for this area'}
          </p>
        )}
      </article>
    );
  };
  return (
    <div
      ref={boardRef}
      className="relative grid items-center gap-3 rounded-2xl border border-outline-variant/50 bg-surface-container-low p-3 xl:grid-cols-[minmax(175px,1fr)_minmax(260px,1.35fr)_minmax(175px,1fr)] xl:gap-4 xl:p-4"
    >
      <div className="relative z-[3] order-2 grid grid-cols-2 gap-2 xl:order-1 xl:grid-cols-1">
        {leftRegions.map(renderRegionCard)}
      </div>
      <div className="relative z-0 order-1 mx-auto h-[300px] w-full max-w-[430px] overflow-hidden rounded-xl border border-outline-variant/50 bg-slate-100 shadow-sm sm:h-[360px] xl:order-2">
        {portrait ? (
          <Image
            unoptimized
            fill
            ref={imageRef}
            alt={portraitAlt || 'Portrait used for this skin analysis'}
            className="absolute inset-0 h-full w-full object-contain"
            src={portrait}
            onLoad={measure}
          />
        ) : (
          <div className="flex h-full items-center justify-center px-6 text-center text-sm text-on-surface-variant">
            {'The source portrait is not available in this report; regional data is still shown.'}
          </div>
        )}
      </div>
      <div className="relative z-[3] order-3 grid grid-cols-2 gap-2 xl:grid-cols-1">
        {rightRegions.map(renderRegionCard)}
      </div>
      {portrait && geometry.width > 0 && (
        <svg
          className="pointer-events-none absolute inset-0 z-[2] hidden h-full w-full xl:block"
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          aria-hidden="true"
        >
          {geometry.links.map(link => {
            const midX = (link.source.x + link.target.x) / 2;
            const active = activeRegion === link.id;
            return (
              <path
                key={`connector-${link.id}`}
                d={`M ${link.source.x} ${link.source.y} L ${midX} ${link.source.y} L ${midX} ${link.target.y} L ${link.target.x} ${link.target.y}`}
                fill="none"
                stroke={active ? '#d97706' : '#0f766e'}
                strokeOpacity={active ? 0.95 : 0.58}
                strokeWidth={active ? 2.2 : 1.3}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
      )}
      {portrait && geometry.width > 0 && (
        <div className="pointer-events-none absolute inset-0 z-[4] block">
          {geometry.links.map(link => (
            <span
              key={`pin-${link.id}`}
              className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow ${activeRegion === link.id ? 'bg-amber-500' : 'bg-teal-700'}`}
              style={{
                left: `${(link.source.x / geometry.width) * 100}%`,
                top: `${(link.source.y / geometry.height) * 100}%`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
const EMPTY = {};
function AgingModuleBody({ module, portrait, portraitAlt, onAction }) {
  const [showDetailTable, setShowDetailTable] = React.useState(false);
  const raw = module.raw || EMPTY;
  const wrinkles = raw.wrinkle_count || EMPTY;
  const fineLines = raw.fine_line || EMPTY;
  const age = raw.skin_age?.value;
  const score = module.scoreRefs?.find(ref => ref.id === 'wrinkle')?.score?.value ?? wrinkles.score;
  const reportedSeverity = wrinkles.score_level_en;
  const scoreMappedSeverity = module.metrics?.wrinkles?.severity?.label || null;
  const severity = reportedSeverity || scoreMappedSeverity;
  const hasReportedSeverity = Boolean(reportedSeverity);
  const severityTone = /severe/i.test(severity || '')
    ? 'border-rose-200 bg-rose-50 text-rose-800'
    : /moderate/i.test(severity || '')
      ? 'border-amber-200 bg-amber-50 text-amber-800'
      : /mild|none/i.test(severity || '')
        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
        : 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
  const regions = React.useMemo(
    () =>
      AGING_REGIONS.map(definition => {
        const info = raw[definition.info] || null;
        const listPoints = collectCoordinatePoints(info?.[definition.list]);
        const outlinePoints = collectCoordinatePoints(raw.wrinkle_mark?.[definition.outline]);
        const anchor = getCoordinateCenter(listPoints.length ? listPoints : outlinePoints);
        return {
          definition,
          info,
          anchor,
          fineCount: fineLines[definition.fine],
          deepCount: wrinkles[definition.deep],
        };
      }),
    [raw, fineLines, wrinkles]
  );
  const focusRegion = regions
    .filter(region => agingSeverityRank(region.info) >= 0)
    .sort((left, right) => {
      const severityDifference = agingSeverityRank(right.info) - agingSeverityRank(left.info);
      if (severityDifference) return severityDifference;
      const leftScore =
        left.info?.wrinkle_score === null || left.info?.wrinkle_score === undefined
          ? NaN
          : Number(left.info.wrinkle_score);
      const rightScore =
        right.info?.wrinkle_score === null || right.info?.wrinkle_score === undefined
          ? NaN
          : Number(right.info.wrinkle_score);
      if (!Number.isFinite(leftScore)) return 1;
      if (!Number.isFinite(rightScore)) return -1;
      return leftScore - rightScore;
    })[0];
  const mapLink = (
    <a
      className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900"
      href="#maps"
      onClick={event => onAction?.('view-evidence:roi:wrinkle-outlines', event)}
    >
      {'View facial fine-line and wrinkle map'}
      <span className="material-symbols-outlined text-base" data-icon="arrow_forward">
        arrow_forward
      </span>
    </a>
  );
  const tableMetrics = [
    ['wrinkle_norm_length', 'Length (normalized)'],
    ['wrinkle_norm_depth', 'Depth (normalized)'],
    ['wrinkle_pixel_density', 'Pixel density'],
  ];
  const tableRegionOrder = [
    'forehead',
    'left-under-eye',
    'right-under-eye',
    'left-crows-feet',
    'right-crows-feet',
    'glabella',
    'left-mouth',
    'right-mouth',
    'left-nasolabial',
    'right-nasolabial',
    'left-cheek',
    'right-cheek',
  ];
  const tableRegions = [...regions].sort(
    (left, right) =>
      tableRegionOrder.indexOf(left.definition.id) - tableRegionOrder.indexOf(right.definition.id)
  );
  return (
    <div className="space-y-5">
      <section className="grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/35 p-4 sm:grid-cols-3">
        <article className="rounded-xl border border-emerald-100 bg-white px-4 py-3">
          <span className="text-xs font-medium text-on-surface-variant">
            {'Estimated skin age'}
          </span>
          <strong className="mt-2 block text-3xl font-bold text-teal-800">
            {age ?? '—'}
            <span className="ml-1 text-sm">{age === null || age === undefined ? '' : 'years'}</span>
          </strong>
          <span className="mt-1 block text-xs text-on-surface-variant">
            {'Image estimate, not biological age'}
          </span>
        </article>
        <article className="rounded-xl border border-emerald-100 bg-white px-4 py-3">
          <span className="text-xs font-medium text-on-surface-variant">{'Wrinkle score'}</span>
          <strong className="mt-2 block text-3xl font-bold text-on-surface">
            {score ?? '—'}
            <span className="ml-1 text-sm font-medium text-on-surface-variant">/100</span>
          </strong>
          <span className="mt-1 block text-xs text-on-surface-variant">
            {'A higher score generally indicates milder concerns'}
          </span>
        </article>
        <article
          className={`rounded-xl border bg-white px-4 py-3 ${severityTone
            .split(' ')
            .filter(token => token.startsWith('border-'))
            .join(' ')}`}
        >
          <span className="text-xs font-medium text-on-surface-variant">{'Overall severity'}</span>
          <strong
            className={`mt-2 block text-3xl font-bold ${severityTone
              .split(' ')
              .filter(token => token.startsWith('text-'))
              .join(' ')}`}
          >
            {severity || '—'}
          </strong>
          <span className="mt-1 block text-xs text-on-surface-variant">
            {hasReportedSeverity
              ? 'Overall assessment for this scan'
              : 'Based on the overall score range'}
          </span>
        </article>
      </section>

      <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/40 pb-3">
          <div>
            <h4 className="flex items-center gap-2 font-semibold text-on-surface">
              <span className="material-symbols-outlined text-amber-600" data-icon="face">
                face
              </span>
              {'Facial region mapping and line distribution'}
            </h4>
            <p className="mt-1 text-xs text-on-surface-variant">
              {
                'Markers use coordinates from this analysis; regions without coordinates are not marked.'
              }
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${severityTone}`}>
            {`Wrinkle severity: ${severity || 'Unavailable'}`}
          </span>
        </div>
        <AgingFaceMap portrait={portrait} portraitAlt={portraitAlt} regions={regions} />
        {focusRegion ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
            <div>
              <span className="text-xs font-semibold text-amber-900">
                {'Area to monitor: '}
                {focusRegion.definition.en}
                {' · '}
                {getAgingSeverity(focusRegion.info)}
              </span>
              <p className="mt-1 text-xs text-on-surface-variant">
                {'Reported regional measures: '}
                {'Normalized depth '}
                {formatAgingMetric(focusRegion.info?.wrinkle_norm_depth)}
                {' · '}
                {'Deep lines '}
                {focusRegion.info?.wrinkle_deep_num ?? 0}
                {' · '}
                {'Fine lines '}
                {focusRegion.fineCount ?? 0}
              </p>
            </div>
            <span className="rounded-full border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900">
              {'Region score: '}
              {focusRegion.info?.wrinkle_score ?? '—'}
            </span>
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-3 sm:p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="flex items-center gap-2 font-semibold text-on-surface">
              <span className="material-symbols-outlined text-emerald-700" data-icon="table_chart">
                table_chart
              </span>
              {'Regional texture detail'}
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-800">
                {regions.length} {'regions'}
              </span>
            </h4>
            <p className="mt-1 text-xs text-on-surface-variant">
              {
                'Normalized regional measurements, affected area and deep/shallow-line distribution.'
              }
            </p>
          </div>
          <button
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-2 text-xs font-semibold text-on-surface transition hover:bg-indigo-100"
            type="button"
            aria-expanded={showDetailTable}
            onClick={() => setShowDetailTable(value => !value)}
          >
            {showDetailTable ? 'Collapse details' : 'Expand details'}
            <span
              className="material-symbols-outlined text-base transition-transform"
              data-icon="expand_more"
              style={{
                transform: showDetailTable ? 'rotate(180deg)' : 'rotate(0deg)',
              }}
            >
              expand_more
            </span>
          </button>
        </div>
        {showDetailTable ? (
          <div className="overflow-hidden rounded-xl border border-outline-variant/40 bg-[#f8f9ff] p-1">
            <table className="w-full table-fixed text-left text-xs sm:text-xs">
              <colgroup>
                <col
                  style={{
                    width: '18%',
                  }}
                />
                <col
                  style={{
                    width: '14%',
                  }}
                />
                <col
                  style={{
                    width: '14%',
                  }}
                />
                <col
                  style={{
                    width: '13%',
                  }}
                />
                <col
                  style={{
                    width: '12%',
                  }}
                />
                <col
                  style={{
                    width: '11%',
                  }}
                />
                <col
                  style={{
                    width: '18%',
                  }}
                />
              </colgroup>
              <thead className="bg-indigo-100/80 text-on-surface-variant">
                <tr>
                  <th className="rounded-lg px-1.5 py-2 text-xs font-semibold sm:px-2 sm:py-2.5 sm:text-xs">
                    {'Region'}
                  </th>
                  <th
                    className="px-1 py-2 text-center text-xs font-semibold sm:px-1.5 sm:py-2.5 sm:text-xs"
                    title={tableMetrics[0][1]}
                  >
                    {'Length'}
                  </th>
                  <th
                    className="px-1 py-2 text-center text-xs font-semibold sm:px-1.5 sm:py-2.5 sm:text-xs"
                    title={tableMetrics[1][1]}
                  >
                    {'Depth'}
                  </th>
                  <th
                    className="px-1 py-2 text-center text-xs font-semibold sm:px-1.5 sm:py-2.5 sm:text-xs"
                    title={tableMetrics[2][1]}
                  >
                    {'Density'}
                  </th>
                  <th className="px-1 py-2 text-center text-xs font-semibold sm:px-1.5 sm:py-2.5 sm:text-xs">
                    {'Area'}
                  </th>
                  <th className="px-1 py-2 text-center text-xs font-semibold sm:px-1.5 sm:py-2.5 sm:text-xs">
                    {'Deep ratio'}
                  </th>
                  <th className="rounded-lg px-1 py-2 text-center text-xs font-semibold sm:px-1.5 sm:py-2.5 sm:text-xs">
                    {'Deep/shallow'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {tableRegions.map(region => {
                  const info = region.info || {};
                  const area =
                    info.wrinkle_area_ratio === null ||
                    info.wrinkle_area_ratio === undefined ||
                    info.wrinkle_area_ratio === ''
                      ? NaN
                      : Number(info.wrinkle_area_ratio);
                  const deepRatio =
                    info.wrinkle_deep_ratio === null ||
                    info.wrinkle_deep_ratio === undefined ||
                    info.wrinkle_deep_ratio === ''
                      ? NaN
                      : Number(info.wrinkle_deep_ratio);
                  const severityRank = agingSeverityRank(info);
                  const dotTone =
                    severityRank >= 3
                      ? 'bg-rose-600'
                      : severityRank === 2
                        ? 'bg-amber-700'
                        : severityRank === 1
                          ? 'bg-amber-400'
                          : severityRank === 0
                            ? 'bg-slate-300'
                            : 'bg-slate-200';
                  const isFocus = focusRegion?.definition.id === region.definition.id;
                  return (
                    <tr
                      className={`${isFocus ? 'bg-amber-50/70 text-amber-950' : 'odd:bg-white even:bg-transparent'} transition-colors hover:bg-indigo-50`}
                      key={region.definition.id}
                    >
                      <th className="break-words px-1.5 py-2 font-semibold text-on-surface sm:px-2 sm:py-2.5">
                        <span
                          className={`mr-1 inline-block h-1.5 w-1.5 rounded-full sm:mr-1.5 sm:h-2 sm:w-2 ${dotTone}`}
                        />
                        {region.definition.en}
                      </th>
                      {tableMetrics.map(([key]) => (
                        <td
                          className="px-0.5 py-2 text-center font-mono tabular-nums text-xs text-on-surface-variant sm:px-1 sm:py-2.5 sm:text-xs"
                          key={key}
                        >
                          {formatAgingMetric(info[key])}
                        </td>
                      ))}
                      <td className="px-0.5 py-2 text-center font-mono tabular-nums text-xs text-on-surface-variant sm:px-1 sm:py-2.5 sm:text-xs">
                        {Number.isFinite(area) ? `${(area * 100).toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-0.5 py-2 text-center font-mono tabular-nums text-xs text-on-surface-variant sm:px-1 sm:py-2.5 sm:text-xs">
                        {Number.isFinite(deepRatio) ? `${(deepRatio * 100).toFixed(1)}%` : '—'}
                      </td>
                      <td className="px-0.5 py-2 text-center font-mono tabular-nums text-xs text-on-surface-variant sm:px-1 sm:py-2.5 sm:text-xs">
                        <span className="rounded-md bg-indigo-100/70 px-1 py-0.5 sm:px-1.5 sm:py-1">
                          {info.wrinkle_deep_num ?? '—'}/{info.wrinkle_shallow_num ?? '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4">
        {mapLink}
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-800">
            {'Wrinkle score: '}
            {score ?? '—'}
          </span>
          {focusRegion?.info?.wrinkle_pixel_density !== null &&
          focusRegion?.info?.wrinkle_pixel_density !== undefined ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900">
              {'Focus-area density: '}
              {formatAgingMetric(focusRegion.info.wrinkle_pixel_density)}
            </span>
          ) : null}
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-slate-700">
            {'Skin age: '}
            {age ?? '—'}
            {age === null || age === undefined ? '' : ' years'}
          </span>
        </div>
      </div>
    </div>
  );
}
const eyeSeverityLabel = (value, { includeNone = true, overall = false } = {}) => {
  if (value === null || value === undefined || value === '') return null;
  const code = Number(value);
  if (!Number.isInteger(code)) return String(value);
  const english = overall
    ? ['Mild', 'Moderate', 'Severe']
    : includeNone
      ? ['None / not detected', 'Mild', 'Moderate', 'Severe']
      : ['Mild', 'Moderate', 'Severe'];
  return english[code] || null;
};
const eyeSeverityTone = severity => {
  if (/severe/i.test(severity || '')) return 'border-rose-200 bg-rose-50 text-rose-800';
  if (/moderate/i.test(severity || '')) return 'border-amber-200 bg-amber-50 text-amber-800';
  if (/mild/i.test(severity || '')) return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  if (/none|not detected/i.test(severity || ''))
    return 'border-slate-200 bg-slate-50 text-slate-600';
  return 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant';
};
function EyeModuleBody({ module }) {
  const raw = module.raw || {};
  const darkCircle = raw.dark_circle || {};
  const score =
    module.scoreRefs?.find(ref => ref.id === 'dark_circle')?.score?.value ?? darkCircle.score;
  const overallSeverity =
    darkCircle.score_level_en ||
    eyeSeverityLabel(raw.dark_circle_severity?.value, {
      overall: true,
    });
  const eyePouchDetected = Number(raw.eye_pouch?.value) === 1;
  const primaryType = Number(darkCircle.value);
  const primaryTypeLabels = [
    'No dark circles detected',
    'Pigmented dark circles',
    'Vascular dark circles',
    'Structural dark circles',
  ];
  const primaryTypeLabel =
    primaryTypeLabels[primaryType] || module.metrics?.darkCircles?.valueLabel || '—';
  const darkCircleTypeScores = raw.dark_circle_type_score || {};
  const sideScore = side => darkCircleTypeScores[`${side}_dark_circle_score`];
  const types = [
    {
      id: 'rete',
      en: 'Vascular',
      icon: 'water_drop',
      label: 'VASCULAR',
      description: 'Vascular-type severity for each eye',
      left: raw.left_dark_circle_rete?.value,
      right: raw.right_dark_circle_rete?.value,
      tone: 'border-sky-200 bg-sky-50/40 text-sky-800',
      iconTone: 'bg-sky-100 text-sky-700',
    },
    {
      id: 'pigment',
      en: 'Pigmented',
      icon: 'brightness_5',
      label: 'PIGMENTARY',
      description: 'Pigmented-type severity for each eye',
      left: raw.left_dark_circle_pigment?.value,
      right: raw.right_dark_circle_pigment?.value,
      tone: 'border-rose-200 bg-rose-50/40 text-rose-800',
      iconTone: 'bg-rose-100 text-rose-700',
    },
    {
      id: 'structural',
      en: 'Structural',
      icon: 'view_in_ar',
      label: 'STRUCTURAL',
      description: 'Structural-type severity for each eye',
      left: raw.left_dark_circle_structural?.value,
      right: raw.right_dark_circle_structural?.value,
      tone: 'border-emerald-200 bg-emerald-50/40 text-emerald-800',
      iconTone: 'bg-emerald-100 text-emerald-700',
    },
  ];
  const eyeSeverity = side =>
    Math.max(
      ...types
        .map(type => type[side])
        .filter(value => value !== null && value !== undefined && value !== '')
        .map(Number)
        .filter(value => Number.isInteger(value) && value >= 0 && value <= 3),
      -1
    );
  const leftSeverity = eyeSeverity('left');
  const rightSeverity = eyeSeverity('right');
  const sideLevel = value => (value < 0 ? null : eyeSeverityLabel(value));
  const eyePouchSeverity = eyeSeverityLabel(raw.eye_pouch_severity?.value, {
    includeNone: false,
    overall: true,
  });
  const eyePouchCardTone =
    raw.eye_pouch?.value === undefined || raw.eye_pouch?.value === null
      ? 'border-slate-200 bg-slate-50/50'
      : eyePouchDetected
        ? 'border-rose-200 bg-rose-50/35'
        : 'border-emerald-200 bg-emerald-50/35';
  const scoreCardTone = /severe|extreme/i.test(overallSeverity || '')
    ? 'border-rose-200 bg-rose-50/35'
    : /moderate/i.test(overallSeverity || '')
      ? 'border-amber-200 bg-amber-50/35'
      : 'border-emerald-200 bg-emerald-50/35';
  const scoreTextTone = /severe|extreme/i.test(overallSeverity || '')
    ? 'text-rose-700'
    : /moderate/i.test(overallSeverity || '')
      ? 'text-amber-700'
      : 'text-emerald-700';
  return (
    <div className="space-y-5">
      <section className="grid gap-3 md:grid-cols-3">
        <article
          className={`flex min-h-40 flex-col rounded-2xl border p-4 shadow-[0_2px_8px_rgba(15,23,42,0.035)] sm:p-5 ${eyePouchCardTone}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-on-surface">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <span className="material-symbols-outlined" data-icon="layers">
                  layers
                </span>
              </span>
              {'Eye-bag detection'}
            </div>
            {eyePouchSeverity ? (
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${eyeSeverityTone(eyePouchSeverity)}`}
              >
                {`Severity · ${eyePouchSeverity}`}
              </span>
            ) : null}
          </div>
          <strong
            className={`mt-auto block pt-5 text-2xl font-bold ${eyePouchDetected ? 'text-rose-700' : 'text-on-surface'}`}
          >
            {raw.eye_pouch?.value === undefined || raw.eye_pouch?.value === null
              ? '—'
              : eyePouchDetected
                ? 'Detected'
                : 'Not detected'}
          </strong>
        </article>

        <article
          className={`flex min-h-40 flex-col rounded-2xl border p-4 shadow-[0_2px_8px_rgba(15,23,42,0.035)] sm:p-5 ${scoreCardTone}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-on-surface">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                <span className="material-symbols-outlined" data-icon="contrast">
                  contrast
                </span>
              </span>
              {'Overall dark-circle score'}
            </div>
            {overallSeverity ? (
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${eyeSeverityTone(overallSeverity)}`}
              >
                {`Severity · ${overallSeverity}`}
              </span>
            ) : null}
          </div>
          <strong className={`mt-auto block pt-5 text-3xl font-bold ${scoreTextTone}`}>
            {score ?? '—'}
            {score === null || score === undefined ? null : (
              <span className="ml-1 text-sm font-semibold text-on-surface-variant">{'pts'}</span>
            )}
          </strong>
        </article>

        <article className="flex min-h-40 flex-col rounded-2xl border border-indigo-200 bg-indigo-50/35 p-4 shadow-[0_2px_8px_rgba(15,23,42,0.035)] sm:p-5">
          <div className="flex items-center gap-2 font-semibold text-on-surface">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
              <span className="material-symbols-outlined" data-icon="category">
                category
              </span>
            </span>
            {'Primary dark-circle type'}
          </div>
          <strong className="mt-auto block pt-5 text-2xl font-bold text-indigo-900">
            {raw.dark_circle?.value === undefined || raw.dark_circle?.value === null
              ? '—'
              : primaryTypeLabel}
          </strong>
        </article>
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50/25 p-4 sm:p-5">
        <h4 className="mb-4 flex items-center gap-2 font-semibold text-on-surface">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
            <span className="material-symbols-outlined" data-icon="compare_arrows">
              compare_arrows
            </span>
          </span>
          {'Left/right dark-circle score comparison'}
        </h4>
        <div className="grid gap-3 md:grid-cols-2">
          {[
            {
              side: 'left',
              label: 'Left dark circle',
              letter: 'L',
              score: sideScore('left'),
              severity: sideLevel(leftSeverity),
            },
            {
              side: 'right',
              label: 'Right dark circle',
              letter: 'R',
              score: sideScore('right'),
              severity: sideLevel(rightSeverity),
            },
          ].map(item => (
            <article
              className={`rounded-2xl border bg-surface-container-lowest p-4 ${item.severity && /severe/i.test(item.severity) ? 'border-rose-300' : item.severity && /moderate/i.test(item.severity) ? 'border-amber-300' : 'border-amber-100'}`}
              key={item.side}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-on-surface">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-bold ${item.side === 'left' ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-amber-300 bg-amber-50 text-amber-800'}`}
                  >
                    {item.letter}
                  </span>
                  {item.label}
                </div>
                {item.severity ? (
                  <span
                    className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${eyeSeverityTone(item.severity)}`}
                  >
                    {item.severity}
                  </span>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                <strong className="text-3xl font-bold text-on-surface">
                  {item.score ?? '—'}
                  {item.score === null || item.score === undefined ? null : (
                    <span className="ml-1 text-sm font-semibold text-on-surface-variant">
                      {'pts'}
                    </span>
                  )}
                </strong>
                {item.severity ? (
                  <span className="text-xs text-on-surface-variant">
                    {'Highest type level: '}
                    <strong className="text-on-surface">{item.severity}</strong>
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-5">
        <h4 className="mb-4 flex items-center gap-2 font-semibold text-on-surface">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
            <span className="material-symbols-outlined" data-icon="grid_view">
              grid_view
            </span>
          </span>
          {'Dark-circle types and severity by eye'}
        </h4>
        <div className="grid gap-3 lg:grid-cols-3">
          {types.map(type => (
            <article className={`rounded-2xl border p-4 ${type.tone}`} key={type.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2 font-semibold text-on-surface">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${type.iconTone}`}
                  >
                    <span className="material-symbols-outlined" data-icon={type.icon}>
                      {type.icon}
                    </span>
                  </span>
                  <span className="truncate">{type.en}</span>
                </div>
                <span className="rounded-md border border-current/20 bg-white/70 px-2 py-1 text-xs font-bold tracking-wide">
                  {type.label}
                </span>
              </div>
              <p className="mt-3 min-h-10 text-xs leading-5 text-on-surface-variant">
                {type.description}
              </p>
              <div className="mt-3 space-y-2">
                {[
                  {
                    key: 'left',
                    label: 'Left',
                    value: type.left,
                  },
                  {
                    key: 'right',
                    label: 'Right',
                    value: type.right,
                  },
                ].map(item => {
                  const level = eyeSeverityLabel(item.value);
                  return (
                    <div
                      className="flex items-center justify-between gap-2 rounded-xl border border-current/15 bg-white/80 px-3 py-2"
                      key={item.key}
                    >
                      <span className="text-xs font-medium text-on-surface">
                        {item.label} {'severity'}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${level ? eyeSeverityTone(level) : 'border-outline-variant/50 bg-surface-container-low text-on-surface-variant'}`}
                      >
                        {level || '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
function AnalysisModuleDescriptionGrid({
  snapshot,
  onAction,
  portrait,
  portraitAlt,
  activeAnalysisModuleId,
  onActiveAnalysisModuleChange,
}) {
  const modules = snapshot?.analysisModules || [];
  const [activeFilter, setActiveFilter] = React.useState('all');
  const [modulePickerOpen, setModulePickerOpen] = React.useState(false);
  const modulePickerTriggerRef = React.useRef(null);
  const modulePickerSelectedRef = React.useRef(null);
  const modulePickerCloseRef = React.useRef(null);
  const orderedModules = modules;
  const moduleState = module => {
    if (!module.available) return 'unavailable';

    // The skin-type quality score is a profile aid, not a concern score.
    const scores = (module.scoreRefs || [])
      .filter(ref => ref.id !== 'skin_type')
      .map(ref => ref.score?.value)
      .filter(value => value !== null && value !== undefined && value !== '')
      .map(Number)
      .filter(Number.isFinite);
    if (!scores.length) return 'profile';
    const lowestScore = Math.min(...scores);
    if (lowestScore < 60) return 'attention';
    if (lowestScore < 80) return 'watch';
    return 'good';
  };
  const moduleStateCopy = {
    attention: 'Needs attention',
    watch: 'Worth monitoring',
    good: 'Looking good',
    profile: 'Profile data',
    unavailable: 'No data',
  };
  const stateTone = {
    attention: 'border-red-200 bg-red-50 text-red-700',
    watch: 'border-amber-200 bg-amber-50 text-amber-800',
    good: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    profile: 'border-sky-200 bg-sky-50 text-sky-800',
    unavailable: 'border-outline-variant bg-surface-container-low text-on-surface-variant',
  };
  const stateDot = {
    attention: 'bg-red-500',
    watch: 'bg-amber-500',
    good: 'bg-emerald-500',
    profile: 'bg-sky-500',
    unavailable: 'bg-slate-400',
  };
  const filterOptions = [
    {
      id: 'attention',
      label: 'Needs attention',
      dot: 'bg-red-500',
      selectedTone: 'border-red-300 bg-red-50 text-red-800',
      idleTone: 'border-red-200/80 bg-red-50/50 text-red-700 hover:bg-red-50',
    },
    {
      id: 'watch',
      label: 'Worth monitoring',
      dot: 'bg-amber-500',
      selectedTone: 'border-amber-300 bg-amber-50 text-amber-900',
      idleTone: 'border-amber-200/80 bg-amber-50/50 text-amber-800 hover:bg-amber-50',
    },
  ].map(option => ({
    ...option,
    count:
      option.id === 'all'
        ? modules.length
        : modules.filter(module => moduleState(module) === option.id).length,
  }));
  const visibleModules = orderedModules.filter(module => {
    if (activeFilter === 'all') return true;
    return moduleState(module) === activeFilter;
  });
  const selectedModule =
    visibleModules.find(module => module.id === activeAnalysisModuleId) || visibleModules[0];
  const selectedModulePresentation = selectedModule
    ? ANALYSIS_MODULE_PRESENTATION[selectedModule.id] || {
        ordinal: '—',
        icon: 'data_usage',
      }
    : null;
  const selectedModuleState = selectedModule ? moduleState(selectedModule) : 'unavailable';
  const selectedModuleIndex = selectedModule
    ? orderedModules.findIndex(module => module.id === selectedModule.id) + 1
    : 0;
  React.useEffect(() => {
    if (!modulePickerOpen) return undefined;
    const trigger = modulePickerTriggerRef.current;
    const originalOverflow = document.body.style.overflow;
    const onKeyDown = event => {
      if (event.key === 'Escape') setModulePickerOpen(false);
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        document.querySelectorAll(
          '.analysis-module-picker-dialog button:not([disabled]), .analysis-module-picker-dialog a[href]'
        )
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    window.requestAnimationFrame(() =>
      (modulePickerSelectedRef.current || modulePickerCloseRef.current)?.focus()
    );
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', onKeyDown);
      trigger?.focus();
    };
  }, [modulePickerOpen]);
  if (!modules.length) return null;
  return (
    <section className="space-y-4" id="analysis-module-details">
      <div className="flex flex-col gap-4 border-b border-outline-variant/30 pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="h-6 w-2 rounded-full bg-stitch-primary" />
            <h2 className="font-headline-md text-lg text-on-background sm:text-headline-md">
              {snapshot?.copy?.moduleTitle || '8 skin analysis modules'}
            </h2>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-on-surface-variant">
            {snapshot?.copy?.moduleDescription ||
              'Clear summaries of visible skin findings and areas of focus.'}
          </p>
        </div>
        <div
          aria-label={'Filter modules by status'}
          className="flex max-w-full gap-1.5 overflow-x-auto pb-1"
          role="group"
        >
          {filterOptions.map(option => {
            const selected = activeFilter === option.id;
            return (
              <button
                aria-pressed={selected}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${selected ? option.selectedTone : option.idleTone}`}
                key={option.id}
                onClick={() =>
                  setActiveFilter(current => (current === option.id ? 'all' : option.id))
                }
                type="button"
              >
                {option.dot ? (
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${option.dot}`} />
                ) : null}
                {option.label}
                <span className="tabular-nums opacity-80">{option.count}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(285px,0.38fr)_minmax(0,1fr)] xl:gap-5">
        <div className="lg:hidden">
          <button
            aria-expanded={modulePickerOpen}
            aria-haspopup="dialog"
            aria-controls="analysis-module-picker-dialog"
            aria-label={`Choose analysis module, current: ${selectedModule ? analysisModuleName(selectedModule) : 'No module'}`}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-stitch-primary/30 bg-white px-3 py-2.5 text-left shadow-sm transition hover:border-stitch-primary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stitch-primary focus-visible:ring-offset-2"
            onClick={() => setModulePickerOpen(true)}
            ref={modulePickerTriggerRef}
            type="button"
          >
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-stitch-primary/15 bg-stitch-primary/10 text-stitch-primary"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-xl">
                {selectedModulePresentation?.icon || 'data_usage'}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-on-surface-variant">
                <span>{'Current module'}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {String(selectedModuleIndex).padStart(2, '0')} / {modules.length}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-sm font-bold text-on-surface">
                {selectedModule ? analysisModuleName(selectedModule) : 'No module available'}
              </span>
              {selectedModule ? (
                <span
                  className={`mt-1 inline-flex max-w-full items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs font-semibold ${stateTone[selectedModuleState]}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${stateDot[selectedModuleState]}`}
                    aria-hidden="true"
                  />
                  {moduleStateCopy[selectedModuleState]}
                </span>
              ) : null}
            </span>
            <span className="inline-flex min-h-10 min-w-[72px] shrink-0 items-center justify-center gap-1 rounded-lg bg-stitch-primary px-2.5 py-2 text-xs font-bold text-on-primary shadow-sm transition-colors hover:bg-primary-container">
              <span>{'Change'}</span>
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                expand_more
              </span>
            </span>
          </button>
        </div>

        <nav
          aria-label={'Skin analysis modules'}
          className="hidden min-w-0 rounded-xl border border-outline-variant/50 bg-surface-container-lowest p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] lg:block"
        >
          <div className="mb-2 flex items-center justify-between px-2 py-1">
            <h3 className="text-xs font-semibold text-on-surface-variant">{'Analysis modules'}</h3>
            <span className="text-xs text-on-surface-variant">
              {visibleModules.length} / {modules.length}
            </span>
          </div>
          <div className="flex flex-col gap-2 pb-1">
            {visibleModules.map(module => {
              const presentation = ANALYSIS_MODULE_PRESENTATION[module.id] || {
                ordinal: '—',
                icon: 'data_usage',
              };
              const state = moduleState(module);
              const selected = selectedModule?.id === module.id;
              return (
                <button
                  aria-pressed={selected}
                  className={`group flex min-w-[230px] flex-1 items-center gap-3 rounded-lg border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:min-w-0 ${selected ? 'border-primary bg-primary/5 shadow-[inset_3px_0_0_#00685f]' : 'border-outline-variant/40 bg-surface-container-lowest hover:border-primary/35 hover:bg-surface-container-low/60'}`}
                  key={module.id}
                  onClick={() => onActiveAnalysisModuleChange?.(module.id)}
                  type="button"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="material-symbols-outlined text-base text-primary"
                        data-icon={presentation.icon}
                      >
                        {presentation.icon}
                      </span>
                      <span className="break-words text-sm font-semibold leading-5 text-on-surface">
                        {analysisModuleName(module)}
                      </span>
                    </span>
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${stateTone[state]}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${stateDot[state]}`} />
                    {moduleStateCopy[state]}
                  </span>
                </button>
              );
            })}
          </div>
          {!visibleModules.length ? (
            <p className="rounded-lg bg-surface-container-low px-3 py-4 text-sm text-on-surface-variant">
              {'No modules match this filter.'}
            </p>
          ) : null}
        </nav>

        {selectedModule
          ? (module => {
              const description = ANALYSIS_MODULE_DESCRIPTIONS[module.id];
              const detailSections = module.detailSections || [];
              const scoreRefs = module.scoreRefs || [];
              const displayScoreRefs = scoreRefs.filter(ref => ref.id !== 'skin_type');
              const relatedScoreRefs =
                module.id === 'skinQuality'
                  ? scoreRefs
                  : ['acne', 'sensitivity'].includes(module.id)
                    ? []
                    : displayScoreRefs;
              const hasSpecificEvidenceLinks = ['skinQuality', 'acne', 'sensitivity'].includes(
                module.id
              );
              const showGeneralEvidenceLink = module.evidence?.layer && !hasSpecificEvidenceLinks;
              const showModuleFooter = showGeneralEvidenceLink || relatedScoreRefs.length > 0;
              const presentation = ANALYSIS_MODULE_PRESENTATION[module.id] || {
                ordinal: '—',
                icon: 'data_usage',
              };
              const state = moduleState(module);
              return (
                <article
                  className={`flex min-w-0 flex-col rounded-xl border border-outline-variant/50 bg-surface-container-lowest shadow-[0_1px_3px_rgba(15,23,42,0.04)] ${module.id === 'roughness' ? 'p-3 sm:p-4' : 'p-4 sm:p-6'}`}
                >
                  <div
                    className={`flex flex-col gap-3 border-b border-outline-variant/40 sm:flex-row sm:items-start sm:justify-between ${module.id === 'roughness' ? 'mb-4 pb-3' : 'mb-5 pb-4'}`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                        {presentation.ordinal}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="material-symbols-outlined text-lg text-primary"
                            data-icon={presentation.icon}
                          >
                            {presentation.icon}
                          </span>
                          <h3 className="text-xl font-semibold leading-tight text-on-surface">
                            {module.id === 'eye'
                              ? 'Detailed eye analysis (eye-area features and eye-bag/dark-circle types)'
                              : module.id === 'skinTone'
                                ? 'Skin tone analysis'
                                : module.id === 'pigmentation'
                                  ? 'Pigmentation analysis'
                                  : module.id === 'roughness'
                                    ? 'Roughness analysis (pores and micro-texture)'
                                    : analysisModuleName(module)}
                          </h3>
                          {['roughness', 'pigmentation', 'sensitivity', 'eye'].includes(
                            module.id
                          ) ? null : (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${module.id === 'acne' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : stateTone[state]}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${module.id === 'acne' ? 'bg-emerald-500' : stateDot[state]}`}
                              />
                              {module.id === 'acne' ? 'Analysis complete' : moduleStateCopy[state]}
                            </span>
                          )}
                        </div>
                        {description ? (
                          <p className="mt-2 max-w-3xl text-sm leading-6 text-on-surface-variant">
                            {module.id === 'eye'
                              ? 'Summarizes eye-bag findings, dark-circle score and type, and severity on each side.'
                              : module.id === 'roughness'
                                ? 'Reviews blackheads, pores and roughness to describe visible skin texture and pore appearance.'
                                : description.en}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {module.id !== 'skinQuality' &&
                  module.id !== 'roughness' &&
                  module.id !== 'pigmentation' &&
                  !['acne', 'sensitivity', 'aging', 'eye'].includes(module.id) &&
                  displayScoreRefs.length ? (
                    <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                      {displayScoreRefs.map(ref => {
                        const dimension = (snapshot?.scoreDimensions || []).find(
                          item => item.id === ref.id
                        );
                        return (
                          <div
                            className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-outline-variant/40 bg-surface-container-low px-3 py-2.5"
                            key={ref.id}
                          >
                            <span className="min-w-0 truncate text-xs text-on-surface-variant">
                              {dimension?.name || ref.id}
                            </span>
                            <span className="shrink-0 font-mono text-lg font-bold text-primary">
                              {ref.score?.value ?? '—'}
                              <span className="ml-1 font-sans text-xs font-medium text-on-surface-variant">
                                /100
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}

                  {module.available && detailSections.length ? (
                    module.id === 'skinQuality' ? (
                      <SkinQualityModuleBody
                        detailSections={detailSections}
                        module={module}
                        snapshot={snapshot}
                        onAction={onAction}
                      />
                    ) : module.id === 'skinTone' ? (
                      <SkinToneModuleBody detailSections={detailSections} module={module} />
                    ) : module.id === 'roughness' ? (
                      <RoughnessModuleBody
                        detailSections={detailSections}
                        module={module}
                        onAction={onAction}
                      />
                    ) : module.id === 'pigmentation' ? (
                      <PigmentationModuleBody module={module} onAction={onAction} />
                    ) : module.id === 'acne' ? (
                      <AcneModuleBody
                        detailSections={detailSections}
                        module={module}
                        onAction={onAction}
                        snapshot={snapshot}
                      />
                    ) : module.id === 'sensitivity' ? (
                      <SensitivityModuleBody
                        module={module}
                        onAction={onAction}
                        snapshot={snapshot}
                      />
                    ) : module.id === 'eye' ? (
                      <EyeModuleBody module={module} />
                    ) : module.id === 'aging' ? (
                      <AgingModuleBody
                        module={module}
                        onAction={onAction}
                        portrait={portrait}
                        portraitAlt={portraitAlt}
                      />
                    ) : (
                      <div
                        className={
                          module.id === 'eye'
                            ? 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3'
                            : ''
                        }
                      >
                        {detailSections.map(section => (
                          <AnalysisModuleSection
                            key={section.id}
                            section={section}
                            module={module}
                          />
                        ))}
                      </div>
                    )
                  ) : (
                    <div className="rounded-lg border border-dashed border-outline-variant bg-surface-container-low px-4 py-5 text-sm text-on-surface-variant">
                      {'The analysis is complete, but no detailed values are available.'}
                    </div>
                  )}

                  {showModuleFooter &&
                  !['roughness', 'pigmentation', 'aging', 'eye'].includes(module.id) ? (
                    <div className="mt-auto flex flex-col gap-3 border-t border-outline-variant/40 pt-4 lg:flex-row lg:items-center lg:justify-between">
                      {showGeneralEvidenceLink ? (
                        <a
                          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-stitch-primary transition-colors hover:text-primary-container"
                          href={'#maps'}
                          onClick={event => onAction?.(evidenceActionFor(module), event)}
                        >
                          {evidenceLabelFor(module)}
                          {null}
                          <span className="material-symbols-outlined text-sm" data-icon="east">
                            {'east'}
                          </span>
                        </a>
                      ) : null}
                      {relatedScoreRefs.length ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-on-surface-variant">
                            {'Related scores:'}
                          </span>
                          {relatedScoreRefs.map(ref => {
                            const dimension = (snapshot?.scoreDimensions || []).find(
                              item => item.id === ref.id
                            );
                            return (
                              <span
                                className="rounded border border-outline-variant/60 bg-surface-container-high px-2 py-0.5 text-xs font-medium text-on-surface"
                                key={ref.id}
                              >
                                {dimension?.name || ref.id}:
                                <strong className="font-mono text-stitch-primary">
                                  {ref.score?.value ?? '—'}
                                </strong>
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </article>
              );
            })(selectedModule)
          : null}
      </div>
      {modulePickerOpen ? (
        <div className="fixed inset-0 z-[90] flex items-end justify-center lg:hidden">
          <button
            aria-label={'Close module selector'}
            className="absolute inset-0 bg-slate-950/45"
            onClick={() => setModulePickerOpen(false)}
            type="button"
          />
          <section
            aria-labelledby="analysis-module-picker-title"
            aria-modal="true"
            id="analysis-module-picker-dialog"
            className="analysis-module-picker-dialog relative z-10 flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-outline-variant/60 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_36px_rgba(15,23,42,0.2)]"
            role="dialog"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-outline-variant/40 px-4 pb-3 pt-4">
              <div>
                <h3
                  className="text-base font-bold text-on-surface"
                  id="analysis-module-picker-title"
                >
                  {'Choose an analysis module'}
                </h3>
                <p className="mt-0.5 text-xs text-on-surface-variant">
                  {visibleModules.length} / {modules.length} {'modules'}
                </p>
              </div>
              <button
                aria-label={'Close'}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-container-low text-on-surface-variant transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => setModulePickerOpen(false)}
                ref={modulePickerCloseRef}
                type="button"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {visibleModules.map(module => {
                const presentation = ANALYSIS_MODULE_PRESENTATION[module.id] || {
                  ordinal: '—',
                  icon: 'data_usage',
                };
                const state = moduleState(module);
                const selected = selectedModule?.id === module.id;
                const moduleIndex = Math.max(
                  0,
                  orderedModules.findIndex(item => item.id === module.id)
                );
                return (
                  <button
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${selected ? 'border-primary bg-primary/5' : 'border-outline-variant/50 bg-white hover:bg-surface-container-low'}`}
                    key={module.id}
                    onClick={() => {
                      onActiveAnalysisModuleChange?.(module.id);
                      setModulePickerOpen(false);
                    }}
                    ref={selected ? modulePickerSelectedRef : undefined}
                    type="button"
                  >
                    <span className="w-7 shrink-0 text-center font-mono text-xs font-bold text-on-surface-variant">
                      {String(moduleIndex + 1).padStart(2, '0')}
                    </span>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {presentation.icon}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-on-surface">
                      {analysisModuleName(module)}
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold ${stateTone[state]}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${stateDot[state]}`}
                        aria-hidden="true"
                      />
                      {moduleStateCopy[state]}
                    </span>
                    {selected ? (
                      <span
                        className="material-symbols-outlined shrink-0 text-primary"
                        aria-hidden="true"
                      >
                        check
                      </span>
                    ) : null}
                  </button>
                );
              })}
              {!visibleModules.length ? (
                <p className="rounded-xl bg-surface-container-low px-3 py-4 text-sm text-on-surface-variant">
                  {'No modules match this filter.'}
                </p>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}
function SnapshotContent({
  onAction,
  report,
  portrait,
  portraitAlt,
  hideTopAdvisory,
  activeAnalysisModuleId,
  onActiveAnalysisModuleChange,
}) {
  const snapshot = report?.snapshot;
  const missingTime = 'Sampling time: Not available';
  const reportMeta = String(snapshot?.copy?.reportMeta || '').trim() || missingTime;
  const showTime = hideTopAdvisory
    ? reportMeta !== missingTime
    : Boolean(report?.report?.generatedAt);
  const cardSurface = hideTopAdvisory
    ? 'border-[#dce5e3] shadow-[0_1px_3px_rgba(15,23,42,0.04)]'
    : 'border-slate-200 shadow-[0_8px_24px_rgba(15,23,42,0.05)]';
  const focusItems = Array.isArray(snapshot?.topConcerns) ? snapshot.topConcerns.slice(0, 3) : [];
  const focusTones = focusItems.map(item => getScoreTone(item.score));
  const overallTone = getScoreTone(report?.overall?.score);
  const wellDomains = (snapshot?.scoreDimensionCards || snapshot?.scoreDimensions || [])
    .filter(domain => hasReading(domain.score))
    .sort((left, right) => right.score - left.score)
    .slice(0, 3);
  const scoreValue = Number(report?.overall?.score);
  const hasScore =
    report?.overall?.score !== null &&
    report?.overall?.score !== undefined &&
    Number.isFinite(scoreValue);
  const scoreWidth = `${Math.max(0, Math.min(100, hasScore ? scoreValue : 0))}%`;
  const scoreScale = snapshot?.copy?.scoreScale || ['0', '60', '80', '100'];
  const noValue = snapshot?.copy?.qualityNoValue || 'No result';
  const profile = snapshot?.profile || report?.profile || {};
  const qualityFields = snapshot?.quality?.fields || [];
  const faceRatioField = qualityFields[0];
  const hairOcclusionField = qualityFields[1];
  const orientationField = qualityFields[3];
  const [skinToneLabel = noValue, itaValue] = String(profile.skinTone || '').split(' · ');
  const [skinHueLabel = noValue, haValue] = String(profile.skinHue || '').split(' · ');
  const skinAge =
    report?.profile?.estimatedSkinAge?.value !== undefined &&
    report?.profile?.estimatedSkinAge?.value !== null
      ? `${report.profile.estimatedSkinAge.value} ${report.profile.estimatedSkinAge.unit || ''}`.trim()
      : profile.skinAge || noValue;
  return (
    <main
      className={`mx-auto w-full max-w-[1440px] space-y-space-xl px-4 pt-5 sm:px-6 lg:px-8 ${hideTopAdvisory ? 'pb-8' : 'pb-40 md:pt-6'}`}
    >
      <section className="space-y-space-md">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 border-b border-outline-variant/40 pb-space-sm">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <span className="font-label-sm text-label-sm text-stitch-primary tracking-widest uppercase">
                {brand.name} · 02
              </span>
              <span className="font-label-sm text-label-sm text-on-surface-variant">
                {snapshot?.copy?.sourceLabel || 'Skin analysis'}
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-background tracking-tight">
              {snapshot?.copy?.chapter || 'Skin snapshot & overview'}
            </h1>
          </div>
          {showTime && (
            <div className="flex items-center gap-2 text-on-surface-variant font-body-sm text-body-sm">
              <span
                className="material-symbols-outlined text-stitch-primary text-base"
                data-icon="schedule"
              >
                {'schedule'}
              </span>
              <span className="[overflow-wrap:anywhere]">{reportMeta}</span>
            </div>
          )}
        </div>
        <div className="grid w-full grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,2.08fr)_minmax(360px,1fr)]">
          <article
            className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white p-4 sm:p-6 ${cardSurface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-on-surface sm:text-xl">
                {snapshot?.copy?.overallTitle || 'Overall skin status'}
              </h2>
              <div
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${overallTone.badge}`}
              >
                <span className={`h-2 w-2 rounded-full ${overallTone.dot}`}></span>
                <span>{report.overall.status}</span>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-[minmax(82px,0.7fr)_minmax(0,1.3fr)] items-center gap-3 pt-4 sm:grid-cols-[minmax(150px,0.72fr)_minmax(0,1.65fr)] sm:gap-6">
              <div className="relative mx-auto w-full max-w-[230px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm sm:mx-0 sm:max-w-none">
                {portrait ? (
                  <Image
                    unoptimized
                    priority
                    width={300}
                    height={400}
                    className="aspect-[3/4] max-h-[390px] w-full object-cover object-center"
                    alt={portraitAlt || 'Portrait used for this skin analysis'}
                    src={portrait}
                  />
                ) : (
                  <div className="flex aspect-[3/4] max-h-[390px] items-center justify-center px-2 text-center text-xs text-on-surface-variant">
                    No portrait linked to this report
                  </div>
                )}
              </div>

              <div className="contents sm:block sm:min-w-0 sm:space-y-4 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-4 rounded-xl sm:border sm:border-slate-200 bg-white px-1 py-2 sm:gap-5 sm:px-5 sm:py-4">
                  <div
                    className="hidden h-[82px] w-[82px] shrink-0 place-items-center rounded-[50%] sm:grid p-[6px]"
                    style={{
                      background: `conic-gradient(#00685f ${hasScore ? Math.max(0, Math.min(100, scoreValue)) : 0}%, #e2e8f0 0)`,
                    }}
                    role="progressbar"
                    aria-label={snapshot?.copy?.overallTitle || 'Overall skin score'}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={hasScore ? scoreValue : undefined}
                  >
                    <div className="grid h-full w-full place-items-center rounded-[50%] bg-white text-xs font-bold text-on-surface">
                      {hasScore ? `${Math.round(scoreValue)}%` : '—'}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                      <span className="font-mono text-5xl font-semibold leading-none tracking-tight text-on-surface sm:text-6xl">
                        {hasScore ? scoreValue : '—'}
                      </span>
                      <span className="pb-1 text-sm text-on-surface-variant">/ 100</span>
                      <span className="mb-1 hidden sm:inline rounded-full border border-slate-200 px-2.5 py-1 text-xs font-semibold text-on-surface-variant">
                        Pro
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-on-surface-variant sm:text-sm">
                      {snapshot?.copy?.domainProgressDescription ||
                        'Higher scores indicate a more stable result.'}
                    </p>
                  </div>
                </div>

                <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-semibold text-on-surface">
                      {snapshot?.copy?.domainProgressTitle || 'Score range'}
                    </span>
                    <span className={`font-medium ${overallTone.accent}`}>
                      {hasScore ? `${scoreValue} / 100 · ${report.overall.status}` : noValue}
                    </span>
                  </div>
                  <div
                    className="relative h-3 rounded-full bg-[linear-gradient(90deg,#ef4444_0%,#f59e0b_60%,#10b981_80%,#0d9488_100%)]"
                    role="img"
                    aria-label={`${snapshot?.copy?.overallTitle || 'Overall skin score'}: ${hasScore ? `${scoreValue} / 100` : noValue}`}
                  >
                    {hasScore && (
                      <span
                        className="absolute top-1/2 h-4 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-slate-900 shadow"
                        style={{
                          left: scoreWidth,
                        }}
                      />
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-on-surface-variant">
                    {scoreScale.map(label => (
                      <span key={label}>{label}</span>
                    ))}
                  </div>
                </div>

                <div className="col-span-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-on-surface-variant">
                  <span className="font-semibold text-on-surface">{'Summary: '}</span>
                  {report.overall?.summary || noValue}
                </div>
              </div>
            </div>
          </article>

          <article
            className={`flex min-w-0 flex-col rounded-[22px] border bg-white p-4 sm:p-6 ${cardSurface}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-on-surface"
                  aria-hidden="true"
                >
                  <span className="material-symbols-outlined text-[22px]" data-icon="badge">
                    {'badge'}
                  </span>
                </span>
                <h2 className="text-lg font-semibold text-on-surface [overflow-wrap:anywhere]">
                  {snapshot?.copy?.profileTitle || 'Skin profile'}
                </h2>
              </div>
              <span className="max-w-full rounded-full border border-teal-100 bg-teal-50/80 px-2.5 py-1 text-xs font-medium text-teal-900 [overflow-wrap:anywhere]">
                {snapshot?.copy?.profileBadge || snapshot?.copy?.sourceLabel || 'Structured result'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {[
                [
                  snapshot?.copy?.skinType || 'Skin type',
                  report.profile?.skinType || profile.skinType,
                  'waves',
                ],
                [snapshot?.copy?.age || 'Skin age', skinAge, 'calendar_month'],
              ].map(([label, value, icon]) => (
                <div
                  className="min-w-0 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-3"
                  key={label}
                >
                  <dt className="flex items-center gap-2 text-xs font-medium text-slate-600">
                    <span
                      className="material-symbols-outlined text-[18px] text-slate-500"
                      aria-hidden="true"
                      data-icon={icon}
                    >
                      {icon}
                    </span>
                    {label}
                  </dt>
                  <dd className="mt-2 text-lg font-semibold text-on-surface [overflow-wrap:anywhere]">
                    {value || noValue}
                  </dd>
                </div>
              ))}
            </div>

            <div className="mt-3 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <span
                    className="material-symbols-outlined text-[18px] text-slate-600"
                    aria-hidden="true"
                    data-icon="palette"
                  >
                    {'palette'}
                  </span>
                  {snapshot?.copy?.skinTone || 'Skin tone & ITA'}
                </span>
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900">
                  {skinHueLabel}
                  {haValue ? ` · ${haValue}` : ''}
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-3">
                <span className="text-base font-semibold text-on-surface">{skinToneLabel}</span>
                <span className="font-mono text-sm font-semibold text-on-surface">
                  {itaValue || profile.skinTone || noValue}
                </span>
              </div>
              <div
                className="mt-3 h-2.5 rounded-full border border-white shadow-inner"
                style={{
                  background:
                    'linear-gradient(90deg, #f8dfd1 0%, #e5b69e 35%, #bd8263 68%, #75452f 100%)',
                }}
                role="img"
                aria-label={`${snapshot?.copy?.skinTone || 'Skin tone'}: ${skinToneLabel}, ${itaValue || noValue}`}
              />
            </div>

            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold">
                {snapshot?.quality?.title || 'Image quality signals'}
              </h3>
              <dl className="grid grid-cols-2 gap-2 [overflow-wrap:anywhere]">
                {[faceRatioField, hairOcclusionField, orientationField]
                  .filter(Boolean)
                  .map(field => (
                    <div
                      className="min-w-0 rounded-xl border border-slate-200/90 bg-slate-50/80 px-2 py-3 text-center last:odd:col-span-2 sm:px-3"
                      key={field.label}
                    >
                      <dt className="text-xs leading-4 text-slate-600">{field.label}</dt>
                      <dd className="mt-1 text-xs font-semibold leading-4 text-on-surface">
                        {field.value || noValue}
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>

            <a
              className="mt-4 inline-flex items-center justify-end gap-1 border-t border-slate-100 pt-4 text-sm font-semibold text-on-surface hover:text-stitch-primary"
              href="#domain-grid"
            >
              <span>{'View full skin profile'}</span>
              <span className="material-symbols-outlined text-base" data-icon="arrow_forward">
                {'arrow_forward'}
              </span>
            </a>
          </article>
        </div>
      </section>
      <section className="space-y-4">
        <div className="flex flex-col gap-2 border-b border-outline-variant/40 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="h-3.5 w-3.5 shrink-0 rounded-full bg-red-500 ring-4 ring-red-100"
                aria-hidden="true"
              />
              <h2 className="font-headline-md text-2xl font-bold tracking-tight text-on-background sm:text-3xl">
                {'Priority findings'}
              </h2>
              <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700">
                {'Score-ranked · up to 3 items'}
              </span>
            </div>
          </div>
          <p className="text-sm font-medium text-slate-500 sm:text-base">
            {'Lower-scoring findings are shown first.'}
          </p>
        </div>

        {focusItems.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {focusItems.slice(0, 3).map((item, index) => {
              const tone = focusTones[index] || SCORE_TONES.unavailable;
              const detailRows = (item.rows || []).filter(row => row?.[0] || row?.[1]).slice(0, 2);
              const scoreValue = Number(item.score);
              const hasScore = item.score != null && Number.isFinite(scoreValue);
              const concernIcon =
                {
                  skin_type: 'face_3',
                  oily_intensity: 'water_drop',
                  water: 'water_drop',
                  pores: 'blur_on',
                  blackhead: 'blur_on',
                  rough: 'texture',
                  acne: 'flare',
                  melanin: 'brightness_5',
                  sensitivity: 'warning',
                  wrinkle: 'gesture',
                  dark_circle: 'visibility',
                }[item.id] || 'priority_high';
              return (
                <article
                  className={`flex min-w-0 flex-col rounded-2xl border border-t-[5px] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] transition-shadow hover:shadow-[0_8px_20px_-4px_rgba(13,148,136,0.1)] sm:p-6 ${tone.card}`}
                  key={item.id || item.name || index}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="flex min-w-0 flex-wrap gap-1.5">
                      {detailRows.slice(0, 2).map(([label], tagIndex) => (
                        <span
                          className="max-w-full rounded-lg border border-primary/15 bg-primary/5 px-2.5 py-1.5 text-xs font-semibold text-primary [overflow-wrap:anywhere]"
                          key={`${label}-${tagIndex}`}
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${tone.badge}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-hidden="true" />
                      {item.severity || noValue}
                    </span>
                  </div>

                  <div className="mt-5 min-h-[6.25rem]">
                    <h3 className="flex items-center gap-2.5 text-xl font-bold leading-7 tracking-tight text-on-surface [overflow-wrap:anywhere] sm:text-2xl">
                      <span
                        className={`material-symbols-outlined shrink-0 text-[26px] ${tone.accent}`}
                        aria-hidden="true"
                        data-icon={concernIcon}
                      >
                        {concernIcon}
                      </span>
                      <span>{item.name || noValue}</span>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-base leading-6 text-slate-600">
                      {item.summary || 'No additional details for this finding.'}
                    </p>
                  </div>

                  <div className={`mt-5 rounded-2xl border p-4 sm:p-5 ${tone.soft}`}>
                    {detailRows.length ? (
                      <dl className="divide-y divide-current/10">
                        {detailRows.map(([label, value], rowIndex) => (
                          <div
                            className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0 [overflow-wrap:anywhere]"
                            key={`${label || 'detail'}-${rowIndex}`}
                          >
                            <dt className="min-w-0 text-base text-slate-600">{label || noValue}</dt>
                            <dd className="ml-auto max-w-full text-right text-base font-bold tabular-nums text-on-surface">
                              {value ?? noValue}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="text-base text-slate-600">{'No regional details available'}</p>
                    )}
                    <div className="mt-4 flex items-end justify-between gap-3 border-t border-current/10 pt-4">
                      <span className="text-base font-semibold text-slate-600">
                        {snapshot?.copy?.totalScoreLabel || 'Overall score'}
                      </span>
                      <strong
                        className={`font-mono text-4xl font-bold leading-none tabular-nums sm:text-5xl ${tone.accent}`}
                      >
                        {hasScore ? item.score : '—'}
                        <span className="ml-1.5 text-base font-medium text-slate-400">/ 100</span>
                      </strong>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 sm:pt-5">
                    <span className="text-sm font-medium text-slate-500">Related map</span>
                    <a
                      className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-base font-bold text-slate-900 [overflow-wrap:anywhere] transition-colors hover:text-primary"
                      href={item.evidence?.layer ? '#maps' : '#domain-grid'}
                      onClick={
                        item.evidence?.layer
                          ? event => onAction?.(evidenceActionFor(item), event)
                          : undefined
                      }
                    >
                      {evidenceLabelFor(item)}
                      <span
                        className="material-symbols-outlined text-base"
                        aria-hidden="true"
                        data-icon="arrow_forward"
                      >
                        arrow_forward
                      </span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-5 py-8 text-center text-sm text-on-surface-variant">
            {'There are no priority findings for this scan.'}
          </div>
        )}
      </section>
      {wellDomains.length > 0 && (
        <section className="bg-gradient-to-r from-[#F0FDF4] via-[#F7FEE7]/40 to-white rounded-xl border border-[#BBF7D0] p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] flex items-center justify-center text-[#15803D] shadow-xs border border-[#86EFAC]">
                <span className="material-symbols-outlined text-xl" data-icon="sentiment_satisfied">
                  {'sentiment_satisfied'}
                </span>
              </div>
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-headline-sm text-headline-sm text-[#14532D]">
                    {'Areas doing well'}
                  </h2>
                  <span className="font-label-sm text-label-sm bg-[#DCFCE7] text-[#15803D] px-2 py-0.5 rounded font-bold border border-[#86EFAC]">
                    {'Protect existing strengths'}
                  </span>
                </div>
                <p className="font-body-sm text-body-sm text-[#166534] mt-0.5">
                  {'These are the strongest areas in this analysis.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-label-sm text-label-sm bg-white text-[#15803D] px-3.5 py-1.5 rounded-full border border-[#86EFAC] font-bold shadow-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span>
                {`${wellDomains.length} highest-scoring ${wellDomains.length === 1 ? 'dimension' : 'dimensions'}`}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            {wellDomains.map(domain => (
              <div
                key={domain.id}
                className="bg-white/95 rounded-xl p-4 border border-[#BBF7D0] hover:border-[#86EFAC] hover:shadow-md transition-all flex flex-col justify-between shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1 [overflow-wrap:anywhere]">
                    <span className="font-title-sm text-title-sm text-on-surface font-semibold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#16A34A]"></span>
                      {domain.name || noValue}
                    </span>
                    <span
                      className={`font-label-sm text-label-sm border px-2 py-0.5 rounded-full font-bold ${getScoreTone(domain.score).badge}`}
                    >
                      {domain.status || noValue}
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {domain.summary || noValue}
                  </p>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-label-sm text-label-sm text-outline">
                    {snapshot?.copy?.dataReturned || 'Analysis complete'}
                  </span>
                  <div className="text-right">
                    <span className="font-headline-sm text-headline-sm text-[#15803D] font-bold font-mono">
                      {formatReading(domain.score)}
                    </span>
                    <span className="text-xs text-on-surface-variant ml-0.5">{'Health score'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
      <ScoreDimensionDetailGrid snapshot={snapshot} />
      <AnalysisModuleDescriptionGrid
        snapshot={snapshot}
        onAction={onAction}
        portrait={portrait}
        portraitAlt={portraitAlt}
        activeAnalysisModuleId={activeAnalysisModuleId}
        onActiveAnalysisModuleChange={onActiveAnalysisModuleChange}
      />
    </main>
  );
}

export default function SkinSnapshot({ hideTopAdvisory = false, ...props }) {
  return (
    <>
      <SnapshotContent {...props} hideTopAdvisory={hideTopAdvisory} />
      <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-outline-variant/60 bg-white/95 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <span className="hidden min-w-0 text-sm font-semibold text-on-surface-variant md:block">
            Step 2 · Skin snapshot
          </span>
          <div className="grid w-full min-w-0 grid-cols-2 gap-2 md:w-auto">
            <button
              type="button"
              onClick={() => props.onAction('maps')}
              className="action primary min-w-0 px-2 sm:px-4"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                map
              </span>
              Skin maps
            </button>
            <button
              type="button"
              onClick={() => props.onAction('routine')}
              className="action min-w-0 px-2 sm:px-4"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                spa
              </span>
              Care plan
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
