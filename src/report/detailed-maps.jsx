/* eslint-disable @next/next/no-img-element -- Local data and blob images must retain their natural sizes for coordinate overlays. */
import React from 'react';
import CoordinateOverlay from '../shared/roi-overlay';
import {
  getRoiLayers,
  MAP_DIMENSION_DEFINITIONS,
  ROI_POINT_MARKER_FIELDS,
} from '../adapters/skin-evidence';

const FIVE_LAYER_TITLES = {
  title: 'Five-Layer Evidence Breakdown',
  subtitle: 'Five-Layer Evidence Explanation Protocol',
  measured: 'What Was Measured',
  meaning: 'What It Means',
  factors: 'Possible Influencing Factors',
  action: 'What You Can Do',
  boundary: 'What This Cannot Tell You',
};

const FIVE_LAYER_LABELS = {
  rawMetric: 'RAW METRIC',
  interpretation: 'INTERPRETATION',
  factors: 'FACTORS',
  actions: 'SUGGESTED ACTIONS',
  boundary: 'NOT A DIAGNOSIS',
  appearance: 'Appearance',
  dailyCare: 'Daily care',
  generalCare: 'General care',
  misconception: 'Interpretation limits',
  limitations: 'Use limitations',
  professional: 'Professional advice',
  evidenceNote:
    'These results are based on this photo. Explanations and care suggestions are for everyday reference.',
  noApiContent: 'There is no related information to show yet.',
};

const STEP3_STATUS_COPY = {
  loaded: 'Analysis ready',
  missing: 'No image available',
  notReturned: 'Unavailable',
  noLayers: 'No views available for this dimension',
};

const STEP3_BOUNDARY_COPY = {
  notice:
    'This is not a diagnosis. Do not use it to self-medicate or replace an in-person consultation.',
  next: 'Continue to care plan (Step 4)',
  careShown: 'Care suggestions below are for everyday reference.',
  careMissing: 'There are no care suggestions for this result yet.',
  trace: 'Data sources and evidence',
};

function ApiConcernStatements({ advice = [], fields = [], emptyContent }) {
  const groups = advice
    .map(concern => {
      const statements = fields.flatMap(field => {
        const values = concern[field.key] || [];
        if (!values.length && field.useSummary && concern.summary) {
          return [{ label: field.label, text: concern.summary }];
        }
        return values.map(text => ({ label: field.label, text }));
      });
      return { ...concern, statements, references: concern.references || [] };
    })
    .filter(group => group.statements.length > 0);

  if (!groups.length) {
    return (
      <p className="font-body-sm text-body-sm text-on-surface-variant pl-8 leading-relaxed">
        {emptyContent}
      </p>
    );
  }

  return (
    <div className="space-y-2 pl-8" data-preserve-api-text="true">
      {groups.map(group => (
        <section className="space-y-1.5" key={group.concernId}>
          {advice.length > 1 && (
            <p className="font-label-sm text-label-sm font-semibold text-on-surface">
              {group.displayName}
            </p>
          )}
          {group.statements.map((statement, index) => (
            <div className="space-y-0.5" key={`${group.concernId}-${index}`}>
              {fields.length > 1 && (
                <p className="font-label-sm text-body-sm text-on-surface-variant">
                  {statement.label}
                </p>
              )}
              <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
                {statement.text}
              </p>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

function ApiConcernReferences({ advice = [], title }) {
  const groups = advice.filter(concern => concern.references?.length);
  if (!groups.length) return null;

  const renderReferences = references =>
    references.map((reference, index) => {
      let href = null;
      try {
        const referenceUrl =
          reference.url ||
          (reference.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${reference.pmid}/` : null);
        const url = new URL(referenceUrl);
        if (url.protocol === 'https:' && !url.username && !url.password) href = url.href;
      } catch {
        href = null;
      }
      const label = reference.title || 'PubMed reference';
      return (
        <li
          className="text-xs leading-5 text-on-surface-variant"
          key={`${reference.pmid || reference.url || label}-${index}`}
        >
          {href ? (
            <a
              className="font-medium text-stitch-primary underline decoration-stitch-primary/30 underline-offset-2 hover:decoration-stitch-primary"
              href={href}
              rel="noreferrer"
              target="_blank"
            >
              {label}
            </a>
          ) : (
            <span>{label}</span>
          )}
        </li>
      );
    });

  return (
    <section className="mt-3 rounded-xl border border-outline-variant bg-surface-container-low/60 p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-on-surface">
        <span className="material-symbols-outlined text-lg text-stitch-primary" aria-hidden="true">
          {'menu_book'}
        </span>
        {title}
      </h3>
      <div className="space-y-3">
        {groups.map(concern => (
          <section
            className="border-t border-outline-variant/60 pt-2 first:border-0 first:pt-0"
            key={concern.concernId}
          >
            <ul className="space-y-1.5">{renderReferences(concern.references.slice(0, 3))}</ul>
            {concern.references.length > 3 ? (
              <details className="mt-1.5">
                <summary className="min-h-8 cursor-pointer py-1 text-xs font-semibold text-stitch-primary">
                  {`View ${concern.references.length - 3} more references`}
                </summary>
                <ul className="space-y-1.5 pt-1">
                  {renderReferences(concern.references.slice(3))}
                </ul>
              </details>
            ) : null}
          </section>
        ))}
      </div>
    </section>
  );
}

function MobileMapsView({
  onAction,
  advisory,
  angleLabel,
  originalAlt,
  selectedView,
  selectedLayer,
  selectedAvailable,
  selectedOriginal,
  setLoadedPortrait,
  selectedOverlayImage,
  selectedCoordinateLayers,
  coordinateViewBox,
  selectedCoordinateCount,
  measuredDescription,
  measuredMetrics,
  userFacingLayerDescription,
  activeAngle,
  availableAngles,
  setActiveAngle,
  setActiveDimensionId,
  dimensionGroups,
  angleViews,
  activeDimensionLayers,
  visibleDimensionId,
  availableInDimension,
  isViewAvailable,
  selectView,
  layerTabClass,
  viewKindIcon,
  viewKindLabel,
  metricRows,
  metricTone,
  metricWidth,
  fiveLayerTitles,
  labels,
  statusCopy,
  boundaryCopy,
  hasReportedCareAdvice,
  hasTechnicalCopy,
  visualAvailable,
}) {
  const [evidenceOpen, setEvidenceOpen] = React.useState(false);
  const closeButtonRef = React.useRef(null);
  const evidenceButtonRef = React.useRef(null);

  React.useEffect(() => {
    if (!evidenceOpen) return undefined;
    const originalOverflow = document.body.style.overflow;
    const trigger = evidenceButtonRef.current;
    const onKeyDown = event => {
      if (event.key === 'Escape') setEvidenceOpen(false);
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', onKeyDown);
      trigger?.focus();
    };
  }, [evidenceOpen]);

  const trapSheetFocus = event => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll(
        'a[href], button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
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

  const mobileCopy = (value, fallback) => {
    const copy = String(value || '').trim();
    return copy && !hasTechnicalCopy(copy) ? copy : fallback;
  };
  const metricDescription = index => {
    const value = [selectedLayer.summary, selectedLayer.measured, selectedLayer.action][index];
    return mobileCopy(value, '');
  };
  const compactDimensionLabels = {
    hydration: 'Hydration',
    sensitivity: 'Redness',
    pigmentation: 'Pigment',
    texture: 'Texture',
    pores_blackheads: 'Pores',
    eye_area: 'Eye area',
    oil_balance: 'Oil',
    blemishes: 'Blemishes',
    lines_wrinkles: 'Wrinkles',
  };

  return (
    <div className="maps-mobile-view md:hidden">
      <div className="maps-mobile-controls">
        <div className="maps-mobile-dimensions" aria-label={'Analysis dimensions'}>
          <button
            type="button"
            aria-pressed={visibleDimensionId === 'all'}
            className={`maps-mobile-chip ${visibleDimensionId === 'all' ? 'is-active' : ''}`}
            onClick={() => setActiveDimensionId('all')}
          >
            <span>{'All'}</span>
            <span className="maps-mobile-chip-count">
              {angleViews.filter(view => isViewAvailable(view.id)).length}/{angleViews.length}
            </span>
          </button>
          {dimensionGroups.map(group => (
            <button
              key={group.id}
              type="button"
              aria-pressed={visibleDimensionId === group.id}
              aria-label={`${group.label} ${availableInDimension(group)}/${group.maps.length}`}
              className={`maps-mobile-chip ${visibleDimensionId === group.id ? 'is-active' : ''}`}
              onClick={() => {
                setActiveDimensionId(group.id);
                const first = group.maps.find(item => isViewAvailable(item.id)) || group.maps[0];
                if (first) selectView(first.id, undefined, group.id);
              }}
            >
              <span>{compactDimensionLabels[group.id] || group.label}</span>
              <span className="maps-mobile-chip-count">
                {availableInDimension(group)}/{group.maps.length}
              </span>
            </button>
          ))}
        </div>
        <div className="maps-mobile-layers" aria-label={'Results in this dimension'}>
          {activeDimensionLayers.length ? (
            activeDimensionLayers.map(item => (
              <button
                key={item.id}
                type="button"
                aria-label={`${item.label || item.sourceField} · ${viewKindLabel(item.kind)}`}
                data-view-id={item.id}
                data-view-kind={item.kind}
                aria-pressed={selectedView.id === item.id}
                className={`${layerTabClass(item.id)} maps-mobile-layer`}
                onClick={event => selectView(item.id, event)}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {viewKindIcon(item.kind)}
                </span>
                <span className="max-w-[9rem] truncate">{item.label || item.sourceField}</span>
                {!isViewAvailable(item.id) && (
                  <span className="maps-mobile-unavailable">{statusCopy.notReturned}</span>
                )}
              </button>
            ))
          ) : (
            <span className="px-2 py-1 text-xs text-on-surface-variant">
              {'No layers in this dimension'}
            </span>
          )}
        </div>
      </div>

      <section className="maps-mobile-stage" aria-label={'Skin analysis image'}>
        <div className="maps-mobile-stage-title">
          <span className="maps-mobile-status-dot" />
          <span>{selectedView.title || selectedView.label || 'Skin analysis result'}</span>
          <span className="maps-mobile-stage-kind">{viewKindLabel(selectedView.kind)}</span>
        </div>
        {selectedOriginal ? (
          <img
            key={selectedOriginal}
            alt={originalAlt}
            className="maps-mobile-portrait"
            src={selectedOriginal}
            onLoad={event => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              if (naturalWidth > 0 && naturalHeight > 0) {
                setLoadedPortrait({
                  src: selectedOriginal,
                  width: naturalWidth,
                  height: naturalHeight,
                });
              }
            }}
          />
        ) : !selectedOverlayImage ? (
          <div className="maps-mobile-empty">
            <span className="material-symbols-outlined" aria-hidden="true">
              image_not_supported
            </span>
            <p>{'No source photo or analysis layer is available.'}</p>
            <p>{'Choose a view with an image to continue.'}</p>
          </div>
        ) : null}
        {selectedOverlayImage && (
          <img
            alt={selectedLayer.label || selectedLayer.title || 'Skin analysis image overlay'}
            className="maps-mobile-image-overlay"
            src={selectedOverlayImage}
            style={{
              mixBlendMode: selectedLayer.overlayBlendMode || 'normal',
              opacity: selectedLayer.overlayOpacity ?? 0.9,
            }}
          />
        )}
        {selectedCoordinateLayers.length > 0 && coordinateViewBox && (
          <CoordinateOverlay
            layers={selectedCoordinateLayers}
            color={selectedView.color}
            pointMarkerFields={ROI_POINT_MARKER_FIELDS}
            fineStrokes
            viewBox={coordinateViewBox}
            label={selectedView.label}
          />
        )}
        {!selectedAvailable && (
          <div className="maps-mobile-unavailable-overlay" role="status">
            <span className="material-symbols-outlined" aria-hidden="true">
              image_not_supported
            </span>
            <p>{'No analysis result is available for this view.'}</p>
          </div>
        )}
        {selectedView.kind === 'coordinates' && selectedAvailable && (
          <div className="maps-mobile-marker-count">
            {`${selectedCoordinateCount} marked locations`}
          </div>
        )}
        {availableAngles.length > 1 && (
          <div className="maps-mobile-angle-controls" role="tablist" aria-label={'Photo angle'}>
            {availableAngles.map(angle => (
              <button
                key={angle}
                type="button"
                role="tab"
                aria-selected={activeAngle === angle}
                onClick={() => setActiveAngle(angle)}
              >
                {angleLabel(angle)}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="maps-mobile-summary" aria-label={'Current analysis summary'}>
        <div className="maps-mobile-summary-heading">
          <div className="min-w-0">
            <p className="maps-mobile-eyebrow">{'STEP 3 · DETAILED ANALYSIS'}</p>
            <h1>{selectedView.title || selectedView.label || 'Skin analysis result'}</h1>
            <p className="maps-mobile-summary-description">{userFacingLayerDescription}</p>
          </div>
          <span className={`maps-mobile-result-status ${selectedAvailable ? '' : 'is-missing'}`}>
            <span className="maps-mobile-status-dot" />
            {selectedAvailable ? statusCopy.loaded : statusCopy.missing}
          </span>
        </div>
        {metricRows.length ? (
          <div className="maps-mobile-metrics">
            {metricRows.map((metric, index) => {
              const tone = metricTone(metric);
              return (
                <article className="maps-mobile-metric" key={`${metric[0]}-${index}`}>
                  <div className="maps-mobile-metric-top">
                    <span>{metric[0]}</span>
                    <span
                      className="maps-mobile-status-dot"
                      style={{ backgroundColor: tone.color }}
                    />
                  </div>
                  <p>
                    <strong>{metric[1]}</strong>
                    {metric[2] ? <span>{metric[2]}</span> : null}
                  </p>
                  <div className="maps-mobile-meter">
                    <span style={{ width: metricWidth(metric), backgroundColor: tone.color }} />
                  </div>
                  {metricDescription(index) ? <small>{metricDescription(index)}</small> : null}
                </article>
              );
            })}
          </div>
        ) : selectedView.kind !== 'coordinates' ? (
          <p className="maps-mobile-no-metrics">{'No measurements are available.'}</p>
        ) : null}
        {selectedView.kind === 'coordinates' && selectedAvailable && (
          <p className="maps-mobile-coordinate-note">
            {coordinateSummary(selectedCoordinateCount, selectedView.label)}
          </p>
        )}
        <div className="maps-mobile-summary-actions">
          <button
            type="button"
            className="maps-mobile-previous-button"
            aria-label={'Overview'}
            onClick={event => onAction?.('2. Skin Snapshot & Overview', event)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_back
            </span>
            <span>{'Overview'}</span>
          </button>
          <button
            ref={evidenceButtonRef}
            type="button"
            className="maps-mobile-evidence-button"
            onClick={() => setEvidenceOpen(true)}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              menu_book
            </span>
            <span>Evidence</span>
            <span className="material-symbols-outlined" aria-hidden="true">
              expand_less
            </span>
          </button>
          <button
            type="button"
            className="maps-mobile-report-button"
            aria-label={'View the skincare routine, Step 4'}
            onClick={event => onAction?.('4. Skincare Routine & Care Plan', event)}
          >
            <span>{'Care plan'}</span>
            <span className="material-symbols-outlined" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        </div>
      </section>

      {evidenceOpen && (
        <div className="maps-mobile-sheet-layer">
          <button
            className="maps-mobile-sheet-backdrop"
            type="button"
            aria-label={'Close evidence details'}
            onClick={() => setEvidenceOpen(false)}
          />
          <section
            className="maps-mobile-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="maps-mobile-sheet-title"
            onKeyDown={trapSheetFocus}
          >
            <div className="maps-mobile-sheet-handle" aria-hidden="true">
              <span />
            </div>
            <header className="maps-mobile-sheet-header">
              <div className="min-w-0">
                <h2 id="maps-mobile-sheet-title">{fiveLayerTitles.title}</h2>
                <p>{fiveLayerTitles.subtitle}</p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="maps-mobile-sheet-close"
                aria-label={'Close'}
                onClick={() => setEvidenceOpen(false)}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  close
                </span>
              </button>
            </header>
            <div className="maps-mobile-sheet-content">
              <p className="maps-mobile-evidence-note">{labels.evidenceNote}</p>
              <MobileEvidenceCard
                number="1"
                title={fiveLayerTitles.measured}
                badge={labels.rawMetric}
              >
                <p>{measuredDescription}</p>
                {measuredMetrics && <p className="maps-mobile-raw-metric">{measuredMetrics}</p>}
              </MobileEvidenceCard>
              <MobileEvidenceCard
                number="2"
                title={fiveLayerTitles.meaning}
                badge={labels.interpretation}
              >
                <ApiConcernStatements
                  advice={selectedLayer.concernAdvice}
                  fields={[
                    { key: 'appearanceExplanation', label: labels.appearance, useSummary: true },
                  ]}
                  emptyContent={labels.noApiContent}
                />
              </MobileEvidenceCard>
              <MobileEvidenceCard number="3" title={fiveLayerTitles.factors} badge={labels.factors}>
                <ApiConcernStatements
                  advice={selectedLayer.concernAdvice}
                  fields={[{ key: 'relatedFactors', label: '' }]}
                  emptyContent={labels.noApiContent}
                />
              </MobileEvidenceCard>
              <MobileEvidenceCard
                number="4"
                title={fiveLayerTitles.action}
                badge={labels.actions}
                emphasis
              >
                <ApiConcernStatements
                  advice={selectedLayer.concernAdvice}
                  fields={[
                    { key: 'dailyCare', label: labels.dailyCare },
                    { key: 'generalCare', label: labels.generalCare },
                  ]}
                  emptyContent={labels.noApiContent}
                />
              </MobileEvidenceCard>
              <MobileEvidenceCard
                number="5"
                title={fiveLayerTitles.boundary}
                badge={labels.boundary}
                warning
              >
                <ApiConcernStatements
                  advice={selectedLayer.concernAdvice}
                  fields={[
                    { key: 'misconceptionBoundary', label: labels.misconception },
                    { key: 'useLimitations', label: labels.limitations },
                    { key: 'professionalEvaluation', label: labels.professional },
                  ]}
                  emptyContent={labels.noApiContent}
                />
                <p className="mt-3 font-body-sm text-body-sm text-on-surface-variant">
                  {boundaryCopy.notice}
                </p>
              </MobileEvidenceCard>
              <ApiConcernReferences
                advice={selectedLayer.concernAdvice}
                title={boundaryCopy.trace}
              />
              <details className="maps-mobile-advisory">
                <summary>{'Cosmetic advisory and result status'}</summary>
                <p>{advisory}</p>
                <p>{reportStatusForMobile(visualAvailable, statusCopy)}</p>
              </details>
            </div>
            <footer className="maps-mobile-sheet-footer">
              <p>{hasReportedCareAdvice ? boundaryCopy.careShown : boundaryCopy.careMissing}</p>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}

function MobileEvidenceCard({ number, title, badge, children, emphasis = false, warning = false }) {
  return (
    <section
      className={`maps-mobile-evidence-card ${emphasis ? 'is-emphasis' : ''} ${warning ? 'is-warning' : ''}`}
    >
      <header>
        <span className="maps-mobile-evidence-number">{number}</span>
        <h3>{title}</h3>
        <span className="maps-mobile-evidence-badge">{badge}</span>
      </header>
      <div className="maps-mobile-evidence-body">{children}</div>
    </section>
  );
}

function coordinateSummary(count, label) {
  return `${label || 'Marked locations'}: ${count}`;
}

function reportStatusForMobile(available, statusCopy) {
  return `Current layer status: ${available ? statusCopy.loaded : statusCopy.missing}`;
}

function AnalysisViews({ onAction, layer, report, portraits = {} }) {
  const evidence = report?.mapAnalysis || {};
  const fiveLayerTitles = FIVE_LAYER_TITLES;
  const labels = FIVE_LAYER_LABELS;
  const statusCopy = STEP3_STATUS_COPY;
  const boundaryCopy = STEP3_BOUNDARY_COPY;
  const availableViews = evidence.analysisViews || [];
  // Preserve canonical catalog IDs while retaining compatibility with links
  // that still point to the earlier combined-view IDs.
  const viewById = Object.fromEntries(availableViews.map(view => [view.id, view]));
  availableViews.forEach(view => {
    (view.aliases || []).forEach(alias => {
      if (!viewById[alias]) viewById[alias] = view;
    });
  });
  const [activeAngle, setActiveAngle] = React.useState('front');
  const isViewAvailableAtAngle = view => {
    if (!view?.available) return false;
    if (view.kind === 'coordinates') {
      return Boolean(
        portraits[activeAngle] && view.roiId && view.roi?.angles?.[activeAngle]?.available
      );
    }
    if (view.kind === 'roi') return Boolean(view.imagesByAngle?.[activeAngle]);
    return !view.availableAngles || view.availableAngles.includes(activeAngle);
  };
  const angleViews = availableViews;
  const requestedView = viewById[layer];
  const selectedView =
    requestedView || angleViews.find(isViewAvailableAtAngle) || angleViews[0] || {};
  const selectedLayer = selectedView.layerId
    ? { ...(evidence[selectedView.layerId] || {}), ...selectedView }
    : selectedView;
  const hasReportedCareAdvice = (selectedLayer.concernAdvice || []).some(
    concern => (concern.dailyCare || []).length > 0 || (concern.generalCare || []).length > 0
  );
  const dimensionGroups = Object.entries(MAP_DIMENSION_DEFINITIONS).map(([id, definition]) => ({
    id,
    label: definition.en,
    maps: angleViews.filter(item => (item.dimensionIds || [item.dimensionId]).includes(id)),
  }));
  const [activeDimensionId, setActiveDimensionId] = React.useState('all');
  const derivedDimensionId = selectedView.dimensionId || selectedView.domain;
  const visibleDimensionId =
    activeDimensionId === 'all' || dimensionGroups.some(group => group.id === activeDimensionId)
      ? activeDimensionId
      : derivedDimensionId || 'all';
  // A layer chosen under All can activate a dimension beyond the edge of the strip.
  // Move only the strip so the photo stays in place.
  const mapsRoot = React.useRef(null);
  React.useEffect(() => {
    const selected = mapsRoot.current.querySelectorAll('button[aria-pressed="true"]');
    for (const button of selected) {
      const strip = button.parentElement;
      if (!button.offsetWidth || strip.scrollWidth <= strip.clientWidth) continue;
      const { left, right } = button.getBoundingClientRect();
      const bounds = strip.getBoundingClientRect();
      if (left < bounds.left || right > bounds.right) {
        strip.scrollLeft += (left + right - bounds.left - bounds.right) / 2;
      }
    }
  }, [visibleDimensionId, selectedView.id]);
  const activeDimension = dimensionGroups.find(item => item.id === visibleDimensionId);
  const activeDimensionLayers =
    visibleDimensionId === 'all' ? angleViews : activeDimension?.maps || [];
  const availableAngles = ['front', 'left', 'right'].filter(angle => Boolean(portraits[angle]));
  const selectedOriginal =
    selectedView.baseCompatible === false ? '' : portraits[activeAngle] || '';
  const [loadedPortrait, setLoadedPortrait] = React.useState(null);
  const imageStage = React.useRef(null);
  const [canExpand, setCanExpand] = React.useState(false);
  React.useEffect(() => {
    setCanExpand(Boolean(document.fullscreenEnabled && imageStage.current?.requestFullscreen));
  }, []);
  const portraitMatchesSelection = loadedPortrait?.src === selectedOriginal;
  const coordinateViewBox = portraitMatchesSelection
    ? `0 0 ${loadedPortrait.width} ${loadedPortrait.height}`
    : null;
  const selectedAvailable = isViewAvailableAtAngle(selectedView);
  const selectedOverlayImage =
    selectedAvailable && selectedView.kind === 'map' ? selectedView.image || '' : '';
  const selectedLayerSummary = String(selectedLayer.summary || '').trim();
  const hasTechnicalCopy = value =>
    /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/i.test(String(value || '')) ||
    /\b(?:api|roi|interface|endpoint|response)\b/i.test(String(value || '')) ||
    Boolean(selectedView.sourceField && String(value || '').includes(selectedView.sourceField));
  const userCopy = (value, fallback) => {
    const copy = String(value || '').trim();
    return copy && !hasTechnicalCopy(copy) ? copy : fallback;
  };
  const summaryHasTechnicalField = hasTechnicalCopy(selectedLayerSummary);
  const userFacingLayerDescription =
    selectedLayerSummary && !summaryHasTechnicalField
      ? selectedLayerSummary
      : selectedAvailable
        ? selectedView.kind === 'coordinates'
          ? 'Marks the areas highlighted by this analysis on the photo for easy review.'
          : 'Shows the areas highlighted by this analysis for an easier review.'
        : 'No image or markers are available for this analysis.';
  const selectedCoordinateLayers =
    selectedAvailable && selectedView.kind === 'coordinates'
      ? getRoiLayers(selectedView.roi, activeAngle)
      : [];
  const selectedCoordinateCount = selectedAvailable
    ? (selectedView.roi?.angles?.[activeAngle]?.count ?? 0)
    : 0;
  const measuredDescription =
    selectedView.kind === 'coordinates'
      ? userFacingLayerDescription
      : userCopy(selectedLayer.measured, 'No measurements are available for this result.');
  const measuredMetrics =
    selectedView.kind === 'coordinates'
      ? selectedAvailable && coordinateSummary(selectedCoordinateCount, selectedView.label)
      : selectedLayer.metrics?.map(metric => metric.join(': ')).join(' · ');
  const isViewAvailable = target => isViewAvailableAtAngle(viewById[target]);
  const selectView = (nextView, event, dimensionId) => {
    const view = viewById[nextView];
    setActiveDimensionId(
      dimensionId ||
        ((view?.dimensionIds || [view?.dimensionId]).includes(activeDimensionId)
          ? activeDimensionId
          : view?.dimensionId || null)
    );
    onAction?.(nextView, event);
  };
  const topTabClass = target =>
    `px-3.5 py-1.5 rounded-full font-label-md text-label-md whitespace-nowrap transition-colors ${visibleDimensionId === target ? 'bg-stitch-primary text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'}`;
  const layerTabClass = target =>
    `layer-tab whitespace-nowrap flex-shrink-0 px-3 py-2 text-xs sm:text-label-md font-label-md rounded-lg transition-all flex items-center gap-1.5 ${selectedView.id === target ? 'bg-stitch-primary text-on-primary shadow-sm' : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container'} ${isViewAvailable(target) ? '' : 'opacity-75'}`;
  const viewKindIcon = kind =>
    kind === 'photo'
      ? 'photo_camera'
      : kind === 'coordinates'
        ? 'location_on'
        : kind === 'roi'
          ? 'polyline'
          : 'layers';
  const angleLabel = angle => ({ front: 'Front', left: 'Left side', right: 'Right side' })[angle];
  const originalAlt = angleLabel(activeAngle) + ' · Original photo';
  const viewKindLabel = kind =>
    ({ photo: 'Original photo', coordinates: 'Facial markers', roi: 'Area outline' })[kind] ||
    'Distribution map';
  const metricScale = metric => {
    const value = metric?.[1];
    const unit = String(metric?.[2] || '').toLowerCase();
    const numeric = Number.parseFloat(String(value ?? '').replace(/[^0-9.]/g, ''));
    if (!Number.isFinite(numeric)) return null;
    if (unit.includes('level')) {
      return numeric <= 5 ? numeric * 20 : numeric;
    }
    if (unit.includes('confidence')) {
      return numeric <= 1 ? numeric * 100 : numeric;
    }
    return numeric;
  };
  const metricWidth = metric => {
    const numeric = metricScale(metric);
    return `${Math.max(8, Math.min(100, numeric || 0))}%`;
  };
  const metricTone = metric => {
    const numeric = metricScale(metric);
    if (numeric === null) return { color: '#64748b', level: 'unknown' };
    if (numeric >= 70) return { color: '#ba1a1a', level: 'high' };
    if (numeric >= 40) return { color: '#996000', level: 'medium' };
    return { color: '#00685f', level: 'low' };
  };
  const metricRows = selectedLayer.metrics || [];
  const metricNotes = [selectedLayer.summary, selectedLayer.measured, selectedLayer.action];
  const availableInDimension = group => group.maps.filter(isViewAvailableAtAngle).length;
  const advisory =
    'This analysis is for cosmetic skincare guidance only. It does not replace an examination by a dermatologist.';
  return (
    <main
      ref={mapsRoot}
      className="detailed-maps-root flex-1 w-full px-margin-md md:px-margin py-space-md max-w-full space-y-space-md"
    >
      <MobileMapsView
        onAction={onAction}
        advisory={advisory}
        angleLabel={angleLabel}
        originalAlt={originalAlt}
        selectedView={selectedView}
        selectedLayer={selectedLayer}
        selectedAvailable={selectedAvailable}
        selectedOriginal={selectedOriginal}
        setLoadedPortrait={setLoadedPortrait}
        selectedOverlayImage={selectedOverlayImage}
        selectedCoordinateLayers={selectedCoordinateLayers}
        coordinateViewBox={coordinateViewBox}
        selectedCoordinateCount={selectedCoordinateCount}
        measuredDescription={measuredDescription}
        measuredMetrics={measuredMetrics}
        userFacingLayerDescription={userFacingLayerDescription}
        activeAngle={activeAngle}
        availableAngles={availableAngles}
        setActiveAngle={setActiveAngle}
        setActiveDimensionId={setActiveDimensionId}
        dimensionGroups={dimensionGroups}
        angleViews={angleViews}
        activeDimensionLayers={activeDimensionLayers}
        visibleDimensionId={visibleDimensionId}
        availableInDimension={availableInDimension}
        isViewAvailable={isViewAvailable}
        selectView={selectView}
        layerTabClass={layerTabClass}
        viewKindIcon={viewKindIcon}
        viewKindLabel={viewKindLabel}
        metricRows={metricRows}
        metricTone={metricTone}
        metricWidth={metricWidth}
        fiveLayerTitles={fiveLayerTitles}
        labels={labels}
        statusCopy={statusCopy}
        boundaryCopy={boundaryCopy}
        hasReportedCareAdvice={hasReportedCareAdvice}
        hasTechnicalCopy={hasTechnicalCopy}
        visualAvailable={Boolean(report?.mapAnalysis?.visual?.result)}
      />
      <div className="hidden space-y-space-md md:block">
        <div className="stitch-clinical-advisory bg-surface-container-low border border-outline-variant rounded-xl p-space-sm md:px-space-md flex items-start sm:items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm">
            <span
              className="material-symbols-outlined text-stitch-primary text-xl flex-shrink-0"
              data-icon="info"
            >
              {'info'}
            </span>
            <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
              {advisory}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-label-sm bg-surface-container-lowest border border-outline-variant text-stitch-primary flex-shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-stitch-primary animate-pulse"></span>
            {report?.mapAnalysis?.visual?.result ? statusCopy.loaded : statusCopy.missing}
          </span>
        </div>
        <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
          <div className="flex min-w-0 flex-col gap-1 px-space-sm py-space-xs">
            <span className="shrink-0 px-2 pt-1 font-label-sm text-xs font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
              {'Analysis dimensions'}
            </span>
            <div
              aria-label={'Analysis dimensions'}
              className="flex min-w-0 items-center gap-space-sm overflow-x-auto scrollbar-none"
            >
              <button
                aria-pressed={visibleDimensionId === 'all'}
                className={topTabClass('all')}
                onClick={() => setActiveDimensionId('all')}
              >
                {`All · ${angleViews.filter(isViewAvailableAtAngle).length}/${angleViews.length}`}
              </button>
              {dimensionGroups.map(group => (
                <button
                  key={group.id}
                  aria-pressed={visibleDimensionId === group.id}
                  className={topTabClass(group.id)}
                  onClick={() => {
                    setActiveDimensionId(group.id);
                    const first =
                      group.maps.find(item => isViewAvailable(item.id)) || group.maps[0];
                    if (first) selectView(first.id, undefined, group.id);
                  }}
                >
                  {group.label}
                  <span className="ml-1 text-xs opacity-70">
                    {`${availableInDimension(group)}/${group.maps.length}`}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-outline-variant bg-surface-container-low/50 px-space-md py-space-sm">
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex shrink-0 items-center justify-between gap-3 sm:w-32 sm:flex-col sm:items-start sm:gap-0">
                <span className="font-label-sm text-xs font-semibold uppercase tracking-[0.08em] text-on-surface-variant">
                  {'Results in this dimension'}
                </span>
                <span className="text-xs text-on-surface-variant">
                  {`${activeDimensionLayers.length} results`}
                </span>
              </div>
              <div
                aria-label={'Results in this dimension'}
                className="flex min-w-0 items-center gap-1.5 overflow-x-auto scrollbar-none"
              >
                {activeDimensionLayers.length ? (
                  activeDimensionLayers.map(item => (
                    <button
                      key={item.id}
                      aria-label={`${item.label || item.sourceField} · ${viewKindLabel(item.kind)}`}
                      className={`${layerTabClass(item.id)} min-h-11 border px-2.5 py-1.5 ${selectedView.id === item.id ? 'border-stitch-primary' : 'border-transparent'}`}
                      data-view-id={item.id}
                      data-view-kind={item.kind}
                      id={item.id}
                      aria-pressed={selectedView.id === item.id}
                      onClick={event => selectView(item.id, event)}
                      type="button"
                    >
                      <span
                        className="material-symbols-outlined text-[16px]"
                        data-icon={viewKindIcon(item.kind)}
                      >
                        {viewKindIcon(item.kind)}
                      </span>
                      <span>
                        <span data-preserve-api-text="true">{item.label || item.sourceField}</span>
                      </span>
                      {!isViewAvailableAtAngle(item) && (
                        <span className="text-xs text-slate-500">{statusCopy.notReturned}</span>
                      )}
                    </button>
                  ))
                ) : (
                  <span className="px-2 text-xs text-on-surface-variant">
                    {statusCopy.noLayers}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
          <section className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md shadow-sm flex flex-col space-y-space-md">
            <div className="flex flex-col gap-space-sm border-b border-outline-variant pb-space-sm">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-headline-sm text-headline-sm text-on-surface">
                    <span data-preserve-api-text="true">
                      {userCopy(selectedView.title, 'Skin analysis result')}
                    </span>
                  </h2>
                </div>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  {userFacingLayerDescription}
                </p>
              </div>
            </div>
            <div
              ref={imageStage}
              className="relative w-full aspect-[4/3] bg-surface-container-highest rounded-lg overflow-hidden border border-outline-variant select-none group"
            >
              <div className="absolute inset-0 w-full h-full bg-surface-container-highest">
                {selectedOriginal ? (
                  <img
                    key={selectedOriginal}
                    alt={originalAlt}
                    className="w-full h-full object-contain"
                    src={selectedOriginal}
                    onLoad={event => {
                      const { naturalWidth, naturalHeight } = event.currentTarget;
                      if (naturalWidth > 0 && naturalHeight > 0) {
                        setLoadedPortrait({
                          src: selectedOriginal,
                          width: naturalWidth,
                          height: naturalHeight,
                        });
                      }
                    }}
                  />
                ) : !selectedOverlayImage ? (
                  <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                    <div className="max-w-xs rounded-lg border border-outline-variant bg-surface-container-lowest/90 px-4 py-3 shadow-sm">
                      <p className="font-title-sm text-title-sm text-on-surface">
                        {'No original photo or visible layer is available for this analysis.'}
                      </p>
                      <p className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
                        {'Choose a view with an image to continue.'}
                      </p>
                    </div>
                  </div>
                ) : null}
                {selectedOverlayImage && (
                  <img
                    alt={
                      selectedLayer.label || selectedLayer.title || 'Skin analysis image overlay'
                    }
                    className="pointer-events-none absolute inset-0 h-full w-full object-contain"
                    src={selectedOverlayImage}
                    style={{
                      mixBlendMode: selectedLayer.overlayBlendMode || 'normal',
                      opacity: selectedLayer.overlayOpacity ?? 0.9,
                    }}
                  />
                )}
                <div className="absolute inset-0 pointer-events-none">
                  <span
                    className="material-symbols-outlined absolute top-3 left-3 text-stitch-primary text-base opacity-70 drop-shadow-sm"
                    data-icon="filter_center_focus"
                  >
                    {'filter_center_focus'}
                  </span>
                  <span
                    className="material-symbols-outlined absolute bottom-3 left-3 text-stitch-primary text-base opacity-70 drop-shadow-sm"
                    data-icon="straighten"
                  >
                    {'straighten'}
                  </span>
                  <span
                    className="material-symbols-outlined absolute top-3 right-3 text-stitch-primary text-base opacity-70 drop-shadow-sm"
                    data-icon="center_focus_strong"
                  >
                    {'center_focus_strong'}
                  </span>
                  <div className="absolute bottom-3 right-3 bg-inverse-surface/80 text-inverse-on-surface px-2.5 py-1 rounded text-xs font-mono backdrop-blur-xs flex items-center gap-1.5 shadow-sm border border-outline/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-secondary-container animate-pulse"></span>
                    <span className="">
                      {selectedOverlayImage
                        ? 'Analysis markers · overlay shown'
                        : selectedView.kind === 'coordinates'
                          ? 'Facial markers'
                          : selectedOriginal
                            ? 'Original photo'
                            : 'No original photo linked'}
                    </span>
                  </div>
                </div>
              </div>
              {selectedCoordinateLayers.length > 0 && coordinateViewBox && (
                <CoordinateOverlay
                  layers={selectedCoordinateLayers}
                  color={selectedView.color}
                  pointMarkerFields={ROI_POINT_MARKER_FIELDS}
                  fineStrokes
                  viewBox={coordinateViewBox}
                  label={selectedView.label}
                />
              )}
              {!selectedAvailable && (
                <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 px-5 text-center backdrop-blur-[1px]">
                  <div className="max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest/95 px-5 py-4 shadow-sm">
                    <span
                      className="material-symbols-outlined text-on-surface-variant"
                      aria-hidden="true"
                    >
                      {'image_not_supported'}
                    </span>
                    <p className="mt-1 font-title-sm text-title-sm text-on-surface">
                      {'No analysis result is available for this view.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
            {(selectedView.kind === 'coordinates' || availableAngles.length > 1) && (
              <div className="space-y-space-sm rounded-lg border border-outline-variant bg-surface-container-low p-space-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-label-sm text-label-sm uppercase tracking-[0.08em] text-on-surface-variant">
                      {'Facial markers and camera angles'}
                    </p>
                    <p className="mt-0.5 font-body-sm text-body-sm text-on-surface-variant">
                      {selectedView.kind === 'coordinates'
                        ? 'Markers highlight the areas relevant to this result.'
                        : 'Switch photo angles to review the face from different views.'}
                    </p>
                  </div>
                  {availableAngles.length > 1 && (
                    <div
                      className="flex items-center gap-1"
                      role="tablist"
                      aria-label="Photo viewing angle"
                    >
                      {availableAngles.map(angle => (
                        <button
                          key={angle}
                          type="button"
                          role="tab"
                          aria-selected={activeAngle === angle}
                          className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${activeAngle === angle ? 'border-stitch-primary bg-stitch-primary text-on-primary' : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-stitch-primary/50 hover:text-stitch-primary'}`}
                          onClick={() => setActiveAngle(angle)}
                        >
                          {angleLabel(angle)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {selectedView.kind === 'coordinates' && (
                  <p className="text-body-sm text-on-surface-variant">
                    {selectedAvailable
                      ? `${selectedView.roi?.angles?.[activeAngle]?.count || 0} areas are marked in this photo.`
                      : 'There are no position markers to show for this photo.'}
                  </p>
                )}
              </div>
            )}
            {metricRows.length > 0 && (
              <div className="grid grid-cols-3 gap-space-sm pt-space-xs">
                {metricRows.map((metric, index) => {
                  const note = userCopy(metricNotes[index], '');
                  const tone = metricTone(metric);
                  return (
                    <div
                      key={index}
                      className="min-w-0 break-words bg-surface-container-low border border-outline-variant rounded-lg p-space-sm flex flex-col"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          <span data-preserve-api-text="true">{metric[0]}</span>
                        </span>
                        <span
                          className="w-2 h-2 rounded-full"
                          data-metric-tone={tone.level}
                          style={{ backgroundColor: tone.color }}
                        ></span>
                      </div>
                      <div className="flex flex-wrap items-baseline gap-1 mt-1">
                        <span className="font-title-md text-title-md font-bold text-on-surface">
                          {metric[1]}
                        </span>
                        <span className="font-body-sm text-body-sm text-on-surface-variant">
                          {metric[2]}
                        </span>
                      </div>
                      <div className="w-full bg-outline-variant h-1.5 rounded-full mt-2 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          data-metric-tone={tone.level}
                          style={{
                            width: metricWidth(metric),
                            backgroundColor: tone.color,
                          }}
                        ></div>
                      </div>
                      {note && (
                        <span className="text-xs font-body-sm text-on-surface-variant mt-1.5">
                          {note}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {canExpand && (selectedOriginal || selectedOverlayImage) && (
              <div className="flex items-center justify-end px-1">
                <button
                  className="px-3 py-1.5 rounded-lg border border-outline-variant hover:border-stitch-primary/40 bg-surface-container-lowest text-stitch-primary hover:bg-surface-container-low font-label-sm text-label-sm flex items-center gap-1.5 transition-all shadow-xs"
                  type="button"
                  onClick={() =>
                    imageStage.current.requestFullscreen().catch(() => setCanExpand(false))
                  }
                >
                  <span className="material-symbols-outlined text-base" data-icon="fullscreen">
                    {'fullscreen'}
                  </span>
                  <span className="">Expand view</span>
                </button>
              </div>
            )}
          </section>
          <section className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md shadow-sm flex flex-col justify-between space-y-space-md">
            <div>
              <div className="flex items-center justify-between border-b border-outline-variant pb-space-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">
                      {fiveLayerTitles.title}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-label-sm bg-stitch-primary/10 text-stitch-primary border border-stitch-primary/20">
                      <span data-preserve-api-text="true">
                        {selectedLayer.badge || activeDimension?.label || 'Analysis result'}
                      </span>
                    </span>
                  </div>
                  <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
                    {fiveLayerTitles.subtitle}
                  </p>
                  <p className="mt-1 text-body-sm leading-4 text-on-surface-variant">
                    {labels.evidenceNote}
                  </p>
                </div>
                <span
                  className="material-symbols-outlined text-stitch-primary text-2xl"
                  data-icon="menu_book"
                >
                  {'menu_book'}
                </span>
              </div>
              <div className="mt-space-md space-y-3">
                <div className="bg-surface-container-low/50 rounded-xl p-3 border border-outline-variant/80 hover:border-stitch-primary/40 transition-colors shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-stitch-primary text-on-primary font-label-sm text-xs flex items-center justify-center font-bold shadow-xs">
                        {'1'}
                      </span>
                      <span className="font-title-sm text-title-sm text-on-surface font-semibold">
                        {fiveLayerTitles.measured}
                      </span>
                    </div>
                    <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-stitch-primary/10 border border-stitch-primary/20 text-stitch-primary font-semibold">
                      {labels.rawMetric}
                    </span>
                  </div>
                  <p
                    className="font-body-sm text-body-sm text-on-surface-variant pl-8 leading-relaxed"
                    data-preserve-api-text="true"
                  >
                    {measuredDescription}
                    {measuredMetrics && (
                      <span className="mt-1 block w-fit font-mono font-semibold text-stitch-primary bg-surface-container-lowest border border-stitch-primary/30 px-1.5 py-0.5 rounded text-xs">
                        {measuredMetrics}
                      </span>
                    )}
                  </p>
                </div>
                <div className="bg-surface-container-low/50 rounded-xl p-3 border border-outline-variant/80 hover:border-stitch-primary/40 transition-colors shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-stitch-primary text-on-primary font-label-sm text-xs flex items-center justify-center font-bold shadow-xs">
                        {'2'}
                      </span>
                      <span className="font-title-sm text-title-sm text-on-surface font-semibold">
                        {fiveLayerTitles.meaning}
                      </span>
                    </div>
                    <span className="text-xs font-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                      {labels.interpretation}
                    </span>
                  </div>
                  <ApiConcernStatements
                    advice={selectedLayer.concernAdvice}
                    fields={[
                      {
                        key: 'appearanceExplanation',
                        label: labels.appearance,
                        useSummary: true,
                      },
                    ]}
                    emptyContent={labels.noApiContent}
                  />
                </div>
                <div className="bg-surface-container-low/50 rounded-xl p-3 border border-outline-variant/80 hover:border-stitch-primary/40 transition-colors shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-stitch-primary text-on-primary font-label-sm text-xs flex items-center justify-center font-bold shadow-xs">
                        {'3'}
                      </span>
                      <span className="font-title-sm text-title-sm text-on-surface font-semibold">
                        {fiveLayerTitles.factors}
                      </span>
                    </div>
                    <span className="text-xs font-label-sm text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-full">
                      {labels.factors}
                    </span>
                  </div>
                  <ApiConcernStatements
                    advice={selectedLayer.concernAdvice}
                    fields={[{ key: 'relatedFactors', label: '' }]}
                    emptyContent={labels.noApiContent}
                  />
                </div>
                <div className="bg-surface-container-low rounded-xl p-3 border-2 border-stitch-primary/40 shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-stitch-primary text-on-primary font-label-sm text-xs flex items-center justify-center font-bold shadow-xs">
                        {'4'}
                      </span>
                      <span className="font-title-sm text-title-sm text-stitch-primary font-bold">
                        {fiveLayerTitles.action}
                      </span>
                    </div>
                    <span className="text-xs font-label-sm bg-stitch-primary text-on-primary px-2 py-0.5 rounded-full font-semibold shadow-xs">
                      {labels.actions}
                    </span>
                  </div>
                  <ApiConcernStatements
                    advice={selectedLayer.concernAdvice}
                    fields={[
                      { key: 'dailyCare', label: labels.dailyCare },
                      { key: 'generalCare', label: labels.generalCare },
                    ]}
                    emptyContent={labels.noApiContent}
                  />
                </div>
                <div className="bg-error-container/20 rounded-xl p-3 border border-error/40 shadow-xs">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-error text-on-error font-label-sm text-xs flex items-center justify-center font-bold shadow-xs">
                        {'5'}
                      </span>
                      <span className="font-title-sm text-title-sm text-error font-bold">
                        {fiveLayerTitles.boundary}
                      </span>
                    </div>
                    <span className="text-xs font-label-sm text-error bg-error-container/40 px-2 py-0.5 rounded-full font-semibold">
                      {labels.boundary}
                    </span>
                  </div>
                  <ApiConcernStatements
                    advice={selectedLayer.concernAdvice}
                    fields={[
                      {
                        key: 'misconceptionBoundary',
                        label: labels.misconception,
                      },
                      { key: 'useLimitations', label: labels.limitations },
                      {
                        key: 'professionalEvaluation',
                        label: labels.professional,
                      },
                    ]}
                    emptyContent={labels.noApiContent}
                  />
                  <p className="font-body-sm text-body-sm text-on-surface-variant pl-8 leading-relaxed">
                    <strong className="text-error font-semibold">{boundaryCopy.notice}</strong>
                  </p>
                </div>
              </div>
              <ApiConcernReferences
                advice={selectedLayer.concernAdvice}
                title={boundaryCopy.trace}
              />
            </div>
            <div className="pt-space-sm border-t border-outline-variant flex flex-col gap-2">
              <button
                className="w-full py-3 px-space-md bg-stitch-primary hover:bg-primary-container text-on-primary font-title-sm text-title-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                onClick={event => onAction?.('4. Skincare Routine & Care Plan', event)}
              >
                <span className="">{boundaryCopy.next}</span>
                <span className="material-symbols-outlined text-lg" data-icon="arrow_forward">
                  {'arrow_forward'}
                </span>
              </button>
              <div className="flex items-center justify-center gap-1 text-center font-body-sm text-xs text-on-surface-variant">
                <span
                  className="material-symbols-outlined text-stitch-primary text-xs"
                  data-icon="auto_awesome"
                >
                  {'auto_awesome'}
                </span>
                <span className="">
                  {hasReportedCareAdvice ? boundaryCopy.careShown : boundaryCopy.careMissing}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default function DetailedMapsPage({ onAction, layer = 'layerPore', report, portraits }) {
  return (
    <div
      className="derma-pro-page stitch-migrated-page min-h-dvh bg-[#faf8ff] text-[#131b2e]"
      data-selected-layer={layer}
    >
      <AnalysisViews onAction={onAction} layer={layer} report={report} portraits={portraits} />
    </div>
  );
}
