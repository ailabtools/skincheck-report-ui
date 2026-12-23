/* eslint-disable @next/next/no-img-element -- Local data and blob images must retain their natural sizes for coordinate overlays. */
import React from 'react';
import { brand } from '../config/brand';
import overviewCopy from '../config/report-page-copy.en';
import CoordinateOverlay from '../shared/roi-overlay';
import {
  getRoiLayers,
  MAP_DIMENSION_DEFINITIONS,
  ROI_POINT_MARKER_FIELDS,
} from '../adapters/skin-evidence';
import { buildCarePlanViewModel, isProductUrl } from '../adapters/care-plan-view-model';

const PAGE_LABELS = {
  title: 'Skin Analysis & Care Report',
  report: 'Analysis report',
  overview: 'Report overview',
  step2: 'Skin overview',
  step3: 'Facial analysis visuals',
  step4: 'Personalized care guidance',
  generated: 'Generated at',
  overall: 'Overall result',
  quality: 'Photo quality',
  overallScore: 'Overall score',
  status: 'Result',
  skinType: 'Skin type',
  skinTone: 'Skin tone',
  skinHue: 'Hue',
  skinAge: 'Estimated skin age',
  scoreDimensions: 'Score dimensions',
  score: 'Score',
  evidence: 'Analysis visual',
  details: 'More details',
  analysisModules: 'Analysis modules',
  returned: 'Complete',
  unavailable: 'No visual available',
  notReturned: 'Not available for this analysis',
  warnings: 'Report notices',
  domainResults: 'Analysis results',
  topFindings: 'Key findings',
  mapIntro: 'Review the facial visuals from this analysis to see where each skin finding appears.',
  dimensions: 'Analysis area',
  noImageOrCoordinates: 'No facial visual is available for this analysis.',
  frontPhoto: 'Original front photo',
  sampleBaseImage: 'Illustrative photo · visual example only',
  angle: 'View',
  fiveLayer: 'What this result means',
  measured: 'What was measured',
  meaning: 'What it means',
  factors: 'Possible contributing factors',
  action: 'What the user can do',
  boundary: 'What this cannot establish',
  noAdvice: 'No additional information is available for this item.',
  summary: 'Summary',
  careOverview: 'Care plan overview',
  priority: 'Priority concerns',
  severity: 'Severity',
  severityScore: 'Severity score',
  priorityScore: 'Priority score',
  unnamedConcern: 'Skin finding',
  appearance: 'Appearance explanation',
  dailyCare: 'Daily care',
  generalCare: 'General care',
  relatedFactor: 'Related factors',
  boundaryText: 'Use boundary',
  linkedSteps: 'Linked steps',
  otherConcerns: 'Other analysis concerns',
  guidance: 'General care guidance',
  morning: 'Morning routine',
  evening: 'Evening routine',
  specialCare: 'Special care',
  steps: 'steps',
  step: 'Step',
  product: 'Recommended product',
  productMissing: 'Product information is temporarily unavailable',
  purchase: 'Purchase link',
  usage: 'Usage',
  frequency: 'Frequency',
  quantity: 'Quantity',
  instructions: 'Instructions',
  cautions: 'Cautions',
  why: 'Why this step',
  alternatives: 'Alternatives',
  professionalEvaluation: 'Professional evaluation',
  limitations: 'Use limitations',
  emptySteps: 'No care steps are available.',
  disclaimer:
    'For everyday skincare guidance only. This report is not a medical diagnosis or treatment recommendation.',
  print: 'Print / Save PDF',
};

const text = value =>
  value === null || value === undefined || value === '' ? null : String(value);
const array = value =>
  Array.isArray(value)
    ? value.filter(item => item !== null && item !== undefined && item !== '')
    : [];
const severityBandFor = value => {
  if (value === null || value === undefined || value === '') return 'unavailable';
  const numeric = Number(value);
  if (Number.isFinite(numeric)) {
    if (numeric < 40) return 'extreme';
    if (numeric < 60) return 'severe';
    if (numeric < 80) return 'moderate';
    return 'mild';
  }
  const severity = String(value).trim().toLowerCase();
  if (/(extreme|critical)/.test(severity)) return 'extreme';
  if (/(severe)/.test(severity)) return 'severe';
  if (/(moderate|medium)/.test(severity)) return 'moderate';
  if (/(mild|low|good|normal|none)/.test(severity)) return 'mild';
  return 'unavailable';
};
const severityToneClass = value => `pdf-severity-${severityBandFor(value)}`;
function ValuesList({ items, empty, ordered = false }) {
  const values = array(items);
  if (!values.length) return <p className="pdf-muted">{empty}</p>;
  const List = ordered ? 'ol' : 'ul';
  return (
    <List className={ordered ? 'pdf-list pdf-list-ordered' : 'pdf-list'}>
      {values.map((item, i) => (
        <li key={i}>{String(item)}</li>
      ))}
    </List>
  );
}

function DataTable({ rows, labels }) {
  const items = array(rows).filter(row => row && (text(row.label) || text(row.value)));
  if (!items.length) return <p className="pdf-muted">{labels.notReturned}</p>;
  return (
    <dl className="pdf-data-table">
      {items.map((row, index) => (
        <div key={`${row.label}-${index}`}>
          <dt>{row.label || labels.details}</dt>
          <dd>
            {row.severityValue !== undefined ? (
              <strong className={`pdf-severity-value ${severityToneClass(row.severityValue)}`}>
                {text(row.value) || labels.notReturned}
              </strong>
            ) : (
              text(row.value) || labels.notReturned
            )}
            {row.note ? <small>{row.note}</small> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ChapterHeading({ number, title, note }) {
  return (
    <header className="pdf-chapter-heading">
      <span>{number}</span>
      <div>
        <h2>{title}</h2>
        {note ? <p>{note}</p> : null}
      </div>
    </header>
  );
}

function ReportCover({ report, labels, portrait, sampleFallback, onPortraitError }) {
  const snapshot = report?.snapshot || {};
  const profile = snapshot.profile || report?.profile || {};
  const overall = { ...report?.overall, ...snapshot.overall };
  const score = text(overall.score);
  const tone = severityToneClass(overall.severityBand ?? overall.status ?? overall.score);
  const fields = [
    { label: labels.skinType, value: profile.skinType },
    { label: labels.skinTone, value: profile.skinTone },
    { label: labels.skinHue, value: profile.skinHue },
    { label: labels.skinAge, value: profile.skinAge },
  ];
  const generatedAt = text(report?.report?.generatedAt);
  // Shorten only the generated score sentence. Preserve custom conclusions verbatim.
  const summary =
    overall.summary === overviewCopy.overallSummary(overall.score)
      ? 'Explore individual scores, observations and maps below.'
      : text(overall.summary);

  return (
    <header className="pdf-cover">
      <div className="pdf-cover-top">
        <span>{brand.name}</span>
        <span>{labels.report}</span>
      </div>
      <h1>{labels.title}</h1>
      <div className="pdf-cover-subtitle">
        <span>{labels.overview}</span>
        {generatedAt && (
          <dl className="pdf-report-meta">
            <div>
              <dt>{labels.generated}</dt>
              <dd>{generatedAt}</dd>
            </div>
          </dl>
        )}
      </div>
      <div className="pdf-cover-grid">
        {portrait && (
          <figure className="pdf-cover-portrait">
            <img src={portrait} alt={labels.frontPhoto} onError={onPortraitError} />
            {sampleFallback && (
              <figcaption className="pdf-image-source-badge">{labels.sampleBaseImage}</figcaption>
            )}
          </figure>
        )}
        <div className="pdf-cover-results">
          <div className="pdf-cover-summary">
            <div>
              <span>{labels.overallScore}</span>
              {score ? (
                <span className="pdf-cover-score">
                  <strong>{score}</strong> / 100
                </span>
              ) : (
                <b>{labels.notReturned}</b>
              )}
              <span className={`pdf-status ${tone}`}>
                {text(overall.status) || labels.notReturned}
              </span>
            </div>
            {summary && <p className="pdf-copy">{summary}</p>}
          </div>
          <div className="pdf-cover-profile-grid">
            <DataTable rows={fields} labels={labels} />
          </div>
          <section className="pdf-cover-quality">
            <h2>{labels.quality}</h2>
            <DataTable rows={snapshot.quality?.fields} labels={labels} />
          </section>
        </div>
      </div>
      <p className="pdf-disclaimer">{labels.disclaimer}</p>
    </header>
  );
}

function SnapshotChapter({ report, labels }) {
  const snapshot = report?.snapshot || {};
  const dimensions = array(
    snapshot.scoreDimensionCards ||
      snapshot.scoreDimensions ||
      report?.scoreDimensionCards ||
      report?.scoreDimensions
  );
  const modules = array(snapshot.analysisModules || report?.analysisModules);
  const domains = array(snapshot.domains || report?.domains);
  const findings = array(snapshot.topConcerns || report?.topConcerns);
  return (
    <section className="pdf-chapter" id="snapshot">
      <ChapterHeading number="02" title={labels.step2} />
      {array(snapshot.basic?.returnedMetrics).length > 0 && (
        <section className="pdf-section">
          <h3>{labels.overall}</h3>
          <DataTable rows={snapshot.basic.returnedMetrics} labels={labels} />
        </section>
      )}
      <section className="pdf-section">
        <h3>
          {labels.scoreDimensions} ({dimensions.length})
        </h3>
        {dimensions.length ? (
          <div className="pdf-dimension-grid">
            {dimensions.map((item, index) => (
              <article
                className={`pdf-data-card pdf-severity-card-${severityBandFor(item.severityBand || item.status || item.score)}`}
                key={item.id || index}
              >
                <div className="pdf-card-heading">
                  <h4>{item.name || item.label || labels.details}</h4>
                  <strong
                    className={`pdf-severity-value ${severityToneClass(item.severityBand || item.status || item.score)}`}
                  >
                    {text(item.score) || labels.notReturned}
                  </strong>
                </div>
                <p className="pdf-meta">
                  {labels.status}:{' '}
                  <span
                    className={`pdf-status ${severityToneClass(item.severityBand || item.status || item.score)}`}
                  >
                    {text(item.status) || labels.notReturned}
                  </span>
                </p>
                {item.summary ? <p className="pdf-copy">{item.summary}</p> : null}
                {array(item.detailRows).length ? (
                  <DataTable
                    rows={item.detailRows.map(row =>
                      Array.isArray(row) ? { label: row[0], value: row[1] } : row
                    )}
                    labels={labels}
                  />
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <p className="pdf-muted">{labels.notReturned}</p>
        )}
      </section>
      {findings.length ? (
        <section className="pdf-section">
          <h3>{labels.topFindings}</h3>
          <div className="pdf-dimension-grid">
            {findings.map((item, index) => (
              <article
                className={`pdf-data-card pdf-severity-card-${severityBandFor(item.severityBand || item.score)}`}
                key={item.id || index}
              >
                <div className="pdf-card-heading">
                  <h4>{item.name || item.id || labels.notReturned}</h4>
                  <strong
                    className={`pdf-severity-value ${severityToneClass(item.severityBand || item.score)}`}
                  >
                    {text(item.score) || labels.notReturned}
                  </strong>
                </div>
                {item.summary ? <p className="pdf-copy">{item.summary}</p> : null}
                <DataTable
                  rows={array(item.rows).map(row =>
                    Array.isArray(row) ? { label: row[0], value: row[1] } : row
                  )}
                  labels={labels}
                />
              </article>
            ))}
          </div>
        </section>
      ) : null}
      <section className="pdf-section">
        <h3>
          {labels.domainResults} ({domains.length})
        </h3>
        {domains.length ? (
          <div className="pdf-table-wrap">
            <table className="pdf-table">
              <thead>
                <tr>
                  <th>{labels.dimensions}</th>
                  <th>{labels.score}</th>
                  <th>{labels.status}</th>
                  <th>{labels.details}</th>
                </tr>
              </thead>
              <tbody>
                {domains.map((domain, index) => (
                  <tr key={domain.id || domain.key || index}>
                    <td>
                      {domain.name ||
                        domain.label ||
                        domain.title ||
                        domain.key ||
                        domain.id ||
                        labels.notReturned}
                    </td>
                    <td
                      className={`pdf-severity-value ${severityToneClass(domain.severityBand || domain.status || domain.score)}`}
                    >
                      {text(domain.score) || labels.notReturned}
                    </td>
                    <td>
                      <span
                        className={`pdf-status ${severityToneClass(domain.severityBand || domain.status || domain.score)}`}
                      >
                        {text(domain.status) || labels.notReturned}
                      </span>
                    </td>
                    <td>
                      <DataTable rows={domain.detailRows} labels={labels} />
                      {domain.summary ? <p className="pdf-copy">{domain.summary}</p> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="pdf-muted">{labels.notReturned}</p>
        )}
      </section>
      <section className="pdf-section">
        <h3>
          {labels.analysisModules} ({modules.length})
        </h3>
        {modules.length ? (
          <div className="pdf-module-list">
            {modules.map((module, index) => (
              <article className="pdf-data-card" key={module.id || index}>
                <div className="pdf-card-heading">
                  <h4>{module.name || labels.analysisModules}</h4>
                  <span
                    className={`pdf-status ${severityToneClass(module.severityBand || module.primaryScoreStatus || module.primaryScore)}`}
                  >
                    {module.status || labels.notReturned}
                  </span>
                </div>
                {module.summary ? <p className="pdf-copy">{module.summary}</p> : null}
                {module.description ? <p className="pdf-copy">{module.description}</p> : null}
                {module.primaryScore !== undefined ? (
                  <p className="pdf-meta">
                    {labels.score}:{' '}
                    <strong
                      className={`pdf-severity-value ${severityToneClass(module.severityBand || module.primaryScoreStatus || module.primaryScore)}`}
                    >
                      {text(module.primaryScore) || labels.notReturned}
                    </strong>{' '}
                    {text(module.primaryScoreStatus) || ''}
                  </p>
                ) : null}
                {array(module.detailSections).map((section, sectionIndex) => (
                  <div className="pdf-subsection" key={section.id || section.title || sectionIndex}>
                    <h5>{section.title || section.name || labels.details}</h5>
                    <DataTable rows={section.rows || section.items} labels={labels} />
                    {section.summary ? <p className="pdf-copy">{section.summary}</p> : null}
                  </div>
                ))}
              </article>
            ))}
          </div>
        ) : (
          <p className="pdf-muted">{labels.notReturned}</p>
        )}
      </section>
    </section>
  );
}

const portraitAngles = (view, portraits) =>
  ['front', 'left', 'right'].filter(
    angle => portraits?.[angle] && view.roi?.angles?.[angle]?.available
  );

function LayerVisual({ view, portraits, labels }) {
  const mapBase = portraits?.front;
  const [loadedPortraitSizes, setLoadedPortraitSizes] = React.useState({});
  const canCompositeMap = Boolean(
    view.kind === 'map' && view.image && mapBase && view.baseCompatible !== false
  );
  // A marker belongs only on the matching portrait. JSON imports can omit all photos.
  const angles = portraitAngles(view, portraits);
  const angleLabel = angle => ({ front: 'Front', left: 'Left', right: 'Right' })[angle] || angle;
  return (
    <div className="pdf-layer-visual">
      {canCompositeMap ? (
        <div className="pdf-map-canvas">
          <img className="pdf-map-base" src={mapBase} alt="" />
          <img
            className="pdf-map-overlay"
            src={view.image}
            alt={view.label || view.title || ''}
            style={{
              mixBlendMode: view.overlayBlendMode || 'normal',
              opacity: view.overlayOpacity ?? 0.9,
            }}
          />
        </div>
      ) : view.kind === 'map' && view.image ? (
        <img src={view.image} alt={view.label || view.title || ''} />
      ) : null}
      {view.kind === 'coordinates'
        ? angles.map(angle => {
            const anglePortrait = portraits?.[angle];
            const loadedPortrait = loadedPortraitSizes[angle];
            const coordinateViewBox =
              loadedPortrait && loadedPortrait.src === anglePortrait
                ? `0 0 ${loadedPortrait.width} ${loadedPortrait.height}`
                : null;
            const coordinateLayers = getRoiLayers(view.roi, angle);
            return (
              <div className="pdf-coordinate-angle" key={angle}>
                <span className="pdf-angle-label">
                  {labels.angle}: {angleLabel(angle)}
                </span>
                <div className="pdf-coordinate-canvas">
                  <img
                    src={anglePortrait}
                    alt=""
                    onLoad={event => {
                      const { naturalWidth, naturalHeight } = event.currentTarget;
                      if (naturalWidth > 0 && naturalHeight > 0) {
                        setLoadedPortraitSizes(current => ({
                          ...current,
                          [angle]: {
                            src: anglePortrait,
                            width: naturalWidth,
                            height: naturalHeight,
                          },
                        }));
                      }
                    }}
                  />
                  {coordinateLayers.length && coordinateViewBox ? (
                    <CoordinateOverlay
                      layers={coordinateLayers}
                      color={view.color}
                      pointMarkerFields={ROI_POINT_MARKER_FIELDS}
                      fineStrokes
                      viewBox={coordinateViewBox}
                      label={view.label || view.title}
                    />
                  ) : null}
                </div>
              </div>
            );
          })
        : null}
    </div>
  );
}

function EvidenceLayer({ view, index, portraits, labels }) {
  const title = view.label || view.title || labels.evidence;
  const advice = array(view.concernAdvice);
  const measuredItems = [];
  if (view.metrics && typeof view.metrics === 'object')
    Object.values(view.metrics).forEach(value => {
      const displayValue = Array.isArray(value)
        ? array(value).join(' ')
        : (value?.valueLabel ?? value?.value);
      if (displayValue !== null && displayValue !== undefined && displayValue !== '') {
        measuredItems.push(String(displayValue));
      }
    });
  const measured =
    measuredItems.join(' · ') ||
    view.measured ||
    (view.available ? labels.returned : labels.noAdvice);
  const measuredMeaning =
    view.meaning ||
    advice
      .map(item => item.summary)
      .filter(Boolean)
      .join('\n');
  const factors = view.factors || advice.flatMap(item => item.relatedFactors || []).join('\n');
  const action =
    view.action ||
    advice.flatMap(item => [...(item.dailyCare || []), ...(item.generalCare || [])]).join('\n');
  const boundary =
    view.boundary ||
    advice
      .flatMap(item => [
        ...(item.misconceptionBoundary || []),
        ...(item.useLimitations || []),
        ...(item.professionalEvaluation || []),
      ])
      .join('\n');
  return (
    <article className="pdf-layer-card" key={view.id || index}>
      <div className="pdf-layer-title">
        <div>
          <span className="pdf-index">{String(index + 1).padStart(2, '0')}</span>
          <h4>{title}</h4>
        </div>
        <span className={view.available ? 'pdf-status pdf-status-available' : 'pdf-status'}>
          {view.available ? labels.returned : labels.unavailable}
        </span>
      </div>
      <LayerVisual view={view} portraits={portraits} labels={labels} />
      {view.summary ? <p className="pdf-copy">{view.summary}</p> : null}
      <div className="pdf-five-layer">
        <h5>{labels.fiveLayer}</h5>
        <div className="pdf-five-grid">
          {[
            [labels.measured, measured],
            [labels.meaning, measuredMeaning],
            [labels.factors, factors],
            [labels.action, action],
            [labels.boundary, boundary],
          ].map(([heading, body]) => (
            <section key={heading}>
              <h6>{heading}</h6>
              <ValuesList items={body ? [body] : []} empty={labels.noAdvice} />
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}

function MapsChapter({ report, portraits, labels }) {
  // Skip empty catalog entries when printing a response with only some optional layers.
  const evidence = report?.mapAnalysis || {};
  const views = array(evidence.analysisViews)
    .filter(view =>
      view.kind === 'map' ? Boolean(view.image) : portraitAngles(view, portraits).length > 0
    )
    .map(view => ({ ...evidence[view.id], ...view }));
  const groupMap = new Map(
    Object.entries(MAP_DIMENSION_DEFINITIONS).map(([id, definition]) => [
      id,
      { id, title: definition.en, views: [] },
    ])
  );
  views.forEach(view => {
    const id = view.dimensionId || view.domain || 'other';
    if (!groupMap.has(id)) {
      groupMap.set(id, {
        id,
        title: view.dimensionLabel || view.dimensionName || labels.evidence,
        views: [],
      });
    }
    groupMap.get(id).views.push(view);
  });
  const groups = [...groupMap.values()].filter(group => group.views.length);
  return (
    <section className="pdf-chapter" id="analysis">
      <ChapterHeading
        number="03"
        title={labels.step3}
        note={views.length ? labels.mapIntro : null}
      />
      {groups.map(group => (
        <section className="pdf-map-group" key={group.id}>
          <h3>
            {group.title} <span>{group.views.length}</span>
          </h3>
          <div className="pdf-layer-list">
            {group.views.map(view => (
              <EvidenceLayer
                view={view}
                index={views.findIndex(item => item.id === view.id)}
                portraits={portraits}
                labels={labels}
                key={view.id}
              />
            ))}
          </div>
        </section>
      ))}
      {!views.length ? <p className="pdf-muted">{labels.noImageOrCoordinates}</p> : null}
    </section>
  );
}

function ConcernCard({ item, index, labels }) {
  const concern = item.concern || item;
  const assessment = concern.assessment || {};
  const statements = concern.statements || {};
  const links = item.linkedSteps || [];
  const severity = text(assessment.severity);
  const localizedSeverity = severity
    ? /extreme|critical/i.test(severity)
      ? 'Extreme'
      : /severe/i.test(severity)
        ? 'Severe'
        : /moderate|medium/i.test(severity)
          ? 'Moderate'
          : /mild|low/i.test(severity)
            ? 'Mild'
            : /unknown|unrated/i.test(severity)
              ? 'Unknown'
              : severity
    : labels.notReturned;
  return (
    <article className={`pdf-concern-card pdf-severity-card-${severityBandFor(severity)}`}>
      <div className="pdf-card-heading">
        <div>
          <span className="pdf-index">{String(index + 1).padStart(2, '0')}</span>
          <h4>{concern.display_name || labels.unnamedConcern}</h4>
        </div>
        <span className={`pdf-status ${severityToneClass(severity)}`}>
          {labels.severity}: {localizedSeverity}
        </span>
      </div>
      {concern.summary ? <p className="pdf-copy">{concern.summary}</p> : null}
      <DataTable
        rows={array(assessment.scores).map(score => ({
          label:
            score.role === 'severity'
              ? labels.severityScore
              : score.role === 'priority'
                ? labels.priorityScore
                : labels.score,
          value: text(score.value) || labels.notReturned,
          ...(score.role === 'severity' ? { severityValue: score.value } : {}),
        }))}
        labels={labels}
      />
      {[
        [labels.appearance, statements.appearance_explanation],
        [labels.dailyCare, statements.daily_care],
        [labels.generalCare, statements.general_care],
        [labels.relatedFactor, statements.related_factor],
        [
          labels.boundaryText,
          [...array(statements.misconception_boundary), ...array(statements.use_limitation)],
        ],
        [labels.professionalEvaluation, statements.professional_evaluation],
      ].map(([heading, values]) =>
        array(values).length ? (
          <div className="pdf-subsection" key={heading}>
            <h5>{heading}</h5>
            <ValuesList items={values} empty={labels.notReturned} />
          </div>
        ) : null
      )}
      {links.length ? (
        <div className="pdf-linked-steps">
          <strong>{labels.linkedSteps}:</strong>{' '}
          {links
            .map((link, linkIndex) => {
              const routineName =
                link.routineId === 'morning'
                  ? labels.morning
                  : link.routineId === 'evening'
                    ? labels.evening
                    : labels.specialCare;
              return `${routineName} · ${labels.step} ${link.step?.step_order || linkIndex + 1}`;
            })
            .join(' / ')}
        </div>
      ) : null}
    </article>
  );
}

function RoutineStep({ step, index, labels }) {
  const product = step.product || {};
  const usage = step.usage || {};
  const title = [product.brand_name, product.product_name].filter(Boolean).join(' · ');
  return (
    <article className="pdf-routine-step">
      <div className="pdf-card-heading">
        <div>
          <span className="pdf-index">{step.step_order || index + 1}</span>
          <h4>
            {labels.step} {step.step_order || index + 1} · {title || labels.productMissing}
          </h4>
        </div>
      </div>
      {step.why_this_step ? (
        <p className="pdf-copy">
          <strong>{labels.why}:</strong> {step.why_this_step}
        </p>
      ) : null}
      {isProductUrl(product.purchase_url) ? (
        <p className="pdf-meta">
          <a href={product.purchase_url} rel="noreferrer" target="_blank">
            {labels.purchase}
          </a>
        </p>
      ) : null}
      <DataTable
        rows={[
          { label: labels.frequency, value: usage.frequency },
          { label: labels.quantity, value: usage.quantity },
          ...(array(usage.instructions).length
            ? [{ label: labels.instructions, value: usage.instructions.join(' · ') }]
            : []),
          { label: labels.cautions, value: array(step.cautions).join(' · ') || null },
        ]}
        labels={labels}
      />
      {array(step.alternatives).length ? (
        <div className="pdf-subsection">
          <h5>
            {labels.alternatives} ({step.alternatives.length})
          </h5>
          <ul className="pdf-list">
            {step.alternatives.map((item, i) => (
              <li key={item.product_id || i}>
                {[item.brand_name, item.product_name].filter(Boolean).join(' · ') ||
                  labels.productMissing}
                {isProductUrl(item.purchase_url) ? (
                  <a href={item.purchase_url} rel="noreferrer" target="_blank">
                    {' · '}
                    {labels.purchase}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}

function RoutineGroup({ title, steps, labels }) {
  return (
    <section className="pdf-routine-group">
      <h3>
        {title}{' '}
        <span>
          {steps.length} {labels.steps}
        </span>
      </h3>
      {steps.length ? (
        steps.map((step, index) => (
          <RoutineStep
            key={`${step.slot_id}-${step.step_order}-${index}`}
            step={step}
            index={index}
            labels={labels}
          />
        ))
      ) : (
        <p className="pdf-muted">{labels.emptySteps}</p>
      )}
    </section>
  );
}

function CareChapter({ careReportData, recommendationData, labels }) {
  const view = buildCarePlanViewModel(careReportData, recommendationData);
  const recommendations = view.recommendations || recommendationData || {};

  const generalCare = [...new Set([...array(careReportData?.general_care), ...view.generalCare])];
  const dailyCare = [...new Set([...array(careReportData?.daily_care), ...view.dailyCare])];
  const warnings = array(careReportData?.warnings)
    .map(item => (typeof item === 'string' ? item : item?.message))
    .filter(item => text(item) && !/^[A-Z0-9_-]+$/.test(String(item)));
  return (
    <section className="pdf-chapter" id="routine">
      <ChapterHeading number="04" title={labels.step4} />
      {warnings.length ? (
        <section className="pdf-section">
          <h3>{labels.warnings}</h3>
          <ValuesList items={warnings} empty={labels.notReturned} />
        </section>
      ) : null}
      {recommendations.overview ? (
        <section className="pdf-section">
          <h3>{labels.careOverview}</h3>
          <p className="pdf-copy">{recommendations.overview}</p>
        </section>
      ) : null}
      <section className="pdf-section">
        <h3>
          {labels.priority} ({view.priorityConcerns.length})
        </h3>
        {view.priorityConcerns.length ? (
          <div className="pdf-concern-list">
            {view.priorityConcerns.map((item, index) => (
              <ConcernCard
                key={item.concern_id || index}
                item={item}
                index={index}
                labels={labels}
              />
            ))}
          </div>
        ) : (
          <p className="pdf-muted">{labels.notReturned}</p>
        )}
      </section>
      {view.unprioritizedConcerns.length ? (
        <section className="pdf-section">
          <h3>
            {labels.otherConcerns} ({view.unprioritizedConcerns.length})
          </h3>
          <div className="pdf-concern-list">
            {view.unprioritizedConcerns.map((item, index) => (
              <ConcernCard
                key={item.concern_id || index}
                item={item}
                index={index}
                labels={labels}
              />
            ))}
          </div>
        </section>
      ) : null}
      <section className="pdf-section">
        <h3>{labels.guidance}</h3>
        <div className="pdf-two-column">
          <article>
            <h4>{labels.generalCare}</h4>
            <ValuesList items={generalCare} empty={labels.notReturned} />
          </article>
          <article>
            <h4>{labels.dailyCare}</h4>
            <ValuesList items={dailyCare} empty={labels.notReturned} />
          </article>
        </div>
      </section>
      {view.morning.length > 0 && (
        <RoutineGroup title={labels.morning} steps={view.morning} labels={labels} />
      )}
      {view.evening.length > 0 && (
        <RoutineGroup title={labels.evening} steps={view.evening} labels={labels} />
      )}
      {view.specialCare.length > 0 && (
        <RoutineGroup title={labels.specialCare} steps={view.specialCare} labels={labels} />
      )}
      {view.professionalEvaluation.length ? (
        <section className="pdf-section">
          <h3>{labels.professionalEvaluation}</h3>
          <ValuesList items={view.professionalEvaluation} empty={labels.notReturned} />
        </section>
      ) : null}
      {view.useLimitations.length ? (
        <section className="pdf-section">
          <h3>{labels.limitations}</h3>
          <ValuesList items={view.useLimitations} empty={labels.notReturned} />
        </section>
      ) : null}
    </section>
  );
}

export default function PrintReportPage({
  report,
  careReportData,
  recommendationData,
  portraits = {},
}) {
  const labels = PAGE_LABELS;
  const [failedFront, setFailedFront] = React.useState(null);
  // A missing or failed original must not be replaced with the demo portrait.
  const front = portraits?.front;
  const availablePortraits =
    front && front === failedFront ? { ...portraits, front: null } : portraits;
  return (
    <div className="derma-pro-page pdf-report-page min-h-dvh bg-[#f5f7f9] text-[#131b2e]">
      <div className="no-print mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-8">
        <div className="pdf-toolbar">
          <div>
            <span className="pdf-live-dot" />
            {labels.report}
          </div>
          <button type="button" onClick={() => window.print()}>
            {labels.print}
          </button>
        </div>
      </div>
      <main className="pdf-report-shell">
        <ReportCover
          report={report}
          labels={labels}
          portrait={availablePortraits?.front}
          sampleFallback={portraits?.sampleFallback?.front}
          onPortraitError={() => setFailedFront(front)}
        />
        <SnapshotChapter report={report} labels={labels} />
        <MapsChapter report={report} portraits={availablePortraits} labels={labels} />
        {(careReportData || recommendationData) && (
          <CareChapter
            careReportData={careReportData}
            recommendationData={recommendationData}
            labels={labels}
          />
        )}
        <footer className="pdf-footer">
          <span>{brand.name}</span>
          <span>{labels.disclaimer}</span>
        </footer>
      </main>
    </div>
  );
}
