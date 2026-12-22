import React from 'react';
import { careText as tx } from '../config/english';
import { buildCarePlanViewModel, isProductUrl } from '../adapters/care-plan-view-model';
const ApiText = ({ children, className = '' }) => (
  <span className={className} data-preserve-api-text="true">
    {children}
  </span>
);

const SurfaceSection = ({ children, className = '' }) => (
  <section className={`min-w-0 space-y-4 ${className}`}>{children}</section>
);

const SectionHeading = ({ icon, title, eyebrow }) => (
  <div className="flex items-center gap-3">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#cceee7] bg-[#e8faf5]">
      <span className="material-symbols-outlined text-lg text-[#008477]" aria-hidden="true">
        {icon}
      </span>
    </span>
    <div className="min-w-0">
      <p className="text-body-sm font-bold uppercase tracking-[0.12em] text-[#718096]">{eyebrow}</p>
      <h2 className="mt-0.5 flex items-center gap-2 text-lg font-bold leading-6 tracking-[-0.02em] text-[#17233a]">
        {title}
      </h2>
    </div>
  </div>
);

const ApiList = ({ items, emptyLabel, ordered = false, compact = false }) => {
  if (!items?.length) return <p className="text-sm text-[#6d7a77]">{emptyLabel}</p>;
  const List = ordered ? 'ol' : 'ul';
  return (
    <List
      className={`pl-5 text-[#52627a] ${compact ? 'space-y-1 text-xs leading-5' : 'space-y-2 text-sm leading-6'} ${ordered ? 'list-decimal' : 'list-disc'}`}
    >
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 24)}`}>
          <ApiText>{item}</ApiText>
        </li>
      ))}
    </List>
  );
};

const ConcernStatementList = ({ items, emptyLabel }) => {
  if (!items?.length) return <p className="text-sm text-[#6d7a77]">{emptyLabel}</p>;
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-[#52627a]">
      {items.map(({ displayName, statement }, index) => (
        <li key={`${displayName}-${index}-${statement.slice(0, 24)}`}>
          {displayName ? (
            <strong className="font-semibold text-[#17233a]">{displayName}: </strong>
          ) : null}
          <ApiText>{statement}</ApiText>
        </li>
      ))}
    </ul>
  );
};

const StatCard = ({ label, value, detail, icon, tone, iconTone, valueTone }) => (
  <div
    className={`flex min-h-[106px] items-center gap-4 rounded-2xl border px-4 py-4 sm:px-4 ${tone}`}
  >
    <span
      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] text-[24px] shadow-[0_4px_10px_rgba(23,35,58,0.12)] ${iconTone}`}
    >
      <span className="material-symbols-outlined" aria-hidden="true">
        {icon}
      </span>
    </span>
    <div className="min-w-0 flex-1">
      <p className={`text-sm font-semibold leading-5 ${valueTone}`}>{label}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <p className={`text-2xl font-bold leading-7 tracking-[-0.03em] tabular-nums ${valueTone}`}>
          {value}
        </p>
        <p className="text-xs leading-4 text-[#64748b]">{detail}</p>
      </div>
    </div>
  </div>
);

const SEVERITY_TONES = {
  mild: {
    border: 'border-emerald-200 hover:border-emerald-300',
    soft: 'bg-emerald-50/60',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    accent: 'text-emerald-700',
  },
  moderate: {
    border: 'border-amber-200 hover:border-amber-300',
    soft: 'bg-amber-50/60',
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    accent: 'text-amber-700',
  },
  severe: {
    border: 'border-rose-200 hover:border-rose-300',
    soft: 'bg-rose-50/60',
    badge: 'border-rose-200 bg-rose-50 text-rose-800',
    accent: 'text-rose-700',
  },
  extreme: {
    border: 'border-red-200 hover:border-red-300',
    soft: 'bg-red-50/60',
    badge: 'border-red-200 bg-red-50 text-red-800',
    accent: 'text-red-700',
  },
  unavailable: {
    border: 'border-[#bcc9c6]/70 hover:border-[#6d7a77]',
    soft: 'bg-slate-50/60',
    badge: 'border-slate-200 bg-slate-100 text-slate-600',
    accent: 'text-slate-600',
  },
};

const severityToneFor = value => {
  const severity = String(value || '')
    .trim()
    .toLowerCase();
  if (/(extreme|critical)/.test(severity)) {
    return SEVERITY_TONES.extreme;
  }
  if (/(severe)/.test(severity)) {
    return SEVERITY_TONES.severe;
  }
  if (/(moderate|medium)/.test(severity)) {
    return SEVERITY_TONES.moderate;
  }
  if (/(mild|low)/.test(severity)) {
    return SEVERITY_TONES.mild;
  }
  return SEVERITY_TONES.unavailable;
};

const severityToneForScore = score => {
  const value = Number(score);
  if (!Number.isFinite(value)) return SEVERITY_TONES.unavailable;
  if (value < 40) return SEVERITY_TONES.extreme;
  if (value < 60) return SEVERITY_TONES.severe;
  if (value < 80) return SEVERITY_TONES.moderate;
  return SEVERITY_TONES.mild;
};

const severityLabelFor = (value, fallback = '—') => {
  if (!value) return fallback;
  const severity = String(value).trim().toLowerCase();
  const labels = [
    [/(extreme|critical)/, 'Extreme'],
    [/(severe)/, 'Severe'],
    [/(moderate|medium)/, 'Moderate'],
    [/(mild|low)/, 'Mild'],
    [/(unknown)/, 'Unrated'],
  ];
  return labels.find(([pattern]) => pattern.test(severity))?.[1] || value;
};

const severityRankFor = value => {
  const severity = String(value || '')
    .trim()
    .toLowerCase();
  if (/(extreme|critical)/.test(severity)) return 4;
  if (/(severe)/.test(severity)) return 3;
  if (/(moderate|medium)/.test(severity)) return 2;
  if (/(mild|low)/.test(severity)) return 1;
  return 0;
};

const concernSeverityFor = item => item.concern?.assessment?.severity;

const ConcernCard = ({ item, index, labels }) => {
  const concern = item.concern;
  const statements = concern?.statements || {};
  const assessment = concern?.assessment || {};
  const severityScores = (Array.isArray(assessment.scores) ? assessment.scores : []).filter(
    score => score?.role === 'severity' && score.value !== null && score.value !== undefined
  );
  const prioritySeverity = severityLabelFor(assessment.severity, labels.notReturned);
  const title = concern?.display_name || item.concern_id || labels.notReturned;
  const priorityTone = severityToneFor(assessment.severity);
  const detailSections = [
    { id: 'appearance_explanation', icon: 'visibility', title: labels.appearance },
    {
      id: 'related_factor',
      icon: 'account_tree',
      title: 'Related factors',
    },
    { id: 'general_care', icon: 'spa', title: labels.generalCare },
    { id: 'daily_care', icon: 'routine', title: labels.dailyCare },
    { id: 'misconception_boundary', icon: 'info', title: labels.boundary },
    {
      id: 'professional_evaluation',
      icon: 'medical_services',
      title: labels.professionalEvaluation,
    },
    { id: 'use_limitation', icon: 'info', title: labels.useLimitations },
  ].filter(section => listFor(statements[section.id]).length);

  return (
    <article className="rounded-[22px] border border-[#e1e9f0] bg-white p-6 shadow-[0_8px_24px_rgba(23,35,58,0.045)] sm:p-8 lg:p-10">
      <div className="flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-sm font-bold tabular-nums text-indigo-700">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xl font-bold leading-7 tracking-[-0.025em] text-[#17233a]">
              {title}
            </h3>
            <span
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${priorityTone.badge}`}
            >
              {prioritySeverity}
            </span>
            {severityScores.map((score, scoreIndex) => (
              <span
                key={`${score.role}-${scoreIndex}`}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${severityToneForScore(score.value).badge}`}
              >
                {labels.severityScore}: <strong className="font-mono">{score.value}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {concern?.summary ? (
        <p className="mt-7 text-sm leading-6 text-[#24344d]" data-preserve-api-text="true">
          {concern.summary}
        </p>
      ) : !concern ? (
        <p className="mt-7 text-sm text-[#64748b]">{labels.reportConcernMissing}</p>
      ) : null}

      {detailSections.length ? (
        <div className="mt-7 space-y-6">
          {detailSections.map(section => (
            <section className="border-l-[3px] border-indigo-500 pl-4" key={section.id}>
              <h4 className="mb-1.5 text-sm font-semibold text-[#17233a]">{section.title}</h4>
              <ApiList items={statements[section.id]} emptyLabel={labels.notReturned} compact />
            </section>
          ))}
        </div>
      ) : null}

      <div className="mt-7 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4">
        <span
          className="material-symbols-outlined mr-0.5 text-base text-[#008477]"
          aria-hidden="true"
        >
          verified
        </span>
        <p className="mr-1 text-xs text-[#64748b]">{labels.routineLinks}</p>
        {item.linkedSteps.length ? (
          item.linkedSteps.map(({ routineId, step }, stepIndex) => (
            <span
              key={`${routineId}-${step.step_order}-${stepIndex}`}
              className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${routineId === 'morning' ? 'border-amber-200 bg-amber-50 text-amber-800' : routineId === 'evening' ? 'border-indigo-200 bg-indigo-50 text-indigo-800' : 'border-teal-200 bg-teal-50 text-teal-800'}`}
            >
              {routineId === 'morning'
                ? labels.morning
                : routineId === 'evening'
                  ? labels.evening
                  : labels.specialCare}
              {' · '}
              {labels.step} {step.step_order}
            </span>
          ))
        ) : (
          <span className="text-xs text-[#6d7a77]">{labels.noRoutineLink}</span>
        )}
      </div>
    </article>
  );
};

const listFor = value =>
  Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.trim()) : [];

const ROUTINE_TONES = {
  morning: {
    panel: 'border-amber-200 bg-[#fffaf0]',
    icon: 'bg-[#ffac08] text-white shadow-[0_4px_10px_rgba(217,130,0,0.22)]',
    step: 'bg-amber-500',
    accent: 'text-amber-800',
    soft: 'bg-amber-50/80',
    border: 'border-amber-100',
  },
  evening: {
    panel: 'border-indigo-200 bg-[#f7f8ff]',
    icon: 'bg-[#5148e5] text-white shadow-[0_4px_10px_rgba(81,72,229,0.2)]',
    step: 'bg-indigo-600',
    accent: 'text-indigo-800',
    soft: 'bg-indigo-50/80',
    border: 'border-indigo-100',
  },
  special: {
    panel: 'border-teal-200 bg-[#f2fbf9]',
    icon: 'bg-teal-700 text-white shadow-[0_4px_10px_rgba(0,105,95,0.18)]',
    step: 'bg-teal-700',
    accent: 'text-teal-800',
    soft: 'bg-teal-50/80',
    border: 'border-teal-100',
  },
};

const RoutineStep = ({ step, index, labels, tone = ROUTINE_TONES.special }) => {
  const product = step.product || {};
  const usage = step.usage || {};
  const productTitle = [product.brand_name, product.product_name].filter(Boolean).join(' · ');
  const selectedAppearance = [
    step.selected_appearance,
    step.selected_appearances,
    step.selected_manifestation,
    step.selected_manifestations,
    step.selected_feature,
    step.selected_features,
    step.selected_effect,
    step.selected_effects,
    step.selected_rule,
    step.selection_rule,
    step.selection_reason,
    step.selection_rationale,
    step.selection_summary,
    product.selected_appearance,
    product.selected_manifestation,
    product.selection_rule,
  ]
    .flatMap(value => (Array.isArray(value) ? value : [value]))
    .map(value => {
      if (typeof value === 'string') return value.trim();
      const description = value?.label || value?.name || value?.text || value?.description;
      const reason = value?.reason || value?.summary;
      return [description, reason].filter(Boolean).join(' · ').trim();
    })
    .filter(Boolean)
    .filter((value, valueIndex, values) => values.indexOf(value) === valueIndex);
  const coveredNames = (step.covered_concerns || [])
    .filter(Boolean)
    .map(concernId => labels.concernNames?.[concernId] || concernId);

  return (
    <article
      className={`mb-4 min-w-0 rounded-2xl border bg-white p-4 shadow-[0_3px_12px_rgba(23,35,58,0.04)] sm:p-5 ${tone.border}`}
    >
      <div className="flex flex-wrap items-start gap-3 border-b border-slate-200/80 pb-4">
        <span
          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-white ${tone.step}`}
        >
          {step.step_order || index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className={`text-body-sm font-bold uppercase tracking-[0.12em] ${tone.accent}`}>
              {labels.step} {step.step_order || index + 1} · {step.slot_id || labels.step} ·{' '}
              {step.category || labels.notReturned}
            </p>
            {selectedAppearance.slice(0, 1).map(appearance => (
              <span
                key={appearance}
                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800"
              >
                {appearance}
              </span>
            ))}
          </div>
          <h4 className="mt-1 break-words text-[15px] font-bold leading-5 text-[#17233a]">
            {productTitle ? <ApiText>{productTitle}</ApiText> : labels.productNotReturned}
          </h4>
          {product.product_id ? (
            <p className="mt-1 break-all font-mono text-body-sm text-[#8a9bb1]">
              {product.product_id}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-start gap-2">
          {isProductUrl(product.purchase_url) ? (
            <>
              <span className="hidden rounded-md border border-[#bcefe6] bg-[#effbf8] px-2 py-1 text-xs font-semibold text-[#08766e] sm:inline-flex">
                {labels.primaryProductBadge}
              </span>
              <a
                className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg bg-[#087d72] px-3 text-xs font-semibold text-white transition hover:bg-[#066b62]"
                href={product.purchase_url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  shopping_bag
                </span>
                {labels.shopNow}
                <span className="material-symbols-outlined text-sm" aria-hidden="true">
                  open_in_new
                </span>
              </a>
            </>
          ) : null}
        </div>
      </div>

      {step.why_this_step ? (
        <p className="mt-4 text-body-md leading-6 text-[#52627a]">
          <strong className="mr-1 text-[#17233a]">{labels.whyThisStep}</strong>
          <ApiText>{step.why_this_step}</ApiText>
        </p>
      ) : null}

      <div className="mt-4 grid gap-2.5 md:grid-cols-2">
        <div className={`rounded-xl border p-3 ${tone.soft} ${tone.border}`}>
          <h5 className={`mb-1.5 text-xs font-bold ${tone.accent}`}>{labels.usage}</h5>
          <div className="space-y-1 text-body-md leading-6 text-[#3d4947]">
            {usage.frequency ? (
              <p>
                <span className="text-[#6d7a77]">{labels.frequency}: </span>
                <ApiText>{usage.frequency}</ApiText>
              </p>
            ) : null}
            {usage.quantity ? (
              <p>
                <span className="text-[#6d7a77]">{labels.quantity}: </span>
                <ApiText>{usage.quantity}</ApiText>
              </p>
            ) : null}
            {usage.instructions?.length ? (
              <ApiList items={usage.instructions} emptyLabel={labels.notReturned} />
            ) : null}
            {!usage.frequency && !usage.quantity && !usage.instructions?.length ? (
              <p className="text-[#6d7a77]">{labels.usageNotReturned}</p>
            ) : null}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
          <h5 className="mb-1.5 text-xs font-bold text-slate-800">{labels.cautions}</h5>
          {step.cautions?.length ? (
            <ApiList items={step.cautions} emptyLabel={labels.notReturned} />
          ) : (
            <p className="text-body-md leading-6 text-[#6d7a77]">{labels.cautionsNotReturned}</p>
          )}
        </div>
      </div>

      {selectedAppearance.length ? (
        <div className="mt-3 rounded-xl border border-emerald-200/80 bg-[#f5fcfa] px-3 py-2.5 text-xs leading-5 text-emerald-900">
          <span className="font-semibold">{labels.selectedAppearance}: </span>
          <span>{selectedAppearance.join(' · ')}</span>
        </div>
      ) : null}

      <div className="mt-3 border-t border-[#e8edf3] pt-3">
        <p className="mb-2 text-body-sm font-semibold text-[#718096]">{labels.coveredConcerns}</p>
        {coveredNames.length ? (
          <div className="flex flex-wrap gap-1.5">
            {coveredNames.map(concernId => (
              <span
                key={concernId}
                className="break-all rounded-full border border-[#dce6ee] bg-white px-2.5 py-1 text-xs text-[#475569]"
              >
                {concernId}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#6d7a77]">{labels.noCoveredConcerns}</p>
        )}
      </div>

      <details className="mt-3 border-t border-[#e8edf3] pt-2">
        <summary className="min-h-10 cursor-pointer list-none py-2 text-xs font-semibold text-[#00685f] marker:hidden">
          {labels.alternatives} ({step.alternatives?.length || 0})
        </summary>
        {step.alternatives?.length ? (
          <ul className="mt-2 space-y-2">
            {step.alternatives.map((alternative, alternativeIndex) => (
              <li
                key={alternative.product_id || alternativeIndex}
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${tone.soft} ${tone.border}`}
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium text-[#131b2e]">
                    <ApiText>
                      {[alternative.brand_name, alternative.product_name]
                        .filter(Boolean)
                        .join(' · ') || labels.productNotReturned}
                    </ApiText>
                  </p>
                  {alternative.product_id ? (
                    <p className="mt-0.5 break-all font-mono text-body-sm text-[#6d7a77]">
                      {alternative.product_id}
                    </p>
                  ) : null}
                </div>
                {isProductUrl(alternative.purchase_url) ? (
                  <a
                    className="inline-flex min-h-10 items-center rounded-lg border border-[#cbd5e1] bg-white px-3 text-xs font-semibold text-[#00685f] hover:bg-slate-50"
                    href={alternative.purchase_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {labels.viewProduct}
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs text-[#6d7a77]">{labels.alternativesNotReturned}</p>
        )}
      </details>
    </article>
  );
};

const RoutineColumn = ({ title, subtitle, steps, icon, routineLabel, labels, tone }) => (
  <section className={`min-w-0 rounded-[22px] border p-4 sm:p-5 ${tone.panel}`}>
    <div className="mb-5 flex items-center gap-3 border-b border-slate-200/80 pb-4">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${tone.icon}`}
      >
        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
          {icon}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-bold tracking-[-0.02em] text-[#17233a]">{title}</h3>
        <p className={`mt-0.5 text-body-sm leading-4 ${tone.accent}`}>{subtitle}</p>
      </div>
      <span
        className={`hidden shrink-0 rounded-full border px-3 py-1 text-xs font-bold tracking-wide sm:inline-flex ${tone.border} ${tone.soft} ${tone.accent}`}
      >
        {routineLabel}
      </span>
    </div>
    {steps.length ? (
      <div>
        {steps.map((step, index) => (
          <RoutineStep
            key={`${step.slot_id}-${step.step_order}-${index}`}
            step={step}
            index={index}
            labels={{ ...labels, stepCount: steps.length }}
            tone={tone}
          />
        ))}
      </div>
    ) : (
      <p className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-4 text-sm text-[#64748b]">
        {labels.routineNotReturned}
      </p>
    )}
  </section>
);

export default function CarePlanContent({ careReportData, recommendationData }) {
  const [activePriorityConcernId, setActivePriorityConcernId] = React.useState(null);
  const [concernPickerOpen, setConcernPickerOpen] = React.useState(false);
  const concernPickerTriggerRef = React.useRef(null);
  const concernPickerSelectedRef = React.useRef(null);
  const concernPickerCloseRef = React.useRef(null);
  const concernNames = Object.fromEntries(
    (Array.isArray(careReportData?.concerns) ? careReportData.concerns : [])
      .filter(concern => concern?.concern_id && concern?.display_name)
      .map(concern => [concern.concern_id, concern.display_name])
  );
  const labels = {
    notReturned: tx('notReturned'),
    focus: tx('focus'),
    priority: tx('priority'),
    appearance: tx('appearance'),
    dailyCare: tx('dailyCare'),
    generalCare: tx('generalCareTitle'),
    boundary: tx('boundary'),
    professionalEvaluation: tx('professionalEvaluation'),
    useLimitations: tx('useLimitations'),
    routineLinks: tx('routineLinks'),
    primaryProductBadge: 'MAIN PRODUCT',
    shopNow: 'Shop now',
    selectedAppearance: 'Selected appearance',
    morning: tx('morning'),
    reportAssessment: tx('reportAssessment'),
    severityScore: tx('severityScore'),
    assessmentDisagreement: tx('assessmentDisagreement'),
    regionalHeterogeneity: tx('regionalHeterogeneity'),
    reportConcernMissing: tx('reportConcernMissing'),
    evening: tx('evening'),
    specialCare: tx('specialCare'),
    step: tx('step'),
    noRoutineLink: tx('noRoutineLink'),
    productNotReturned: tx('productNotReturned'),
    viewProduct: tx('viewProduct'),
    linkNotReturned: tx('linkNotReturned'),
    whyThisStep: tx('whyThisStep'),
    usage: tx('usage'),
    frequency: tx('frequency'),
    quantity: tx('quantity'),
    usageNotReturned: tx('usageNotReturned'),
    cautions: tx('cautions'),
    cautionsNotReturned: tx('cautionsNotReturned'),
    coveredConcerns: tx('coveredConcerns'),
    concernNames,
    noCoveredConcerns: tx('noCoveredConcerns'),
    alternatives: tx('alternatives'),
    alternativesNotReturned: tx('alternativesNotReturned'),
    routineNotReturned: tx('routineNotReturned'),
  };
  const view = buildCarePlanViewModel(careReportData, recommendationData);
  const rankedPriorityConcerns = view.priorityConcerns
    .map((item, index) => ({
      item,
      index,
      severityRank: severityRankFor(concernSeverityFor(item)),
    }))
    .sort((a, b) => b.severityRank - a.severityRank || a.index - b.index);
  const displayedPriorityConcerns = rankedPriorityConcerns.map(({ item }) => item);
  const selectedPriorityConcern =
    displayedPriorityConcerns.find(item => item.concern_id === activePriorityConcernId) ||
    displayedPriorityConcerns[0];

  React.useEffect(() => {
    if (!concernPickerOpen) return undefined;
    const originalOverflow = document.body.style.overflow;
    const trigger = concernPickerTriggerRef.current;
    const onKeyDown = event => {
      if (event.key === 'Escape') setConcernPickerOpen(false);
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        document.querySelectorAll(
          '.care-plan-concern-picker button:not([disabled]), .care-plan-concern-picker a[href]'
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
    const frame = window.requestAnimationFrame(() =>
      (concernPickerSelectedRef.current || concernPickerCloseRef.current)?.focus()
    );
    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener('keydown', onKeyDown);
      window.cancelAnimationFrame(frame);
      trigger?.focus();
    };
  }, [concernPickerOpen]);
  const recommendation = view.recommendations || {};
  const shopping = recommendation.shopping_summary || {};
  const hasRoutine = Boolean(view.morning.length || view.evening.length || view.specialCare.length);
  if (!careReportData && !hasRoutine)
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <section className="rounded-2xl border border-outline-variant bg-white p-6">
          <h1 className="text-xl font-semibold">{tx('title')}</h1>
          <p className="mt-3 leading-relaxed">
            This report includes skin measurements only. To view a care plan, include skincare
            advice with your analysis.
          </p>
        </section>
      </main>
    );
  const reportWarnings = listFor(careReportData?.warnings);

  return (
    <main
      id="main-content"
      className="mx-auto min-w-0 w-full max-w-[1536px] space-y-7 px-4 pt-6 pb-24 sm:px-6 sm:pb-24 lg:px-10 md:pb-6"
    >
      {reportWarnings.length > 0 && (
        <section
          aria-label={tx('sectionSafety')}
          className="rounded-lg border border-[#d7c391] bg-[#fffaf0] px-4 py-3 text-sm text-[#59491f]"
        >
          <h2 className="font-semibold">{tx('sectionSafety')}</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {reportWarnings.map((warning, index) => (
              <li key={`${index}-${warning}`}>{warning}</li>
            ))}
          </ul>
        </section>
      )}
      <section className="relative overflow-hidden rounded-[24px] border border-[#bcefe6] bg-[#f2fbf9] p-5 sm:p-8 lg:p-10">
        <div className="max-w-[720px] border-b border-[#cceee7] pb-7">
          <div className="inline-flex min-h-8 items-center gap-2 rounded-full border border-[#9debdc] bg-[#dff8f2] px-3.5 py-1 text-xs font-semibold tracking-wide text-[#00685f]">
            <span className="h-2 w-2 rounded-full bg-[#51b8aa]" />
            {tx('eyebrow')}
          </div>
          <h1 className="mt-4 text-[27px] font-bold leading-tight tracking-[-0.035em] text-[#101827] sm:text-[32px]">
            {tx('title')}
          </h1>
          {recommendation.overview ? (
            <p
              className="mt-3 max-w-[700px] text-[15px] leading-[1.7] text-[#52627a]"
              data-preserve-api-text="true"
            >
              {recommendation.overview}
            </p>
          ) : (
            <p className="mt-3 text-[15px] leading-6 text-[#64748b]">
              {'Explore your skin observations and care guidance below.'}
            </p>
          )}
        </div>

        <div
          className={
            hasRoutine
              ? 'grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2 xl:grid-cols-4 xl:gap-4'
              : 'max-w-md pt-6'
          }
        >
          <StatCard
            label={tx('priorityCount')}
            value={view.priorityConcerns.length}
            detail={recommendationData ? tx('priorityCountDetail') : 'From your care report'}
            icon="priority_high"
            tone="border-[#ffd3d8] bg-[#fffafa]"
            iconTone="bg-[#ff405b] text-white"
            valueTone="text-[#d91f39]"
          />
          {hasRoutine && (
            <>
              <StatCard
                label={tx('morningCount')}
                value={view.morning.length}
                detail={`(${view.morning.length} ${tx('steps')})`}
                icon="light_mode"
                tone="border-[#ffe2a1] bg-[#fffdfa]"
                iconTone="bg-[#ff9f00] text-white"
                valueTone="text-[#d66a00]"
              />
              <StatCard
                label={tx('eveningCount')}
                value={view.evening.length}
                detail={`(${view.evening.length} ${tx('steps')})`}
                icon="dark_mode"
                tone="border-[#d9dcff] bg-[#fbfbff]"
                iconTone="bg-[#5148e5] text-white"
                valueTone="text-[#202a84]"
              />
              <StatCard
                label={tx('productCount')}
                value={shopping.primary_product_count ?? tx('notReturned')}
                detail={tx('productCountDetail')}
                icon="shopping_bag"
                tone="border-[#bcefe6] bg-[#fbfefd]"
                iconTone="bg-[#079b8c] text-white"
                valueTone="text-[#08766e]"
              />
            </>
          )}
        </div>
      </section>

      <SurfaceSection className="space-y-3">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="flex items-start gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#dcf8f2] text-[#008477]">
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                biotech
              </span>
            </span>
            <div>
              <p className="text-body-sm font-semibold tracking-wide text-[#536779]">
                01 / {tx('sectionAnalysis')}
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-[-0.025em] text-[#17233a] sm:text-2xl">
                {tx('concernsTitle')}
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {['severe', 'moderate'].map(level => {
              const count = view.priorityConcerns.filter(item =>
                level === 'severe'
                  ? /^(severe|extreme|critical)$/i.test(String(concernSeverityFor(item) || ''))
                  : /^(moderate|medium)$/i.test(String(concernSeverityFor(item) || ''))
              ).length;
              if (!count) return null;
              const tone = severityToneFor(level);
              return (
                <span
                  className={`rounded-full border px-2.5 py-1 font-semibold ${tone.badge}`}
                  key={level}
                >
                  {level === 'severe' ? 'High priority' : 'Monitor'} {count}
                </span>
              );
            })}
          </div>
        </div>
        {displayedPriorityConcerns.length ? (
          <>
            <div
              className="hidden gap-2 overflow-x-auto pb-1 md:flex"
              role="group"
              aria-label={tx('concernsTitle')}
            >
              {displayedPriorityConcerns.map((item, index) => (
                <button
                  key={item.concern_id || index}
                  type="button"
                  aria-pressed={selectedPriorityConcern?.concern_id === item.concern_id}
                  onClick={() => setActivePriorityConcernId(item.concern_id)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00685f] focus-visible:ring-offset-2 ${selectedPriorityConcern?.concern_id === item.concern_id ? 'border-[#008378] bg-[#e9faf6] text-[#005d55]' : 'border-[#dce5e3] bg-white text-[#3d4947] hover:border-[#9fd4ca]'}`}
                >
                  <span className="text-xs text-[#6d7a77]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span>{item.concern?.display_name || item.concern_id}</span>
                  <span
                    className={`rounded-full border px-1.5 py-0.5 text-xs ${severityToneFor(concernSeverityFor(item)).badge}`}
                  >
                    {severityLabelFor(concernSeverityFor(item), tx('notReturned'))}
                  </span>
                </button>
              ))}
            </div>
            <button
              aria-expanded={concernPickerOpen}
              aria-haspopup="dialog"
              aria-controls="care-plan-concern-picker"
              aria-label={`Change focus, current: ${selectedPriorityConcern?.concern?.display_name || selectedPriorityConcern?.concern_id}`}
              className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-[#b9d9d3] bg-white px-3 py-2.5 text-left shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition hover:border-[#008378] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00685f] focus-visible:ring-offset-2 md:hidden"
              onClick={() => setConcernPickerOpen(true)}
              ref={concernPickerTriggerRef}
              type="button"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#e8faf5] text-sm font-bold text-[#00685f]">
                {String(displayedPriorityConcerns.indexOf(selectedPriorityConcern) + 1).padStart(
                  2,
                  '0'
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-[#718096]">
                  {'Current focus'}
                </span>
                <span className="mt-0.5 block truncate text-sm font-bold text-[#17233a]">
                  {selectedPriorityConcern?.concern?.display_name ||
                    selectedPriorityConcern?.concern_id}
                </span>
              </span>
              <span
                className={`hidden shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold min-[380px]:inline-flex ${severityToneFor(concernSeverityFor(selectedPriorityConcern)).badge}`}
              >
                {severityLabelFor(concernSeverityFor(selectedPriorityConcern), tx('notReturned'))}
              </span>
              <span className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg bg-[#00685f] px-2.5 text-xs font-bold text-white shadow-sm">
                <span>{'Change'}</span>
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  expand_more
                </span>
              </span>
            </button>
            <div>
              <ConcernCard
                item={selectedPriorityConcern}
                index={displayedPriorityConcerns.indexOf(selectedPriorityConcern)}
                labels={labels}
              />
            </div>
            {concernPickerOpen ? (
              <div className="fixed inset-0 z-[90] flex items-end justify-center md:hidden">
                <button
                  aria-label={'Close focus selector'}
                  className="absolute inset-0 bg-slate-950/45"
                  onClick={() => setConcernPickerOpen(false)}
                  type="button"
                />
                <section
                  aria-labelledby="care-plan-concern-picker-title"
                  aria-modal="true"
                  className="care-plan-concern-picker relative z-10 flex max-h-[76dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#d8e1e5] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_36px_rgba(15,23,42,0.2)]"
                  id="care-plan-concern-picker"
                  role="dialog"
                >
                  <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#e5ebef] px-4 pb-3 pt-4">
                    <div>
                      <h3
                        className="text-base font-bold text-[#17233a]"
                        id="care-plan-concern-picker-title"
                      >
                        {'Choose a focus'}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#718096]">
                        {displayedPriorityConcerns.length} {'focus areas'}
                      </p>
                    </div>
                    <button
                      aria-label={'Close'}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f5f7] text-[#52627a] transition-colors hover:bg-[#e7edef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00685f]"
                      onClick={() => setConcernPickerOpen(false)}
                      ref={concernPickerCloseRef}
                      type="button"
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>
                  <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain p-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {displayedPriorityConcerns.map((item, index) => {
                      const selected = selectedPriorityConcern?.concern_id === item.concern_id;
                      const tone = severityToneFor(concernSeverityFor(item));
                      return (
                        <button
                          aria-pressed={selected}
                          className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00685f] focus-visible:ring-offset-2 ${selected ? 'border-[#008378] bg-[#e9faf6]' : 'border-[#dce5e3] bg-white hover:bg-[#f7fbfa]'}`}
                          key={item.concern_id || index}
                          onClick={() => {
                            setActivePriorityConcernId(item.concern_id);
                            setConcernPickerOpen(false);
                          }}
                          ref={selected ? concernPickerSelectedRef : undefined}
                          type="button"
                        >
                          <span className="w-7 shrink-0 text-center font-mono text-xs font-bold text-[#718096]">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#17233a]">
                            {item.concern?.display_name || item.concern_id}
                          </span>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-1 text-xs font-semibold ${tone.badge}`}
                          >
                            {severityLabelFor(concernSeverityFor(item), tx('notReturned'))}
                          </span>
                          {selected ? (
                            <span
                              className="material-symbols-outlined shrink-0 text-[#00685f]"
                              aria-hidden="true"
                            >
                              check
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            ) : null}
          </>
        ) : (
          <p className="rounded-xl border border-dashed border-[#bcc9c6] bg-white p-5 text-sm text-[#6d7a77]">
            {tx('priorityNotReturned')}
          </p>
        )}
      </SurfaceSection>

      {hasRoutine && (
        <SurfaceSection>
          <SectionHeading
            icon="calendar_month"
            eyebrow={`02 / ${tx('sectionRoutine')}`}
            title={tx('routineTitle')}
          />
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <RoutineColumn
              title={tx('morningRoutine')}
              subtitle={tx('morningSubtitle')}
              steps={view.morning}
              icon="light_mode"
              routineLabel="AM ROUTINE"
              labels={labels}
              tone={ROUTINE_TONES.morning}
            />
            <RoutineColumn
              title={tx('eveningRoutine')}
              subtitle={tx('eveningSubtitle')}
              steps={view.evening}
              icon="dark_mode"
              routineLabel="PM ROUTINE"
              labels={labels}
              tone={ROUTINE_TONES.evening}
            />
            {view.specialCare.length > 0 && (
              <RoutineColumn
                title={tx('specialCare')}
                steps={view.specialCare}
                icon="spa"
                routineLabel="SPECIAL CARE"
                labels={labels}
                tone={ROUTINE_TONES.special}
              />
            )}
          </div>
        </SurfaceSection>
      )}

      {view.allProfessionalEvaluations.length || view.allUseLimitations.length ? (
        <SurfaceSection>
          <SectionHeading
            icon="health_and_safety"
            eyebrow={`${hasRoutine ? '03' : '02'} / ${tx('sectionSafety')}`}
            title={tx('professionalTitle')}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            {view.allProfessionalEvaluations.length ? (
              <article className="rounded-2xl border border-rose-200 bg-[#fff7f8] p-5 sm:p-6">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-rose-800">
                  <span
                    className="material-symbols-outlined rounded-lg bg-rose-100 p-1.5 text-lg text-rose-600"
                    aria-hidden="true"
                  >
                    emergency
                  </span>
                  {tx('professionalEvaluation')}
                </h3>
                <ConcernStatementList
                  items={view.allProfessionalEvaluations}
                  emptyLabel={tx('notReturned')}
                />
              </article>
            ) : null}
            {view.allUseLimitations.length ? (
              <article className="rounded-2xl border border-slate-200 bg-[#f6f9fc] p-5 sm:p-6">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
                  <span
                    className="material-symbols-outlined rounded-lg bg-white p-1.5 text-lg text-slate-600"
                    aria-hidden="true"
                  >
                    shield
                  </span>
                  {tx('useLimitations')}
                </h3>
                <ConcernStatementList
                  items={view.allUseLimitations}
                  emptyLabel={tx('notReturned')}
                />
              </article>
            ) : null}
          </div>
        </SurfaceSection>
      ) : null}
    </main>
  );
}
