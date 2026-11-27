export type PiiCategory =
  | 'EMAIL'
  | 'PHONE'
  | 'IP'
  | 'PAN'
  | 'AADHAAR'
  | 'CREDIT_CARD';

export type RedactionMode = 'full' | 'partial' | 'pseudonym';

export interface PiiMatch {
  id: string;
  category: PiiCategory;
  rawText: string;
  start: number;
  end: number;
}

export interface RedactedMatch extends PiiMatch {
  replacement: string;
}

export interface PseudonymEntry {
  category: PiiCategory;
  placeholder: string;
  occurrences: number;
  maskedPreview: string;
}

export interface DetectionResult {
  matches: PiiMatch[];
  counts: Record<PiiCategory, number>;
  totalCount: number;
}

export interface RedactionResult {
  sanitizedText: string;
  redactedMatches: RedactedMatch[];
  pseudonyms: PseudonymEntry[];
}

export interface CategoryMeta {
  id: PiiCategory;
  label: string;
  shortTag: string;
  description: string;
  highlightClass: string;
  tagClass: string;
  borderClass: string;
}
