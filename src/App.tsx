import {
  AlertCircle,
  ArrowDown,
  CheckCircle2,
  Cpu,
  Eraser,
  FileCheck,
  Lock,
  Shield,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  type ChangeEvent,
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ComparisonPanels } from './components/ComparisonPanels';
import { DetectionSummary } from './components/DetectionSummary';
import { HowItWorks } from './components/HowItWorks';
import { PrivacyShield3D } from './components/PrivacyShield3D';
import type { DetectionResult, PiiCategory, RedactionMode } from './types/pii';
import { DEMO_SAMPLE_TEXT, detectPii } from './utils/piiDetector';
import { applyRedaction, buildDownloadFilename } from './utils/redactor';

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB local browser safety cap

const EMPTY_DETECTION: DetectionResult = {
  matches: [],
  counts: {
    EMAIL: 0,
    PHONE: 0,
    IP: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
  },
  totalCount: 0,
};

interface ModeOption {
  id: RedactionMode;
  indexLabel: string;
  title: string;
  subtitle: string;
  description: string;
  example: string;
}

const REDACTION_MODES: ModeOption[] = [
  {
    id: 'full',
    indexLabel: '01',
    title: 'Full mask',
    subtitle: 'Uniform removal',
    description: 'Replace every matched item with a clean marker.',
    example: '[REDACTED]',
  },
  {
    id: 'partial',
    indexLabel: '02',
    title: 'Partial mask',
    subtitle: 'Verification context',
    description: 'Hide sensitive digits while keeping limited context.',
    example: '**** **** **** 6314',
  },
  {
    id: 'pseudonym',
    indexLabel: '03',
    title: 'Consistent pseudonym',
    subtitle: 'Document-scoped labels',
    description: 'Swap repeated values for stable per-document tokens.',
    example: 'EMAIL_01 · PHONE_01',
  },
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function App() {
  const [inputText, setInputText] = useState<string>('');
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [uploadedFileSize, setUploadedFileSize] = useState<number | null>(null);
  const [redactionMode, setRedactionMode] = useState<RedactionMode>('partial');
  const [activeFilter, setActiveFilter] = useState<PiiCategory | 'ALL'>('ALL');
  const [detection, setDetection] = useState<DetectionResult>(EMPTY_DETECTION);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [scanPulseKey, setScanPulseKey] = useState<number>(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  const showBriefStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMessage(null);
      statusTimerRef.current = null;
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
      if (scanTimerRef.current !== null) {
        window.clearTimeout(scanTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }

    if (!inputText) {
      setDetection(EMPTY_DETECTION);
      setIsScanning(false);
      return;
    }

    if (inputText.length > 4000) {
      setIsScanning(true);
      scanTimerRef.current = window.setTimeout(() => {
        const result = detectPii(inputText);
        setDetection(result);
        setIsScanning(false);
        scanTimerRef.current = null;
      }, 40);
    } else {
      const result = detectPii(inputText);
      setDetection(result);
      setIsScanning(false);
    }
  }, [inputText]);

  const redaction = useMemo(() => {
    return applyRedaction(inputText, detection.matches, redactionMode);
  }, [inputText, detection.matches, redactionMode]);

  const handleLoadDemo = () => {
    setErrorMessage(null);
    setActiveFilter('ALL');
    setUploadedFilename(null);
    setUploadedFileSize(null);
    setInputText(DEMO_SAMPLE_TEXT);
    setScanPulseKey((k) => k + 1);
    const previewCount = detectPii(DEMO_SAMPLE_TEXT).totalCount;
    showBriefStatus(
      `Demo sample loaded locally — ${previewCount} PII items detected across 6 categories.`
    );
  };

  const handleClear = () => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
    setInputText('');
    setUploadedFilename(null);
    setUploadedFileSize(null);
    setActiveFilter('ALL');
    setDetection(EMPTY_DETECTION);
    setIsScanning(false);
    setErrorMessage(null);
    setStatusMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    textareaRef.current?.focus();
  };

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    setErrorMessage(null);
    if (e.target.value === '' && uploadedFilename) {
      setUploadedFilename(null);
      setUploadedFileSize(null);
    }
    setInputText(e.target.value);
  };

  const processLocalFile = async (file: File) => {
    setErrorMessage(null);
    setStatusMessage(null);

    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = lowerName.endsWith('.txt') || lowerName.endsWith('.csv');
    if (!hasAllowedExt) {
      setErrorMessage(
        'Unsupported file type. Please choose a plain-text .txt or .csv file.'
      );
      return;
    }

    if (file.size === 0) {
      setErrorMessage('The selected file is empty. Please choose a file containing text.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage(
        'This file exceeds the 5 MB browser safety limit. Please trim the file or paste a smaller excerpt.'
      );
      return;
    }

    setIsScanning(true);
    try {
      const content = await file.text();
      if (content.includes('\u0000')) {
        setIsScanning(false);
        setErrorMessage(
          'Unable to read this file as plain text. Please upload a valid UTF-8 .txt or .csv file.'
        );
        return;
      }

      setActiveFilter('ALL');
      setUploadedFilename(file.name);
      setUploadedFileSize(file.size);
      setInputText(content);
      setScanPulseKey((k) => k + 1);
      const localScan = detectPii(content);
      showBriefStatus(
        `Loaded "${file.name}" locally (${localScan.totalCount} detections found).`
      );
    } catch {
      setIsScanning(false);
      setErrorMessage(
        'Could not read the selected file locally. Please verify permissions and try again.'
      );
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processLocalFile(file);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processLocalFile(file);
    }
  };

  const handleDownload = () => {
    if (!inputText || isScanning) return;
    const filename = buildDownloadFilename(uploadedFilename);
    const mimeType = filename.endsWith('.csv')
      ? 'text/csv;charset=utf-8'
      : 'text/plain;charset=utf-8';

    const blob = new Blob([redaction.sanitizedText], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    showBriefStatus(`Downloaded "${filename}" locally. Only sanitized text was exported.`);
  };

  const hasText = inputText.length > 0;

  return (
    <div
      id="top"
      className="min-h-screen bg-[radial-gradient(ellipse_at_top_right,_rgba(186,230,253,0.45),_transparent_50%),radial-gradient(ellipse_at_top_left,_rgba(219,234,254,0.6),_transparent_55%),linear-gradient(180deg,#EEF4FA_0%,#F6F9FD_100%)] text-slate-900"
    >
      {/* Top Bar: Clean 3-zone contract */}
      <header className="border-b border-white/80 bg-white/65 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
          >
            ClearText
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#workspace"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
            >
              Workspace
            </a>
            <a
              href="#modes"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
            >
              Modes
            </a>
            <a
              href="#how-it-works"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
            >
              How it works
            </a>
            <a
              href="#prompt-log"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
            >
              Prompt log
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="glass-cta-gradient inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Load demo sample</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {/* Frosted Glacial Hero Frame (Nova Glass Aesthetic) */}
        <section
          aria-labelledby="app-title"
          className="hover-lift-block glass-surface relative overflow-hidden rounded-3xl p-6 sm:p-10"
        >
          <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-7 space-y-4">
              <h1
                id="app-title"
                className="font-display text-4xl font-bold tracking-tight sm:text-6xl leading-[1.02] [text-wrap:balance] bg-gradient-to-br from-slate-900 via-slate-700 to-slate-500 bg-clip-text text-transparent"
              >
                CLEAR TEXT
              </h1>
              <p className="text-base font-medium text-slate-700">
                Client-Side PII Detection &amp; Sanitization Engine
              </p>
              <p className="max-w-lg text-sm leading-relaxed text-slate-600">
                Find and remove sensitive personal details from support tickets, work logs, and CSV exports locally in your browser before sharing.
              </p>

              <div className="inline-flex items-center gap-2.5 rounded-xl border border-white/90 bg-white/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 shadow-xs">
                <Lock className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                <span>Your text stays in this browser. It isn’t sent to a server.</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    textareaRef.current?.focus();
                    textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className="glass-cta-gradient inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <span>Start scanning</span>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleLoadDemo}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white/85 px-4 py-2 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                  <span>Load demo sample</span>
                </button>
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col items-center justify-center">
              <PrivacyShield3D scanPulseKey={scanPulseKey} />
            </div>
          </div>
        </section>

        {/* 4-Column Frosted Metric Strip + Quote */}
        <section
          aria-label="Key capabilities"
          className="hover-lift-block glass-surface rounded-2xl p-5"
        >
          <div className="grid grid-cols-2 items-center gap-6 md:grid-cols-5">
            <div className="space-y-1">
              <Shield className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <div className="font-display text-2xl font-bold tabular-nums text-slate-900">
                {hasText ? detection.totalCount : 0}
              </div>
              <div className="text-xs text-slate-500">Active Detections</div>
            </div>

            <div className="space-y-1">
              <Cpu className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <div className="font-display text-2xl font-bold tabular-nums text-slate-900">
                6
              </div>
              <div className="text-xs text-slate-500">PII Categories</div>
            </div>

            <div className="space-y-1">
              <FileCheck className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <div className="font-display text-2xl font-bold tabular-nums text-slate-900">
                3
              </div>
              <div className="text-xs text-slate-500">Redaction Modes</div>
            </div>

            <div className="space-y-1">
              <Lock className="h-4 w-4 text-slate-400" aria-hidden="true" />
              <div className="font-display text-2xl font-bold tabular-nums text-slate-900">
                100%
              </div>
              <div className="text-xs text-slate-500">Local Processing</div>
            </div>

            <blockquote className="col-span-2 border-t border-slate-200/70 pt-3 text-xs leading-relaxed text-slate-600 md:col-span-1 md:border-t-0 md:border-l md:pl-5 md:pt-0">
              “Privacy is not just removing text—it is reviewing what leaves your browser before sharing.”
            </blockquote>
          </div>
        </section>

        {/* Featured Redaction Modes (3-Card Glass Showcase) */}
        <section id="modes" aria-labelledby="modes-heading" className="space-y-3">
          <div className="flex items-baseline justify-between px-1">
            <h2
              id="modes-heading"
              className="font-display text-sm font-semibold uppercase tracking-wider text-slate-600"
            >
              Redaction Modes
            </h2>
            <span className="text-xs text-slate-500">Select how matches are replaced</span>
          </div>

          <fieldset>
            <legend className="sr-only">Choose a redaction mode</legend>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {REDACTION_MODES.map((option) => {
                const isSelected = redactionMode === option.id;
                return (
                  <label
                    key={option.id}
                    className={`hover-lift-block flex cursor-pointer flex-col justify-between rounded-2xl border p-4 transition-all focus-within:ring-2 focus-within:ring-blue-600 focus-within:ring-offset-2 ${
                      isSelected
                        ? 'border-blue-500 bg-white/95 shadow-[0_14px_34px_-10px_rgba(37,99,235,0.22)]'
                        : 'border-white/90 bg-white/70 hover:bg-white/90'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 px-4 py-3 text-white">
                        <div className="flex items-baseline gap-2.5">
                          <span className="font-mono text-xs text-blue-300">
                            {option.indexLabel}
                          </span>
                          <span className="font-display text-base font-semibold">
                            {option.title}
                          </span>
                        </div>
                        <input
                          type="radio"
                          name="redaction-mode"
                          value={option.id}
                          checked={isSelected}
                          onChange={() => setRedactionMode(option.id)}
                          className="h-4 w-4 accent-blue-500"
                        />
                      </div>

                      <div className="mt-3 px-1">
                        <span className="text-xs font-medium text-slate-500">
                          {option.subtitle}
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {option.description}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 border-t border-slate-200/70 pt-2.5 px-1">
                      <span className="text-[11px] font-medium text-slate-500">
                        Preview:{' '}
                      </span>
                      <code className="rounded-md border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 font-mono text-xs text-slate-900">
                        {option.example}
                      </code>
                    </div>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </section>

        {/* Main Workspace */}
        <div id="workspace" className="space-y-6">
          {/* Status & Error Live Regions */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-950 backdrop-blur-sm"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs font-medium text-rose-700 underline hover:text-rose-950 focus-visible:outline-2 focus-visible:outline-rose-600"
              >
                Dismiss
              </button>
            </div>
          )}

          {statusMessage && !errorMessage && (
            <div
              role="status"
              aria-live="polite"
              className="glass-surface flex items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-sm text-slate-900"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
                <span>{statusMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-xs font-medium text-slate-600 underline hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Input & File Upload Block */}
          <section
            aria-labelledby="input-section-heading"
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`hover-lift-block glass-surface rounded-2xl p-5 sm:p-6 transition-colors ${
              isDragging ? 'ring-2 ring-blue-500 bg-blue-50/60' : ''
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
              <div>
                <h2
                  id="input-section-heading"
                  className="font-display text-lg font-semibold tracking-tight text-slate-900"
                >
                  Source text or file
                </h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  {uploadedFilename ? (
                    <>
                      Loaded file:{' '}
                      <span className="font-mono text-xs font-semibold text-slate-900">
                        {uploadedFilename}
                      </span>
                      {uploadedFileSize !== null && (
                        <>
                          {' '}
                          <span aria-hidden="true">·</span>{' '}
                          <span className="font-mono text-xs tabular-nums text-slate-500">
                            {formatFileSize(uploadedFileSize)}
                          </span>
                        </>
                      )}
                    </>
                  ) : (
                    'Paste text below or drop a .txt / .csv file to scan locally.'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.csv,text/plain,text/csv"
                  onChange={handleFileInputChange}
                  className="sr-only"
                  id="file-upload-input"
                  aria-label="Upload a .txt or .csv file"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white/90 px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <Upload className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Upload .txt / .csv</span>
                </button>

                <button
                  type="button"
                  onClick={handleLoadDemo}
                  className="glass-cta-gradient inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Load demo sample</span>
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  disabled={!hasText && !uploadedFilename && !errorMessage}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white/75 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
                >
                  <Eraser className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="source-text-input" className="sr-only">
                Paste text to scan for personal information
              </label>
              <textarea
                ref={textareaRef}
                id="source-text-input"
                rows={6}
                value={inputText}
                onChange={handleTextChange}
                placeholder="Paste a support ticket, work log, résumé snippet, or CSV rows here — or click “Load demo sample” above to test all six detection categories."
                spellCheck={false}
                className="w-full resize-y rounded-xl border border-slate-200/90 bg-white/80 p-3.5 font-mono text-[13px] leading-relaxed text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Supports .txt and .csv files up to 5 MB · Line breaks preserved
                </span>
                <span className="font-mono tabular-nums">
                  {inputText.length.toLocaleString()} characters
                </span>
              </div>
            </div>
          </section>

          {/* Detection Summary */}
          <DetectionSummary
            counts={detection.counts}
            totalCount={detection.totalCount}
            hasText={hasText}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />

          {/* Side-by-Side Comparison & Export */}
          <ComparisonPanels
            originalText={inputText}
            sanitizedText={redaction.sanitizedText}
            redactedMatches={redaction.redactedMatches}
            pseudonyms={redaction.pseudonyms}
            mode={redactionMode}
            activeFilter={activeFilter}
            isScanning={isScanning}
            uploadedFilename={uploadedFilename}
            onLoadDemo={handleLoadDemo}
            onDownload={handleDownload}
          />
        </div>

        {/* Help & Transparency + Prompt Log */}
        <HowItWorks />
      </main>

      <footer className="mt-10 border-t border-white/80 bg-white/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6">
          <span>ClearText · Local browser text sanitization</span>
          <span>No server uploads · No persistent storage · Review before sharing</span>
        </div>
      </footer>
    </div>
  );
}
