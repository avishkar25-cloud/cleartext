# ClearText — Prompt Log

This document records the core product requirements, privacy boundaries, detection rules, and interface decisions implemented in ClearText.

## 1. Product Purpose & Privacy Boundary

- Build **ClearText**, a browser-based PII detection and redaction tool that helps people safely sanitize support tickets, résumés, work logs, research notes, and CSV exports before sharing.
- Keep all processing 100% local in the browser: file reading, pattern scanning, redaction, pseudonym mapping, and sanitized file export execute strictly in client memory.
- Never transmit user text or file contents to a backend, external API, or analytics service, and never store user content or pseudonym tables in `localStorage`, `sessionStorage`, `IndexedDB`, or cookies.
- Display the explicit privacy statement on the main screen: **“Your text stays in this browser. It isn’t sent to a server.”**

## 2. Core User Flow

1. Paste text directly or upload a `.txt` / `.csv` file (with drag-and-drop support and safe error handling that never echoes sensitive content).
2. Scan text locally and display category counts and total detections.
3. Choose a redaction mode with inline preview examples.
4. Review the highlighted original text side by side with the sanitized output (stacked on mobile).
5. Export only the sanitized text locally (`sanitized.txt` for pasted text, or `<basename>_sanitized.txt` / `.csv` for uploaded files).
6. Support one-click **Load demo sample** (fictional text covering all 6 categories, Luhn-passing card, Luhn-failing numeric ID, and repeated values) and **Clear** (wipes input, detections, filename, and in-memory pseudonym mappings).

## 3. Detection & Luhn Validation

- Detect, classify, and count:
  - Email addresses (`EMAIL`)
  - Phone numbers (`PHONE`)
  - IP addresses (`IP`, valid IPv4 octets and IPv6)
  - Indian PAN numbers (`PAN`, `AAAAA9999A`)
  - Indian Aadhaar numbers (`AADHAAR`, 12 digits starting with `2–9`)
  - Credit card numbers (`CARD`, 13–19 digits ignoring spaces/hyphens, validated with the Luhn mod-10 checksum)
- Enforce strict boundaries and deterministic overlap resolution so exact match positions are highlighted and unmatched text and line breaks are preserved verbatim.
- Explain clearly that Luhn validation checks number structure only and does not prove an account exists, is active, or can be used.

## 4. Redaction Modes

1. **Full mask:** Replace every match with `[REDACTED]`.
2. **Partial mask:** Retain limited verification context (such as only the last 4 digits of a credit card or Aadhaar) without ever revealing a full value.
3. **Consistent pseudonymization:** Replace distinct values with category-scoped placeholders (`EMAIL_01`, `PHONE_01`, etc.) consistently within the active document, keeping mappings in RAM only and clearing them on clear/replace.

## 5. Accessibility, Craft & Transparency

- Pair category colors with explicit text tags so state is never communicated by color alone.
- Support keyboard navigation, visible focus states, reduced-motion preferences, and mobile responsiveness.
- Include a lightweight 3D shield-over-document canvas visual (`PrivacyShield3D`) and a restrained pointer-hover lift on major blocks that automatically disables on touchscreens and when reduced motion is preferred.
- Provide a transparent **How ClearText works** guide detailing supported formats, Luhn scope, and pattern-matching limitations.
