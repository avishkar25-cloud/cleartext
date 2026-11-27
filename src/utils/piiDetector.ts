import type {
  CategoryMeta,
  DetectionResult,
  PiiCategory,
  PiiMatch,
} from '../types/pii';

export const CATEGORY_ORDER: PiiCategory[] = [
  'EMAIL',
  'PHONE',
  'IP',
  'PAN',
  'AADHAAR',
  'CREDIT_CARD',
];

export const CATEGORY_META: Record<PiiCategory, CategoryMeta> = {
  EMAIL: {
    id: 'EMAIL',
    label: 'Email addresses',
    shortTag: 'EMAIL',
    description: 'Standard local@domain email addresses',
    highlightClass: 'bg-sky-100/90 text-slate-900 decoration-sky-500',
    tagClass: 'bg-sky-600 text-white',
    borderClass: 'border-sky-200',
  },
  PHONE: {
    id: 'PHONE',
    label: 'Phone numbers',
    shortTag: 'PHONE',
    description: 'International, US, and Indian telephone numbers',
    highlightClass: 'bg-cyan-100/85 text-slate-900 decoration-cyan-600',
    tagClass: 'bg-cyan-700 text-white',
    borderClass: 'border-cyan-200',
  },
  IP: {
    id: 'IP',
    label: 'IP addresses',
    shortTag: 'IP',
    description: 'Valid IPv4 and IPv6 network addresses',
    highlightClass: 'bg-indigo-100/85 text-slate-900 decoration-indigo-500',
    tagClass: 'bg-indigo-600 text-white',
    borderClass: 'border-indigo-200',
  },
  PAN: {
    id: 'PAN',
    label: 'Indian PAN',
    shortTag: 'PAN',
    description: '10-character Permanent Account Number (AAAAA9999A)',
    highlightClass: 'bg-blue-100/90 text-slate-900 decoration-blue-600',
    tagClass: 'bg-blue-700 text-white',
    borderClass: 'border-blue-200',
  },
  AADHAAR: {
    id: 'AADHAAR',
    label: 'Indian Aadhaar',
    shortTag: 'AADHAAR',
    description: '12-digit UIDAI format starting with 2–9',
    highlightClass: 'bg-slate-200/90 text-slate-900 decoration-slate-600',
    tagClass: 'bg-slate-700 text-white',
    borderClass: 'border-slate-300',
  },
  CREDIT_CARD: {
    id: 'CREDIT_CARD',
    label: 'Credit cards',
    shortTag: 'CARD',
    description: '13–19 digit card numbers passing Luhn checksum',
    highlightClass: 'bg-violet-100/85 text-slate-900 decoration-violet-500',
    tagClass: 'bg-violet-600 text-white',
    borderClass: 'border-violet-200',
  },
};

const CATEGORY_PRIORITY: Record<PiiCategory, number> = {
  EMAIL: 6,
  CREDIT_CARD: 5,
  AADHAAR: 4,
  PAN: 3,
  IP: 2,
  PHONE: 1,
};

export const DEMO_SAMPLE_TEXT = `Support Escalation #ESC-2026-4091
Submitted by: Priya Nair (Fictional Demo Contact)
Contact Email: priya.nair@northstar-demo.example
Secondary Email: billing-audit@northstar-demo.example
Follow-up Email: priya.nair@northstar-demo.example

Customer Phone (India): +91 98201 45678
Callback Number: +91 98201 45678
US Helpdesk Line: (415) 555-0192

Session Origin IP: 192.168.14.88
Gateway IPv4: 203.0.113.42

KYC Verification Records (Fictional):
Indian PAN: ABCPK4829M
Aadhaar Reference: 4829 7310 5924

Payment Check:
Test Card (passes Luhn): 4532 7509 1824 6314
Batch Reference ID (fails Luhn, not a card): 8910-4421-9032-7713

Notes:
Customer requested an account export after billing review.
Please sanitize before forwarding outside the internal support queue.`;

/**
 * Validates a numeric string using the Luhn mod-10 checksum.
 * Ignores spaces and hyphens before checking.
 */
export function passesLuhnCheck(rawValue: string): boolean {
  const digitsOnly = rawValue.replace(/[\s-]/g, '');
  if (!/^\d{13,19}$/.test(digitsOnly)) {
    return false;
  }
  // Reject trivial all-identical sequences such as 0000000000000000
  if (/^(\d)\1+$/.test(digitsOnly)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digitsOnly.length - 1; i >= 0; i -= 1) {
    let digit = digitsOnly.charCodeAt(i) - 48;
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

function isBoundaryCharBefore(text: string, index: number): boolean {
  if (index <= 0) return true;
  const ch = text[index - 1];
  return !/[A-Za-z0-9]/.test(ch);
}

function hasNumericContinuationBefore(text: string, index: number): boolean {
  if (index <= 0) return false;
  const prev = text[index - 1];
  if (/\d/.test(prev)) return true;
  if ((prev === '-' || prev === '.') && index >= 2 && /\d/.test(text[index - 2])) {
    return true;
  }
  return false;
}

function hasNumericContinuationAfter(text: string, endIndex: number): boolean {
  if (endIndex >= text.length) return false;
  const next = text[endIndex];
  if (/\d/.test(next)) return true;
  if (
    (next === '-' || next === '.' || next === ' ') &&
    endIndex + 1 < text.length &&
    /\d/.test(text[endIndex + 1])
  ) {
    // Allow trailing space + digit ONLY if the next token isn't part of a grouped number?
    // For safety on Aadhaar/Phone/Card boundaries, treat space+digit or hyphen+digit as continuation
    // when checking strictly against partial slices of larger grouped numbers.
    return next === '-' || next === '.';
  }
  return false;
}

function collectEmailMatches(text: string, out: PiiMatch[]): void {
  const regex =
    /(?<![\w.%+-])[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,15}(?![A-Za-z0-9_-])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    out.push({
      id: '',
      category: 'EMAIL',
      rawText: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
}

function collectCreditCardMatches(text: string, out: PiiMatch[]): void {
  const regex =
    /(?<![\dA-Za-z.+(-])(?:\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}|\d{4}[ -]?\d{6}[ -]?\d{5}|\d{13,19})(?![\dA-Za-z-])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;
    if (hasNumericContinuationBefore(text, start)) continue;
    if (end < text.length && text[end] === '.' && /\d/.test(text[end + 1] ?? '')) {
      continue;
    }
    if (passesLuhnCheck(raw)) {
      out.push({
        id: '',
        category: 'CREDIT_CARD',
        rawText: raw,
        start,
        end,
      });
    }
  }
}

function collectAadhaarMatches(text: string, out: PiiMatch[]): void {
  const regex =
    /(?<![\dA-Za-z.+(-])[2-9]\d{3}(?:[ -]?\d{4}){2}(?![\dA-Za-z-])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;
    if (hasNumericContinuationBefore(text, start)) continue;
    if (hasNumericContinuationAfter(text, end)) continue;
    // Prevent matching the first 12 digits of a space-separated 16-digit sequence
    if (
      end + 1 < text.length &&
      text[end] === ' ' &&
      /\d{2,}/.test(text.slice(end + 1, end + 5))
    ) {
      continue;
    }
    if (
      start >= 2 &&
      text[start - 1] === ' ' &&
      /\d/.test(text[start - 2])
    ) {
      continue;
    }

    out.push({
      id: '',
      category: 'AADHAAR',
      rawText: raw,
      start,
      end,
    });
  }
}

function collectPanMatches(text: string, out: PiiMatch[]): void {
  const regex = /(?<![A-Za-z0-9])[A-Z]{5}\d{4}[A-Z](?![A-Za-z0-9])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    out.push({
      id: '',
      category: 'PAN',
      rawText: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }
}

function collectIpMatches(text: string, out: PiiMatch[]): void {
  // IPv4 with valid 0-255 octets
  const ipv4Regex =
    /(?<![\dA-Za-z.])(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?![\dA-Za-z])(?!\.\d)/g;
  let match: RegExpExecArray | null;
  while ((match = ipv4Regex.exec(text)) !== null) {
    out.push({
      id: '',
      category: 'IP',
      rawText: match[0],
      start: match.index,
      end: match.index + match[0].length,
    });
  }

  // IPv6 (full 8-group or compressed :: notation; avoids timestamps like 12:30:45)
  const ipv6Regex =
    /(?<![A-Fa-f0-9:])(?:(?:[A-Fa-f0-9]{1,4}:){7}[A-Fa-f0-9]{1,4}|(?:[A-Fa-f0-9]{1,4}:){1,7}:|(?:[A-Fa-f0-9]{1,4}:){1,6}:[A-Fa-f0-9]{1,4}|(?:[A-Fa-f0-9]{1,4}:){1,5}(?::[A-Fa-f0-9]{1,4}){1,2}|(?:[A-Fa-f0-9]{1,4}:){1,4}(?::[A-Fa-f0-9]{1,4}){1,3}|(?:[A-Fa-f0-9]{1,4}:){1,3}(?::[A-Fa-f0-9]{1,4}){1,4}|(?:[A-Fa-f0-9]{1,4}:){1,2}(?::[A-Fa-f0-9]{1,4}){1,5}|[A-Fa-f0-9]{1,4}:(?::[A-Fa-f0-9]{1,4}){1,6}|:(?::[A-Fa-f0-9]{1,4}){1,7}|::)(?![A-Fa-f0-9:])/g;
  while ((match = ipv6Regex.exec(text)) !== null) {
    const raw = match[0];
    if (raw === '::') continue;
    const colonCount = (raw.match(/:/g) ?? []).length;
    if (colonCount >= 3 || raw.includes('::')) {
      out.push({
        id: '',
        category: 'IP',
        rawText: raw,
        start: match.index,
        end: match.index + raw.length,
      });
    }
  }
}

function collectPhoneMatches(text: string, out: PiiMatch[]): void {
  const regex =
    /(?<![\dA-Za-z.+])(?:\+\d{1,3}[ -]?(?:\(\d{1,4}\)[ -]?|\d{1,5}[ -]?){1,4}\d{2,5}|\(\d{3}\)[ -]?\d{3}[ -]?\d{4}|(?:\d{3}[ -]\d{3}[ -]\d{4})|(?:[6-9]\d{4}[ -]\d{5})|(?:[6-9]\d{9}))(?![\dA-Za-z-])/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const start = match.index;
    const end = start + raw.length;
    const digits = raw.replace(/\D/g, '');

    if (digits.length < 10 || digits.length > 15) continue;
    if (!isBoundaryCharBefore(text, start) && text[start] !== '+') continue;
    if (hasNumericContinuationBefore(text, start)) continue;
    if (hasNumericContinuationAfter(text, end)) continue;
    // Prevent matching inside space-separated 16-digit sequences
    if (
      end + 1 < text.length &&
      text[end] === ' ' &&
      /\d{2,}/.test(text.slice(end + 1, end + 6))
    ) {
      continue;
    }
    if (
      start >= 2 &&
      text[start - 1] === ' ' &&
      /\d/.test(text[start - 2])
    ) {
      continue;
    }

    out.push({
      id: '',
      category: 'PHONE',
      rawText: raw,
      start,
      end,
    });
  }
}

/**
 * Detects PII across the six supported categories, resolves overlapping spans
 * deterministically, and returns matches ordered by document position.
 */
export function detectPii(text: string): DetectionResult {
  const counts: Record<PiiCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    IP: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
  };

  if (!text) {
    return { matches: [], counts, totalCount: 0 };
  }

  const candidates: PiiMatch[] = [];
  collectEmailMatches(text, candidates);
  collectCreditCardMatches(text, candidates);
  collectAadhaarMatches(text, candidates);
  collectPanMatches(text, candidates);
  collectIpMatches(text, candidates);
  collectPhoneMatches(text, candidates);

  // Sort by earliest start, then longest span, then highest category specificity
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return CATEGORY_PRIORITY[b.category] - CATEGORY_PRIORITY[a.category];
  });

  const resolved: PiiMatch[] = [];
  let lastEnd = -1;

  for (const candidate of candidates) {
    if (candidate.start >= lastEnd) {
      const id = `match-${resolved.length}-${candidate.start}-${candidate.end}`;
      resolved.push({ ...candidate, id });
      counts[candidate.category] += 1;
      lastEnd = candidate.end;
    }
  }

  return {
    matches: resolved,
    counts,
    totalCount: resolved.length,
  };
}
