/**
 * Normalize an image payload to a `data:` URL without double-prefixing
 * values that already carry a `data:` or `blob:` scheme.
 */
export function ensureDataUrl(
  value: string,
  defaultMime = "image/png",
): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^(data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  return `data:${defaultMime};base64,${trimmed}`;
}
