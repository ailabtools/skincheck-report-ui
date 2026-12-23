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
  noLayers: 'No views available for this report.',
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

// Keep shared maps in both groups, but visit them only once in reading order.
function groupViews(views) {
  const groups = new Map(
    Object.entries(MAP_DIMENSION_DEFINITIONS).map(([id, definition]) => [
      id,
      { id, label: definition.en, maps: [] },
    ])
  );
  for (const view of views) {
    for (const id of view.dimensionIds || [view.dimensionId || view.domain]) {
      if (!groups.has(id)) {
        groups.set(id, { id, label: view.dimensionLabel || view.label, maps: [] });
      }
      groups.get(id).maps.push(view);
    }
  }
  return [...groups.values()].filter(group => group.maps.length);
}

const DESKTOP_QUERY = '(min-width: 1024px)';

function subscribeToDesktop(onChange) {
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

// The photo form can change the available height without resizing the viewport.
function observeToolbar(resize) {
  const toolbar = document.querySelector('header.no-print');
  if (!toolbar) return;
  const observer = new ResizeObserver(resize);
  observer.observe(toolbar);
  return observer;
}

function LayerDirectory({
  groups,
  activeGroup,
  selectedView,
  selectView,
  viewKindIcon,
  viewKindLabel,
  current,
  total,
  move,
  collapsed,
  onToggle,
}) {
  const sidebarRef = React.useRef(null);
  const listRef = React.useRef(null);
  const activeItemRef = React.useRef(null);
  const groupId = activeGroup.id;
  const activeCollapsed = Boolean(collapsed[groupId]);

  // Account for the header until it scrolls away. Keep the visible part of
  // the report in place when the next layer has a shorter evidence panel.
  React.useEffect(() => {
    const sidebar = sidebarRef.current;
    const reader = sidebar.parentElement;
    const fit = () => {
      const { top, height: readerHeight } = reader.getBoundingClientRect();
      const height = window.innerHeight;
      const inset = 16;
      sidebar.style.maxHeight = `${Math.max(180, height - Math.max(inset, top) - inset)}px`;
      // Reserve room for the expanded directory without pushing the footer away on scroll.
      const reserve = Math.min(readerHeight, Math.min(height * 1.25, height - top) - inset);
      reader.style.minHeight = `${Math.max(height - 2 * inset, reserve)}px`;
    };
    fit();
    const observer = observeToolbar(fit);
    window.addEventListener('scroll', fit, { passive: true });
    window.addEventListener('resize', fit);
    return () => {
      observer?.disconnect();
      reader.style.removeProperty('min-height');
      window.removeEventListener('scroll', fit);
      window.removeEventListener('resize', fit);
    };
  }, []);

  React.useEffect(() => {
    const list = listRef.current;
    const item = activeItemRef.current;
    if (!list || !item || activeCollapsed) return;

    // Keep the selection visible as the sticky directory resizes after a step change.
    const reveal = () => {
      const bounds = list.getBoundingClientRect();
      const row = item.getBoundingClientRect();
      if (row.top < bounds.top) list.scrollTop += row.top - bounds.top - 4;
      else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom + 4;
    };
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [groupId, selectedView.id, activeCollapsed]);

  const focus =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#209d90]';
  const arrow = `${focus} inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#cddedb] bg-white text-lg text-[#00685f] transition-colors hover:border-[#80b5ad] hover:bg-[#e9f6f3]`;

  return (
    <nav
      ref={sidebarRef}
      data-sidebar
      aria-label="Analysis dimensions"
      className="sticky top-4 flex max-h-[calc(100dvh-2rem)] min-w-0 flex-col self-start overflow-hidden rounded-xl border border-[#cadbd9] bg-white shadow-sm"
    >
      <div className="flex shrink-0 items-center gap-1.5 border-b border-[#dce7e5] bg-[#f5faf9] p-2.5">
        <span className="font-semibold text-sm text-[#24443f]">Layers</span>
        <span
          role="status"
          aria-atomic="true"
          className="mr-auto text-xs font-semibold tabular-nums text-[#426862]"
        >
          <span className="sr-only">{selectedView.label} </span>
          <span data-progress>
            {current + 1} / {total}
          </span>
        </span>
        {total > 1 && (
          <>
            <button
              type="button"
              data-direction="prev"
              aria-label="Prev"
              title="Prev"
              aria-keyshortcuts="ArrowLeft"
              className={arrow}
              onClick={() => move(-1)}
            >
              <span aria-hidden="true">←</span>
            </button>
            <button
              type="button"
              data-direction="next"
              aria-label="Next"
              title="Next"
              aria-keyshortcuts="ArrowRight"
              className={arrow}
              onClick={() => move(1)}
            >
              <span aria-hidden="true">→</span>
            </button>
          </>
        )}
      </div>
      <div
        ref={listRef}
        data-layer-list
        className="min-h-0 divide-y divide-[#e5eceb] overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:#b3ccc7_transparent]"
      >
        {groups.map(group => {
          const active = group.id === groupId;
          const expanded = !collapsed[group.id];
          const listId = `layers-${group.id}`;
          return (
            <div key={group.id} className="px-1.5 py-1">
              <button
                type="button"
                data-dimension-id={group.id}
                aria-expanded={expanded}
                aria-controls={listId}
                onClick={() => onToggle(group.id)}
                className={`${focus} flex min-h-9 w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-[13px] font-semibold leading-4 transition-colors hover:bg-[#f1f7f6] ${active ? 'text-[#00685f]' : 'text-[#253f3c]'}`}
              >
                <span
                  aria-hidden="true"
                  className={`material-symbols-outlined shrink-0 text-base transition-transform ${expanded ? '' : '-rotate-90'}`}
                >
                  expand_more
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{group.label}</span>
                <span
                  data-count
                  className={`min-w-5 rounded-full px-1 text-center text-[11px] leading-5 tabular-nums ${active ? 'bg-[#d7f2ec] text-[#00685f]' : 'bg-[#eef3f3] text-[#516966]'}`}
                >
                  {group.maps.length}
                </span>
              </button>
              <div id={listId} hidden={!expanded} className="space-y-0.5 pb-1">
                {group.maps.map(view => {
                  const selected = active && view.id === selectedView.id;
                  return (
                    <button
                      key={view.id}
                      ref={selected ? activeItemRef : null}
                      type="button"
                      data-view-id={view.id}
                      data-view-kind={view.kind}
                      aria-pressed={selected}
                      aria-label={`${view.label || view.sourceField} · ${viewKindLabel(view.kind)}`}
                      onClick={() => selectView(view, group.id)}
                      className={`${focus} flex min-h-9 w-full scroll-mt-11 scroll-mb-1 items-center gap-2 rounded-lg py-1.5 pl-5 pr-2 text-left text-xs leading-[17px] transition-colors ${
                        selected
                          ? 'bg-[#00685f] font-semibold text-white'
                          : 'font-medium text-[#435b59] hover:bg-[#eef7f5] hover:text-[#00685f]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`material-symbols-outlined shrink-0 text-[16px] ${selected ? 'text-white' : 'text-[#648680]'}`}
                      >
                        {viewKindIcon(view.kind)}
                      </span>
                      <span className="min-w-0 whitespace-normal [overflow-wrap:anywhere]">
                        {view.label || view.sourceField}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </nav>
  );
}

function LayerNavigation({
  groups,
  activeGroup,
  views,
  selectedView,
  selectView: onSelect,
  viewKindLabel,
  viewKindIcon,
}) {
  const desktop = React.useSyncExternalStore(
    subscribeToDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false
  );
  const navRef = React.useRef(null);
  const [collapsed, setCollapsed] = React.useState({});
  const toggleGroup = id => {
    setCollapsed(previous => ({ ...previous, [id]: !previous[id] }));
  };
  const selectView = (view, groupId) => {
    // Expand the target in the same update as the image and progress counter.
    const target = groupId || groups.find(group => group.maps.includes(view))?.id;
    if (collapsed[target]) setCollapsed({ ...collapsed, [target]: false });
    onSelect(view, target);
  };
  const current = views.findIndex(view => view.id === selectedView.id);
  const move = delta => {
    if (views.length < 2) return;
    const view = views[(current + delta + views.length) % views.length];
    selectView(view);
  };

  React.useEffect(() => {
    const onKeyDown = event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      if (
        event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey ||
        event.metaKey || event.shiftKey || views.length < 2 ||
        !window.matchMedia('(min-width: 768px)').matches ||
        event.target.isContentEditable ||
        event.target.closest?.('input, textarea, select, [role="textbox"], [role="slider"], [role="dialog"]')
      ) return;
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Reveal both active chips without scrolling the face or evidence out of view.
  React.useEffect(() => {
    if (desktop) return;
    const reveal = () => {
      const nav = navRef.current;
      if (!nav) return;
      for (const chip of nav.querySelectorAll('[aria-pressed="true"]')) {
        const row = chip.parentElement;
        if (row.scrollWidth <= row.clientWidth) continue;
        const left = chip.getBoundingClientRect().left - row.getBoundingClientRect().left;
        const inset = parseFloat(getComputedStyle(row).paddingLeft);
        if (left < inset || left + chip.offsetWidth > row.clientWidth - inset) {
          row.scrollLeft += left - (row.clientWidth - chip.offsetWidth) / 2;
        }
      }
    };
    reveal();
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, [desktop, activeGroup?.id, selectedView.id]);

  if (desktop && activeGroup) {
    return (
      <LayerDirectory
        groups={groups}
        activeGroup={activeGroup}
        selectedView={selectedView}
        selectView={selectView}
        viewKindIcon={viewKindIcon}
        viewKindLabel={viewKindLabel}
        current={current}
        total={views.length}
        move={move}
        collapsed={collapsed}
        onToggle={toggleGroup}
      />
    );
  }

  const rowClass =
    'flex min-w-0 items-center gap-1.5 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:thin] md:flex-wrap md:overflow-visible';
  const buttonClass =
    'inline-flex shrink-0 items-center justify-center gap-1.5 border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#279f91] min-[1400px]:text-[13px]';
  const arrowClass = `${buttonClass} min-h-10 rounded-lg border-[#ccdcd9] bg-white px-3 text-[#00685f] hover:border-[#80b5ad] hover:bg-[#eff9f7]`;

  return (
    <nav
      ref={navRef}
      aria-label="Analysis dimensions"
      className="min-w-0 border-y border-[#dbe5e4] bg-white md:rounded-xl md:border md:shadow-sm"
    >
      {!activeGroup ? (
        <p className="p-3 text-sm text-on-surface-variant">{STEP3_STATUS_COPY.noLayers}</p>
      ) : (
        <>
          <div
            data-dimensions
            role="group"
            aria-label="Analysis dimensions"
            className={`${rowClass} px-4 py-2 sm:px-6 md:px-3 max-md:[mask-image:linear-gradient(to_right,transparent,black_12px,black_calc(100%_-_12px),transparent)] md:gap-[5px] md:py-3 min-[1400px]:gap-1.5 min-[1400px]:px-4`}
          >
            {groups.map(group => {
              const active = group.id === activeGroup.id;
              return (
                <button
                  key={group.id}
                  type="button"
                  data-dimension-id={group.id}
                  aria-pressed={active}
                  onClick={() => selectView(active ? selectedView : group.maps[0], group.id)}
                  className={`${buttonClass} min-h-10 whitespace-nowrap rounded-full px-2.5 md:min-h-9 md:gap-1 md:px-2 min-[1400px]:px-2.5 ${active
                    ? 'border-[#00685f] bg-[#00685f] text-white'
                    : 'border-[#d8e2e1] text-[#384d4a] hover:border-[#80b5ad] hover:bg-[#f1f9f8]'}`}
                >
                  {group.label}
                  <span
                    data-count
                    className={`min-w-[18px] rounded-full px-1 text-[11px] leading-[18px] tabular-nums ${active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#edf3f2] text-[#516966]'}`}
                  >
                    {group.maps.length}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex min-w-0 flex-col gap-2 border-t border-[#e0e9e8] bg-[#f6f9fa] px-4 py-2 sm:px-6 md:px-3 md:flex-row md:items-center md:justify-between md:gap-4 md:rounded-b-xl min-[1400px]:px-4">
            <div role="group" aria-label="Layers" className={rowClass}>
              {activeGroup.maps.map(view => (
                <button
                  key={view.id}
                  type="button"
                  data-view-id={view.id}
                  data-view-kind={view.kind}
                  aria-pressed={view.id === selectedView.id}
                  aria-label={`${view.label || view.sourceField} · ${viewKindLabel(view.kind)}`}
                  onClick={() => selectView(view, activeGroup.id)}
                  className={`${buttonClass} min-h-10 max-w-full rounded-lg px-2 py-1.5 text-left md:px-2.5 ${activeGroup.maps.length === 2 ? 'max-md:shrink' : ''} ${view.id === selectedView.id
                    ? 'border-[#70b8ae] bg-[#def3ef] text-[#005c53]'
                    : 'border-[#d8e2e1] bg-white text-[#384d4a] hover:border-[#80b5ad] hover:bg-[#eff9f7]'}`}
                >
                  <span className="material-symbols-outlined shrink-0 text-[17px]" aria-hidden="true">
                    {viewKindIcon(view.kind)}
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">{view.label || view.sourceField}</span>
                </button>
              ))}
            </div>
            {views.length > 1 && (
              <div className="flex shrink-0 items-center justify-between gap-2">
                <button type="button" data-direction="prev" className={arrowClass} onClick={() => move(-1)}>
                  <span aria-hidden="true" className="text-base">←</span>Prev
                </button>
                <span role="status" aria-atomic="true" className="min-w-14 text-center text-sm font-semibold tabular-nums text-[#354c49]">
                  <span className="sr-only">{selectedView.label} </span>
                  <span data-progress>{current + 1} / {views.length}</span>
                </span>
                <button type="button" data-direction="next" className={arrowClass} onClick={() => move(1)}>
                  Next<span aria-hidden="true" className="text-base">→</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </nav>
  );
}

function overlayStyle(layer, portrait) {
  // Standalone masks from imported JSON have no portrait to blend with.
  if (!portrait) return { backgroundColor: 'white' };
  return {
    mixBlendMode: layer.overlayBlendMode || 'normal',
    opacity: layer.overlayOpacity ?? 0.9,
  };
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

  return (
    <div className="maps-mobile-view md:hidden !bg-[#172236]">
      <section className="maps-mobile-stage" aria-label="Skin analysis image">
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
            style={overlayStyle(selectedLayer, selectedOriginal)}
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

      <section
        className="maps-mobile-summary !mt-[calc(72px+env(safe-area-inset-bottom))]"
        aria-label="Current analysis summary"
      >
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
            aria-haspopup="dialog"
            aria-expanded={evidenceOpen}
            aria-label={`Evidence · ${fiveLayerTitles.title}`}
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

function AnalysisViews({ onAction, layer, report, portraits = {}, hideTopAdvisory }) {
  const mapsRef = React.useRef(null);
  // Fit the photo and its overlay together, independent of the current page scroll.
  React.useLayoutEffect(() => {
    const maps = mapsRef.current;
    const fit = () => {
      if (!maps) return;
      if (document.fullscreenElement) return;
      const mobile = window.matchMedia('(max-width: 767px)').matches;
      const frame = maps.querySelector(mobile ? '.maps-mobile-stage' : '[data-map-frame]');
      if (!frame) return;
      const actions = mobile && maps.querySelector('.maps-mobile-summary-actions');
      const bottom = actions ? actions.getBoundingClientRect().top : window.innerHeight;
      const top = frame.getBoundingClientRect().top + window.scrollY;
      frame.style.maxHeight = `${Math.max(160, Math.floor(bottom - top - 12))}px`;
    };
    fit();
    // Measure after the breakpoint switches between the directory and the chips.
    let pending;
    const resize = () => {
      window.cancelAnimationFrame(pending);
      pending = window.requestAnimationFrame(fit);
    };
    const observer = observeToolbar(resize);
    document.addEventListener('fullscreenchange', resize);
    window.addEventListener('resize', resize);
    return () => {
      observer?.disconnect();
      document.removeEventListener('fullscreenchange', resize);
      window.cancelAnimationFrame(pending);
      window.removeEventListener('resize', resize);
    };
  }, [layer, hideTopAdvisory]);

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
  const angleViews = availableViews.filter(isViewAvailableAtAngle);
  const groups = groupViews(angleViews);
  const orderedViews = [
    ...new Map(groups.flatMap(group => group.maps.map(view => [view.id, view]))).values(),
  ];
  const requestedView = viewById[layer];
  const selectedView = isViewAvailableAtAngle(requestedView)
    ? requestedView
    : groups.find(group => requestedView?.dimensionIds?.includes(group.id))?.maps[0] ||
      orderedViews[0] ||
      {};
  const [preferredGroup, setPreferredGroup] = React.useState(null);
  const matchingGroups = groups.filter(group => group.maps.includes(selectedView));
  const activeDimension =
    matchingGroups.find(group => group.id === preferredGroup) || matchingGroups[0];
  const selectView = (view, groupId = null) => {
    setPreferredGroup(groupId);
    onAction?.(view.id);
  };
  const selectedLayer = selectedView.layerId
    ? { ...(evidence[selectedView.layerId] || {}), ...selectedView }
    : selectedView;
  const hasReportedCareAdvice = (selectedLayer.concernAdvice || []).some(
    concern => (concern.dailyCare || []).length > 0 || (concern.generalCare || []).length > 0
  );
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
  const advisory =
    'This analysis is for cosmetic skincare guidance only. It does not replace an examination by a dermatologist.';
  return (
    <main
      ref={mapsRef}
      className="detailed-maps-root flex-1 mx-auto w-full max-w-[1440px] px-4 pt-4 pb-8 sm:px-6 md:space-y-space-md md:pt-5 lg:px-8"
    >
      {!hideTopAdvisory && (
        <div className="stitch-clinical-advisory bg-[#f1f7f6] border border-[#d9e7e5] rounded-xl p-space-sm md:px-space-md hidden md:flex items-start sm:items-center justify-between gap-space-sm">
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
      )}
      {requestedView && selectedView.id && requestedView !== selectedView && (
        <p role="status" data-fallback className="bg-teal-50 px-3 py-2 text-sm text-teal-950">
          {requestedView.label} is unavailable. Showing {selectedView.label}.
        </p>
      )}
      <div className="md:grid md:grid-cols-1 md:gap-4 lg:grid-cols-[248px_minmax(0,1fr)] lg:items-start">
        <LayerNavigation
          groups={groups}
          activeGroup={activeDimension}
          views={orderedViews}
          selectedView={selectedView}
          selectView={selectView}
          viewKindIcon={viewKindIcon}
          viewKindLabel={viewKindLabel}
        />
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
        <div className="hidden min-w-0 grid-cols-1 gap-4 [overflow-wrap:anywhere] md:grid xl:grid-cols-12">
          <section className="min-w-0 xl:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md shadow-sm flex flex-col space-y-space-md">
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
              data-map-frame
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
                    style={overlayStyle(selectedLayer, selectedOriginal)}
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
          <section className="min-w-0 xl:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-space-md shadow-sm flex flex-col justify-between space-y-space-md">
            <div>
              <div className="flex items-center justify-between border-b border-outline-variant pb-space-sm">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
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

export default function DetailedMapsPage({
  onAction,
  layer = 'layerPore',
  report,
  portraits,
  hideTopAdvisory = false,
}) {
  return (
    <div
      className="derma-pro-page stitch-migrated-page min-h-dvh bg-[#f5f7f9] text-[#131b2e]"
      data-selected-layer={layer}
    >
      <AnalysisViews
        onAction={onAction}
        layer={layer}
        report={report}
        portraits={portraits}
        hideTopAdvisory={hideTopAdvisory}
      />
    </div>
  );
}
