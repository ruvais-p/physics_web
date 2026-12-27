export function sanitizeWebUrl(value: unknown, allowRelative = true): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001f\u007f]/.test(trimmed)) return null;

  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.includes('\\')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Validates an optional URL field; returns null for empty input and an error string for unsafe/invalid URLs. */
export function parseOptionalWebUrl(
  value: unknown,
  fieldLabel = 'URL',
  allowRelative = true
): { url: string | null; error?: string } {
  if (value === null || value === undefined) {
    return { url: null };
  }
  if (typeof value !== 'string') {
    return { url: null, error: `${fieldLabel} must be a valid URL string.` };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { url: null };
  }
  const sanitized = sanitizeWebUrl(trimmed, allowRelative);
  if (!sanitized) {
    return {
      url: null,
      error: allowRelative
        ? `${fieldLabel} must use http, https, or a local path.`
        : `${fieldLabel} must use a valid http:// or https:// URL.`,
    };
  }
  return { url: sanitized };
}

/** Parses an optional date input; returns null when omitted/empty and an error string when unparseable. */
export function parseOptionalDate(
  value: unknown,
  fieldLabel = 'Date'
): { date: Date | null; error?: string } {
  if (value === null || value === undefined) {
    return { date: null };
  }
  if (typeof value !== 'string') {
    if (value instanceof Date && !isNaN(value.getTime())) {
      return { date: value };
    }
    return { date: null, error: `Invalid ${fieldLabel} format.` };
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return { date: null };
  }
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    return { date: null, error: `Invalid ${fieldLabel} format.` };
  }
  return { date: parsed };
}
