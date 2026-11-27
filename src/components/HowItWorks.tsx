import { ChevronDown, ChevronUp, FileText, Info, Layers, Lock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';

const PROMPT_LOG_ENTRIES = [
  {
    step: '01. Privacy-First Architecture',
    summary:
      'Build ClearText as a 100% client-only application. All file reading, scanning, redaction, pseudonymization, and file download generation execute strictly in browser memory with zero backend endpoints, external APIs, analytics, or persistent storage.',
  },
  {
    step: '02. Six-Category Detection & Luhn Validation',
    summary:
      'Detect Email addresses, Phone numbers, IPv4/IPv6 addresses, Indian PAN numbers, Indian Aadhaar numbers, and Credit card numbers (13–19 digits passing the mod-10 Luhn checksum after ignoring spaces and hyphens). Enforce strict boundaries and deterministic overlap resolution while preserving unmatched text and line breaks exactly.',
  },
  {
    step: '03. Three Redaction Modes',
    summary:
      'Support Full mask ([REDACTED]), Partial mask (retaining limited verification context such as last 4 card/Aadhaar digits without exposing full values), and Consistent pseudonymization (category-scoped placeholders like EMAIL_01 and PHONE_01 mapped consistently within the active document and cleared on reset).',
  },
  {
    step: '04. Glacial Glass Aesthetic & Crystalline 3D Prism',
    summary:
      'Style the interface with luminous frosted-glass panels over an icy periwinkle-mist canvas, paired with a 3D translucent crystal privacy prism, a 4-column metric strip, featured redaction mode cards, side-by-side inspection panels, and transparent documentation.',
  },
];

export function HowItWorks() {
  const [showPromptLog, setShowPromptLog] = useState(false);
  const [showVisualRef, setShowVisualRef] = useState(false);

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="space-y-6 pt-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2
            id="how-it-works-heading"
            className="font-display text-xl font-semibold tracking-tight text-slate-900"
          >
            How ClearText works &amp; detection limits
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            ClearText uses local pattern matching and structural checksums in your browser. Understanding what it checks—and what it can miss—helps you share safely.
          </p>
        </div>
        <span className="font-mono text-xs uppercase tracking-wider text-slate-500">
          Local Engine · 6 Categories
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <article className="hover-lift-block glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <FileText className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold">What ClearText detects</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed">
            <li>
              <strong className="font-medium text-slate-900">Email addresses:</strong>{' '}
              Standard <code className="font-mono text-xs">name@domain.tld</code> formats.
            </li>
            <li>
              <strong className="font-medium text-slate-900">Phone numbers:</strong>{' '}
              International (<code className="font-mono text-xs">+91</code>, <code className="font-mono text-xs">+1</code>), parenthesized, hyphenated, and 10-digit mobile numbers.
            </li>
            <li>
              <strong className="font-medium text-slate-900">IP addresses:</strong>{' '}
              Valid IPv4 octets (0–255) and standard or compressed IPv6 addresses.
            </li>
            <li>
              <strong className="font-medium text-slate-900">Indian PAN &amp; Aadhaar:</strong>{' '}
              10-character PAN (<code className="font-mono text-xs">AAAAA9999A</code>) and 12-digit Aadhaar starting with 2–9.
            </li>
            <li>
              <strong className="font-medium text-slate-900">Credit cards:</strong>{' '}
              13–19 digit sequences (ignoring spaces/hyphens) that pass the Luhn checksum.
            </li>
          </ul>
        </article>

        <article className="hover-lift-block glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Lock className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold">How each redaction mode behaves</h3>
          </div>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-600 leading-relaxed">
            <li>
              <strong className="font-medium text-slate-900">Full mask:</strong>{' '}
              Replaces every match with <code className="font-mono text-xs">[REDACTED]</code> for maximum removal.
            </li>
            <li>
              <strong className="font-medium text-slate-900">Partial mask:</strong>{' '}
              Obscures sensitive characters while retaining minimal verification context (such as the last 4 digits of a card or Aadhaar, or the first character of an email). Never exposes a complete value.
            </li>
            <li>
              <strong className="font-medium text-slate-900">Consistent pseudonymization:</strong>{' '}
              Assigns category-specific placeholders like <code className="font-mono text-xs">EMAIL_01</code> and <code className="font-mono text-xs">PHONE_01</code>. Repeated occurrences of the same value in your document get the same label. Mappings live in memory only and reset whenever you clear or replace the text.
            </li>
          </ul>
        </article>

        <article className="hover-lift-block glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Info className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold">What Luhn validation establishes</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            When ClearText checks a card-like number, it strips spaces and hyphens and runs the <strong className="font-medium text-slate-900">Luhn mod-10 checksum</strong>. This filters out unrelated numeric strings such as order numbers or batch IDs that happen to be 16 digits long.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            <strong className="font-medium text-slate-900">Important limit:</strong> Passing Luhn checks the number’s structural math only—it does not verify that an account exists, is active, belongs to a real issuer, or can be charged.
          </p>
        </article>

        <article className="hover-lift-block glass-surface rounded-2xl p-5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <ShieldAlert className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold">Local privacy &amp; review guidance</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            All file reading, scanning, masking, and download generation occur inside your browser tab. ClearText does not upload your text, send analytics, or save user content or pseudonym tables to <code className="font-mono text-xs">localStorage</code> or cookies.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            <strong className="font-medium text-slate-900">Review before sharing:</strong> Pattern matching can miss unusual formatting, context-dependent details (such as people’s names, street addresses, or passwords), or occasionally flag ambiguous numeric sequences. Always inspect the sanitized output before exporting.
          </p>
        </article>
      </div>

      {/* Design Reference Attachment */}
      <div className="glass-surface rounded-2xl">
        <button
          type="button"
          onClick={() => setShowVisualRef((prev) => !prev)}
          aria-expanded={showVisualRef}
          aria-controls="visual-ref-content"
          className="flex min-h-[48px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-2xl"
        >
          <div className="flex items-center gap-2.5">
            <Layers className="h-4 w-4 text-blue-600 shrink-0" aria-hidden="true" />
            <div>
              <span className="text-sm font-semibold text-slate-900">
                Design reference &amp; style study
              </span>
              <span className="ml-2 text-xs text-slate-500">
                Frosted glassmorphism layout inspiration
              </span>
            </div>
          </div>
          {showVisualRef ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {showVisualRef && (
          <div id="visual-ref-content" className="border-t border-slate-200/70 px-5 py-4">
            <div className="max-w-sm overflow-hidden rounded-xl border border-white/90 bg-white/70 p-2">
              <img
                src="/assets/aistudio/image_4d17cfed.png"
                alt="Glacial glassmorphism visual design reference"
                referrerPolicy="no-referrer"
                className="w-full rounded-lg object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {/* Prompt Log */}
      <div id="prompt-log" className="glass-surface rounded-2xl">
        <button
          type="button"
          onClick={() => setShowPromptLog((prev) => !prev)}
          aria-expanded={showPromptLog}
          aria-controls="prompt-log-content"
          className="flex min-h-[48px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-2xl"
        >
          <div>
            <span className="text-sm font-semibold text-slate-900">
              Prompt log &amp; build specification
            </span>
            <span className="ml-2 text-xs text-slate-500">
              Key requirements guiding ClearText (also documented in prompt-log.md)
            </span>
          </div>
          {showPromptLog ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {showPromptLog && (
          <div
            id="prompt-log-content"
            className="border-t border-slate-200/70 px-5 py-4 space-y-3"
          >
            {PROMPT_LOG_ENTRIES.map((entry) => (
              <div key={entry.step} className="text-sm">
                <p className="font-semibold text-slate-900">{entry.step}</p>
                <p className="mt-0.5 text-slate-600 leading-relaxed">
                  {entry.summary}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
