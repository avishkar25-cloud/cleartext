import { Check, Copy, Download, FileCheck2, Loader2, ShieldCheck } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import type {
  PiiCategory,
  PseudonymEntry,
  RedactedMatch,
  RedactionMode,
} from '../types/pii';
import { CATEGORY_META } from '../utils/piiDetector';
import { buildDownloadFilename } from '../utils/redactor';

interface ComparisonPanelsProps {
  originalText: string;
  sanitizedText: string;
  redactedMatches: RedactedMatch[];
  pseudonyms: PseudonymEntry[];
  mode: RedactionMode;
  activeFilter: PiiCategory | 'ALL';
  isScanning: boolean;
  uploadedFilename: string | null;
  onLoadDemo: () => void;
  onDownload: () => void;
}

export function ComparisonPanels({
  originalText,
  sanitizedText,
  redactedMatches,
  pseudonyms,
  mode,
  activeFilter,
  isScanning,
  uploadedFilename,
  onLoadDemo,
  onDownload,
}: ComparisonPanelsProps) {
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const hasText = originalText.length > 0;
  const downloadFilename = buildDownloadFilename(uploadedFilename);

  const visibleMatches = useMemo(() => {
    if (activeFilter === 'ALL') return redactedMatches;
    return redactedMatches.filter((m) => m.category === activeFilter);
  }, [redactedMatches, activeFilter]);

  const selectedMatch = useMemo(
    () => redactedMatches.find((m) => m.id === selectedMatchId) ?? null,
    [redactedMatches, selectedMatchId]
  );

  const highlightedNodes = useMemo(() => {
    if (!hasText) return null;
    if (visibleMatches.length === 0) {
      return originalText;
    }

    const parts: Array<{ type: 'text'; value: string; key: string } | { type: 'match'; match: RedactedMatch; key: string }> = [];
    let cursor = 0;

    for (const match of visibleMatches) {
      if (match.start > cursor) {
        parts.push({
          type: 'text',
          value: originalText.slice(cursor, match.start),
          key: `txt-${cursor}-${match.start}`,
        });
      }
      parts.push({
        type: 'match',
        match,
        key: match.id,
      });
      cursor = match.end;
    }

    if (cursor < originalText.length) {
      parts.push({
        type: 'text',
        value: originalText.slice(cursor),
        key: `txt-${cursor}-${originalText.length}`,
      });
    }

    return parts.map((part) => {
      if (part.type === 'text') {
        return <Fragment key={part.key}>{part.value}</Fragment>;
      }

      const { match } = part;
      const meta = CATEGORY_META[match.category];
      const isSelected = selectedMatchId === match.id;

      return (
        <mark
          key={part.key}
          role="button"
          tabIndex={0}
          onClick={() => setSelectedMatchId(isSelected ? null : match.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setSelectedMatchId(isSelected ? null : match.id);
            }
          }}
          title={`${meta.label} (${meta.shortTag}) → Replaced with ${match.replacement}`}
          aria-label={`${meta.label}: ${match.rawText}. Replaced with ${match.replacement}`}
          className={`inline rounded px-1 py-0.5 underline decoration-2 underline-offset-2 cursor-pointer transition-shadow focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${meta.highlightClass} ${
            isSelected ? 'ring-2 ring-blue-600' : ''
          }`}
        >
          <span>{match.rawText}</span>
          <span
            aria-hidden="true"
            className={`ml-1 inline-block rounded px-1 py-0.25 align-baseline font-mono text-[10px] font-semibold leading-tight select-none ${meta.tagClass}`}
          >
            {meta.shortTag}
          </span>
        </mark>
      );
    });
  }, [hasText, originalText, visibleMatches, selectedMatchId]);

  const handleCopy = async () => {
    if (!sanitizedText) return;
    try {
      await navigator.clipboard.writeText(sanitizedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <section aria-labelledby="review-panels-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2
            id="review-panels-heading"
            className="font-display text-lg font-semibold tracking-tight text-slate-900"
          >
            Review &amp; export
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Compare detected items on the left against the sanitized copy on the right before downloading.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            disabled={!hasText || isScanning}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-white/90 bg-white/80 px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-blue-600" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Copy sanitized</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownload}
            disabled={!hasText || isScanning}
            className="glass-cta-gradient inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 py-2 text-sm font-semibold text-white transition-all disabled:cursor-not-allowed disabled:bg-slate-300 disabled:bg-none disabled:text-slate-500 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download {downloadFilename}</span>
          </button>
        </div>
      </div>

      {/* States: Scanning / Empty / No-Detections */}
      {isScanning && (
        <div
          role="status"
          aria-live="polite"
          className="glass-surface flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-900"
        >
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
          <span>Scanning text locally in your browser…</span>
        </div>
      )}

      {!isScanning && hasText && redactedMatches.length === 0 && (
        <div
          role="status"
          aria-live="polite"
          className="glass-surface flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-slate-800"
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-900">No supported PII patterns detected</p>
            <p className="mt-0.5 text-slate-600">
              ClearText found zero matches across email, phone, IP, PAN, Aadhaar, and Luhn-valid credit cards. Still review your text manually for names, addresses, or uncommon formats before sharing.
            </p>
          </div>
        </div>
      )}

      {/* Selected Match Inspector */}
      {selectedMatch && (
        <div
          role="status"
          aria-live="polite"
          className="glass-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs text-slate-700"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${CATEGORY_META[selectedMatch.category].tagClass}`}
            >
              {CATEGORY_META[selectedMatch.category].shortTag}
            </span>
            <span className="font-semibold text-slate-900">
              {CATEGORY_META[selectedMatch.category].label}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Replacement:{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-slate-900 border border-slate-200">
                {selectedMatch.replacement}
              </code>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedMatchId(null)}
            className="text-xs font-medium text-slate-600 underline hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Side-by-Side Comparison Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Original Highlighted Panel */}
        <div className="hover-lift-block glass-surface flex flex-col rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/70 bg-white/50 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                Original text
              </span>
              <span className="text-xs text-slate-500">
                · Highlighted detections
              </span>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {hasText ? `${visibleMatches.length} shown` : 'Empty'}
            </span>
          </div>

          <div className="min-h-[260px] max-h-[460px] flex-1 overflow-auto p-4">
            {!hasText ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                <p className="text-sm font-semibold text-slate-800">
                  No text loaded yet
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Paste text above, upload a .txt or .csv file, or load the fictional demo sample to inspect detections.
                </p>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="glass-cta-gradient mt-4 min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  Load demo sample
                </button>
              </div>
            ) : (
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-slate-800">
                {highlightedNodes}
              </pre>
            )}
          </div>
        </div>

        {/* Sanitized Output Panel */}
        <div className="hover-lift-block glass-surface flex flex-col rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/70 bg-white/50 px-4 py-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-900">
                Sanitized output
              </span>
              <span className="text-xs text-slate-500">
                · Safe export preview
              </span>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {hasText ? `${sanitizedText.length.toLocaleString()} chars` : 'Empty'}
            </span>
          </div>

          <div className="min-h-[260px] max-h-[460px] flex-1 overflow-auto bg-slate-50/40 p-4">
            {!hasText ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Sanitized output will appear here
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Line breaks and unmatched text remain intact. Only the sanitized copy is exported when you download.
                </p>
              </div>
            ) : (
              <pre className="whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-slate-900">
                {sanitizedText}
              </pre>
            )}
          </div>
        </div>
      </div>

      {/* In-Memory Pseudonym Table */}
      {mode === 'pseudonym' && pseudonyms.length > 0 && (
        <div className="glass-surface rounded-2xl p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/70 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Active in-memory pseudonym mappings
            </h3>
            <span className="text-xs text-slate-500">
              Held in RAM only · Cleared automatically when you clear or replace the document
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {pseudonyms.map((entry) => {
              const meta = CATEGORY_META[entry.category];
              return (
                <div
                  key={entry.placeholder}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/90 bg-white/75 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold shrink-0 ${meta.tagClass}`}
                    >
                      {meta.shortTag}
                    </span>
                    <code className="font-mono font-semibold text-slate-900 truncate">
                      {entry.placeholder}
                    </code>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-slate-500 font-mono tabular-nums">
                    <span title="Masked verification hint">{entry.maskedPreview}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.occurrences}×</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
