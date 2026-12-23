import Head from 'next/head';
import { Component, useEffect, useRef, useState } from 'react';
import SkinSnapshot from '../report/snapshot';
import DetailedMapsPage from '../report/detailed-maps';
import CarePlanPage from '../report/care-plan';
import PrintReportPage from '../report/print-report';
import { getProfessionalReport } from '../adapters/professional-report';
import { brand } from '../config/brand';
import sampleAnalysis from '../config/skin-analyze-sample/pro-api-response.json';
import sampleCare from '../config/skin-analyze-sample/care-report.en.json';
import sampleProducts from '../config/skin-analyze-sample/product-recommendation.en.json';
import samplePhoto from '../config/skin-analyze-sample/front-portrait.jpg';

// Only the availability flag crosses the server/browser boundary.
export function getServerSideProps() {
  return { props: { liveEnabled: Boolean(process.env.SKINCHECK_API_KEY?.trim()) } };
}

const steps = [
  ['overview', '02', 'Overview'],
  ['maps', '03', 'Skin maps'],
  ['routine', '04', 'Care plan'],
  ['pdf', 'print', 'PDF'],
];

const demo = {
  label: 'Local demo',
  report: getProfessionalReport('en', { response: sampleAnalysis, reportData: sampleCare }),
  portrait: samplePhoto.src,
  careReportData: sampleCare,
  recommendationData: sampleProducts,
};

function Icon({ children }) {
  return (
    <span aria-hidden="true" className="material-symbols-outlined">
      {children}
    </span>
  );
}

function PhotoForm({ liveEnabled, busy, onSubmit }) {
  return (
    <section
      id="photo-form"
      aria-label="Live analysis"
      className="mt-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950"
    >
      {liveEnabled ? (
        <form className="flex flex-wrap items-center gap-4" onSubmit={onSubmit}>
          <label className="grid min-w-0 gap-1">
            <span className="font-semibold">Front portrait · JPEG up to 8 MB</span>
            <input
              required
              disabled={busy}
              name="photo"
              type="file"
              accept="image/jpeg"
              className="w-full min-w-0"
            />
          </label>
          <label className="inline-flex items-center gap-2">
            <input disabled={busy} name="advice" type="checkbox" className="accent-teal-700" />
            Include skincare advice
          </label>
          <button className="action primary" type="submit" disabled={busy}>
            {busy ? 'Analyzing…' : 'Run analysis'}
          </button>
          <p className="w-full text-xs leading-5">
            Choose a photo you have permission to use. Running analysis sends it through this server
            to SkinCheck. Analysis and optional advice use API credits.
          </p>
        </form>
      ) : (
        <p className="leading-6">
          To enable photo analysis, set <code>SKINCHECK_API_KEY</code> in <code>.env.local</code> on
          the server and restart the app. You can explore the sample or import a Pro JSON file
          without a key.
        </p>
      )}
    </section>
  );
}

function Toolbar({ record, onLoad, step, onStep, liveEnabled }) {
  const importInput = useRef(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  function show(next, message = '') {
    onLoad(next);
    setPhotoOpen(false);
    setNotice(message);
  }

  async function importFile(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file || busy) return;
    if (file.size > 32 * 1024 * 1024) {
      setNotice('Choose a Pro response file up to 32 MB.');
      return;
    }
    setBusy(true);
    try {
      const response = JSON.parse(await file.text());
      const report = getProfessionalReport('en', { response });
      show({ label: 'Imported JSON', report });
    } catch {
      setNotice('Choose a valid JSON file from a successful Skin Analysis Pro request.');
    } finally {
      setBusy(false);
    }
  }

  async function analyze(event) {
    event.preventDefault();
    if (busy || !liveEnabled) return;
    const form = new FormData(event.currentTarget);
    const photo = form.get('photo');
    if (photo?.type !== 'image/jpeg' || !photo.size || photo.size > 8 * 1024 * 1024) {
      setNotice('Choose a JPEG portrait up to 8 MB.');
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch(form.has('advice') ? '/api/analyze?advice=1' : '/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: photo,
        cache: 'no-store',
        redirect: 'error',
      });
      const result = await response.json();
      if (!response.ok) {
        setNotice(result.error || 'The analysis could not be completed.');
        return;
      }
      const report = getProfessionalReport('en', {
        response: result.analysis,
        reportData: result.advice,
        sampledAt: result.analysis.data.created_at,
      });
      show(
        {
          label: 'Photo analysis',
          report,
          portrait: URL.createObjectURL(photo),
          careReportData: result.advice,
          // Attach your own catalog matches here, separate from skincare advice.
          recommendationData: null,
        },
        result.warning
      );
    } catch {
      setNotice('Could not display the result. Check your task status before submitting again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <header className="no-print border-b border-[#dce5e3] bg-white">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-3 gap-y-2 py-1.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-white">
              <Icon>dermatology</Icon>
            </span>
            <span className="text-base font-bold tracking-tight text-[#1e3935] [overflow-wrap:anywhere]">
              {brand.name}
            </span>
            <span
              role="status"
              className="shrink-0 rounded-full border border-[#cfe7e2] bg-[#f0faf7] px-2.5 py-1 text-xs font-semibold text-[#007368]"
            >
              {record.label}
            </span>
          </div>
          <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:gap-2 max-sm:[&>button]:px-1.5 max-[370px]:[&_.material-symbols-outlined]:hidden">
            <button
              type="button"
              className="action compact grow"
              disabled={busy}
              onClick={() => show(demo)}
            >
              <Icon>home</Icon>Demo
            </button>
            <button
              type="button"
              className="action compact grow"
              disabled={busy}
              onClick={() => importInput.current.click()}
              title="Open a Pro response in this browser"
            >
              <Icon>upload_file</Icon>Import JSON
            </button>
            <input
              aria-label="Import Pro JSON"
              type="file"
              accept=".json,application/json"
              ref={importInput}
              onChange={importFile}
              hidden
            />
            <button
              type="button"
              className="action compact primary grow"
              aria-controls="photo-form"
              aria-expanded={photoOpen}
              disabled={busy}
              onClick={() => {
                setPhotoOpen(!photoOpen);
                setNotice('');
              }}
            >
              <Icon>add_a_photo</Icon>Analyze photo
            </button>
          </div>
        </div>
        {photoOpen && <PhotoForm liveEnabled={liveEnabled} busy={busy} onSubmit={analyze} />}
        {notice && (
          <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-950" role="alert">
            {notice}
          </p>
        )}
        <nav
          className="flex items-stretch justify-between gap-1 sm:justify-start sm:gap-5"
          aria-label="Report sections"
        >
          {steps.map(([id, index, title]) => (
            <button
              key={id}
              type="button"
              data-step={id}
              aria-current={step === id ? 'step' : undefined}
              className={
                'inline-flex min-h-11 items-center justify-center gap-1 whitespace-nowrap border-b-2 px-0.5 text-xs font-semibold transition-colors sm:gap-2 sm:px-2 sm:text-sm ' +
                (step === id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-slate-600 hover:text-primary')
              }
              onClick={() => onStep(id)}
            >
              {id === 'pdf' ? (
                <Icon>print</Icon>
              ) : (
                <span className="hidden font-mono text-[11px] min-[375px]:inline sm:text-xs">{index}</span>
              )}
              {title}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

// A malformed third-party file must leave the demo and import controls usable.
class ReportBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <p className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8" role="alert">
          This report contains unsupported values. Import another Pro response or return to Demo.
        </p>
      );
    return this.props.children;
  }
}

export default function ReportStudio({ liveEnabled }) {
  const [record, setRecord] = useState(demo);
  const [revision, setRevision] = useState(0);
  const [step, setStep] = useState('overview');
  const [moduleId, setModuleId] = useState(null);
  const [layer, setLayer] = useState('layerPore');
  const previousStep = useRef(step);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [step]);

  useEffect(() => {
    const url = record.portrait;
    return () => {
      if (url?.startsWith('blob:')) URL.revokeObjectURL(url);
    };
  }, [record]);

  function changeRecord(next) {
    setRecord(next);
    setRevision(current => current + 1);
    setLayer('layerPore');
    setModuleId(null);
    setStep('overview');
    if (step === 'overview') window.scrollTo(0, 0);
  }

  function handleAction(action, event) {
    if (event?.currentTarget?.tagName === 'A') event.preventDefault();
    if (action.startsWith('view-evidence:')) {
      setLayer(action.slice('view-evidence:'.length));
      setStep('maps');
    } else if (action.startsWith('2.')) setStep('overview');
    else if (action.startsWith('3.') || action === 'maps' || action === 'view-evidence')
      setStep('maps');
    else if (action.startsWith('4.') || action === 'routine') setStep('routine');
    else setLayer(action);
  }

  const { report, portrait, careReportData, recommendationData } = record;
  const portraits = portrait ? { front: portrait } : {};
  return (
    <div className="derma-pro-page min-h-dvh bg-[#f5f7f9] text-[#131b2e] print:bg-white">
      <Head>
        <title>{brand.name + ' · Skin analysis report'}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Toolbar
        record={record}
        onLoad={changeRecord}
        step={step}
        onStep={setStep}
        liveEnabled={liveEnabled}
      />
      <ReportBoundary key={revision}>
        {step === 'overview' && (
          <SkinSnapshot
            hideTopAdvisory
            report={report}
            onAction={handleAction}
            portrait={portrait}
            portraitAlt={record === demo ? 'Sample portrait' : 'Portrait used for this analysis'}
            activeAnalysisModuleId={moduleId}
            onActiveAnalysisModuleChange={setModuleId}
          />
        )}
        {step === 'maps' && (
          <DetailedMapsPage
            hideTopAdvisory
            report={report}
            onAction={handleAction}
            portraits={portraits}
            layer={layer}
          />
        )}
        {step === 'routine' && (
          <CarePlanPage
            onAction={handleAction}
            careReportData={careReportData}
            recommendationData={recommendationData}
          />
        )}
        {step === 'pdf' && (
          <PrintReportPage
            report={report}
            portraits={portraits}
            careReportData={careReportData}
            recommendationData={recommendationData}
          />
        )}
      </ReportBoundary>
      {step !== 'pdf' && (
        <footer className="no-print mx-auto max-w-[1440px] px-4 pb-28 text-xs leading-5 text-[#526660] sm:px-6 lg:px-8">
          <p className="border-t border-[#dce5e3] pt-4">
            For skincare information only. Consult a qualified professional for medical concerns.
          </p>
        </footer>
      )}
    </div>
  );
}
