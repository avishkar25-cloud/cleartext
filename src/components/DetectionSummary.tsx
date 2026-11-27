import type { PiiCategory } from '../types/pii';
import { CATEGORY_META, CATEGORY_ORDER } from '../utils/piiDetector';

interface DetectionSummaryProps {
  counts: Record<PiiCategory, number>;
  totalCount: number;
  hasText: boolean;
  activeFilter: PiiCategory | 'ALL';
  onFilterChange: (category: PiiCategory | 'ALL') => void;
}

export function DetectionSummary({
  counts,
  totalCount,
  hasText,
  activeFilter,
  onFilterChange,
}: DetectionSummaryProps) {
  return (
    <section
      aria-labelledby="detection-summary-heading"
      className="hover-lift-block glass-surface rounded-2xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-200/70 pb-4">
        <div>
          <h2
            id="detection-summary-heading"
            className="font-display text-lg font-semibold tracking-tight text-slate-900"
          >
            Detection summary
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Select a category to focus highlights in the original text.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="block text-xs font-medium text-slate-500">
              Total matches
            </span>
            <span className="font-mono text-2xl font-semibold tabular-nums text-blue-600">
              {hasText ? totalCount : 0}
            </span>
          </div>
          {activeFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => onFilterChange('ALL')}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              Show all
            </button>
          )}
        </div>
      </div>

      <div
        className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6"
        role="group"
        aria-label="Filter detected categories"
      >
        {CATEGORY_ORDER.map((cat) => {
          const meta = CATEGORY_META[cat];
          const count = hasText ? counts[cat] : 0;
          const isActive = activeFilter === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => onFilterChange(isActive ? 'ALL' : cat)}
              aria-pressed={isActive}
              className={`group flex min-h-[44px] flex-col justify-between rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                isActive
                  ? 'border-blue-500 bg-blue-50/85'
                  : 'border-white/90 bg-white/65 hover:border-blue-200 hover:bg-white/90'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-block rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-tight ${meta.tagClass}`}
                >
                  {meta.shortTag}
                </span>
                <span className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                  {count}
                </span>
              </div>
              <span className="mt-2.5 block truncate text-xs font-medium text-slate-700">
                {meta.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
