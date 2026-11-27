import type {
  PiiCategory,
  PiiMatch,
  PseudonymEntry,
  RedactedMatch,
  RedactionMode,
  RedactionResult,
} from '../types/pii';

const PSEUDONYM_PREFIX: Record<PiiCategory, string> = {
  EMAIL: 'EMAIL',
  PHONE: 'PHONE',
  IP: 'IP',
  PAN: 'PAN',
  AADHAAR: 'AADHAAR',
  CREDIT_CARD: 'CARD',
};

function normalizeForPseudonym(category: PiiCategory, rawValue: string): string {
  switch (category) {
    case 'EMAIL':
      return rawValue.trim().toLowerCase();
    case 'PAN':
      return rawValue.trim().toUpperCase();
    case 'CREDIT_CARD':
    case 'AADHAAR':
    case 'PHONE':
      return rawValue.replace(/\D/g, '');
    case 'IP':
      return rawValue.trim().toLowerCase();
  }
}

export function partialMaskValue(category: PiiCategory, rawValue: string): string {
  switch (category) {
    case 'EMAIL': {
      const atIdx = rawValue.indexOf('@');
      if (atIdx <= 0) return '[REDACTED]';
      const local = rawValue.slice(0, atIdx);
      const domain = rawValue.slice(atIdx + 1);
      const maskedLocal =
        local.length <= 1 ? '*' : `${local[0]}${'*'.repeat(Math.min(3, local.length - 1))}`;
      const dotIdx = domain.lastIndexOf('.');
      if (dotIdx > 1) {
        const domainRoot = domain.slice(0, dotIdx);
        const tld = domain.slice(dotIdx);
        const maskedDomain = `${domainRoot[0]}${'*'.repeat(Math.min(3, domainRoot.length - 1))}${tld}`;
        return `${maskedLocal}@${maskedDomain}`;
      }
      return `${maskedLocal}@${domain}`;
    }

    case 'PHONE': {
      // Mask all digits except the last 4, preserving non-digit separators
      const digitIndices: number[] = [];
      for (let i = 0; i < rawValue.length; i += 1) {
        if (/\d/.test(rawValue[i])) {
          digitIndices.push(i);
        }
      }
      const keepCount = Math.min(4, Math.max(0, digitIndices.length - 4));
      const cutoff = digitIndices.length - keepCount;
      const chars = rawValue.split('');
      for (let idx = 0; idx < cutoff; idx += 1) {
        chars[digitIndices[idx]] = '*';
      }
      return chars.join('');
    }

    case 'IP': {
      if (rawValue.includes('.')) {
        const parts = rawValue.split('.');
        if (parts.length === 4) {
          return `${parts[0]}.***.***.***`;
        }
      }
      if (rawValue.includes(':')) {
        const firstColon = rawValue.indexOf(':');
        const prefix = firstColon > 0 ? rawValue.slice(0, firstColon) : '****';
        return `${prefix}:****:****:****`;
      }
      return '***.***.***.***';
    }

    case 'PAN': {
      if (rawValue.length !== 10) return '******';
      return `******${rawValue.slice(6)}`;
    }

    case 'AADHAAR': {
      // Show only the last 4 digits, mask preceding 8 digits while keeping separator style
      let seenDigits = 0;
      return rawValue
        .split('')
        .map((ch) => {
          if (/\d/.test(ch)) {
            seenDigits += 1;
            return seenDigits <= 8 ? '*' : ch;
          }
          return ch;
        })
        .join('');
    }

    case 'CREDIT_CARD': {
      // Never reveal more than the last 4 digits
      const totalDigits = rawValue.replace(/\D/g, '').length;
      let seenDigits = 0;
      const keepFrom = Math.max(0, totalDigits - 4);
      return rawValue
        .split('')
        .map((ch) => {
          if (/\d/.test(ch)) {
            seenDigits += 1;
            return seenDigits <= keepFrom ? '*' : ch;
          }
          return ch;
        })
        .join('');
    }
  }
}

/**
 * Generates sanitized text and per-match replacements for the selected mode.
 * Pseudonym mappings are built fresh in memory per call so nothing persists
 * across documents or after clearing.
 */
export function applyRedaction(
  text: string,
  matches: PiiMatch[],
  mode: RedactionMode
): RedactionResult {
  if (!text || matches.length === 0) {
    return {
      sanitizedText: text,
      redactedMatches: [],
      pseudonyms: [],
    };
  }

  const categoryMaps: Record<PiiCategory, Map<string, string>> = {
    EMAIL: new Map(),
    PHONE: new Map(),
    IP: new Map(),
    PAN: new Map(),
    AADHAAR: new Map(),
    CREDIT_CARD: new Map(),
  };

  const pseudonymStats = new Map<string, PseudonymEntry>();
  const redactedMatches: RedactedMatch[] = [];
  const chunks: string[] = [];
  let cursor = 0;

  for (const match of matches) {
    if (match.start > cursor) {
      chunks.push(text.slice(cursor, match.start));
    }

    let replacement = '[REDACTED]';

    if (mode === 'full') {
      replacement = '[REDACTED]';
    } else if (mode === 'partial') {
      replacement = partialMaskValue(match.category, match.rawText);
    } else {
      const catMap = categoryMaps[match.category];
      const normKey = normalizeForPseudonym(match.category, match.rawText);
      let placeholder = catMap.get(normKey);
      if (!placeholder) {
        const nextIndex = catMap.size + 1;
        const padded = String(nextIndex).padStart(2, '0');
        placeholder = `${PSEUDONYM_PREFIX[match.category]}_${padded}`;
        catMap.set(normKey, placeholder);
      }

      const existingStat = pseudonymStats.get(placeholder);
      if (existingStat) {
        existingStat.occurrences += 1;
      } else {
        pseudonymStats.set(placeholder, {
          category: match.category,
          placeholder,
          occurrences: 1,
          maskedPreview: partialMaskValue(match.category, match.rawText),
        });
      }

      replacement = placeholder;
    }

    chunks.push(replacement);
    redactedMatches.push({
      ...match,
      replacement,
    });
    cursor = match.end;
  }

  if (cursor < text.length) {
    chunks.push(text.slice(cursor));
  }

  return {
    sanitizedText: chunks.join(''),
    redactedMatches,
    pseudonyms: Array.from(pseudonymStats.values()),
  };
}

export function buildDownloadFilename(originalFilename: string | null): string {
  if (!originalFilename) {
    return 'sanitized.txt';
  }
  const trimmed = originalFilename.trim();
  const dotIndex = trimmed.lastIndexOf('.');
  if (dotIndex <= 0) {
    return `${trimmed}_sanitized.txt`;
  }
  const base = trimmed.slice(0, dotIndex);
  const ext = trimmed.slice(dotIndex).toLowerCase();
  const safeExt = ext === '.csv' ? '.csv' : '.txt';
  return `${base}_sanitized${safeExt}`;
}
