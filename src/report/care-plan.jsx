import CarePlanContent from './care-plan-content';

export default function CarePlanPage({ onAction, careReportData, recommendationData }) {
  return (
    <div className="derma-pro-page stitch-migrated-page flex min-h-dvh flex-col bg-[#f4f8fb] text-[#17233a]">
      <CarePlanContent careReportData={careReportData} recommendationData={recommendationData} />
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#d8e1e5] bg-white/95 px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(15,23,42,0.08)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-2">
          <button
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#cfd9df] bg-white px-3 text-xs font-semibold text-[#25354a] shadow-sm transition hover:border-[#00685f]/50 hover:bg-[#f5faf9] active:scale-[0.99]"
            onClick={event => onAction?.('3. Detailed Analysis & Maps', event)}
            type="button"
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              arrow_back
            </span>
            {'View report'}
          </button>
          <button
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg bg-[#00685f] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#008378] active:scale-[0.99]"
            onClick={event => onAction?.('2. Skin Snapshot & Overview', event)}
            type="button"
          >
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              arrow_back
            </span>
            {'Skin profile'}
          </button>
        </div>
      </div>
    </div>
  );
}
