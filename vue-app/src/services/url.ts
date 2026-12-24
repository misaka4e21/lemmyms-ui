/**
 * Returns the given value as an http(s) URL, or undefined when the value is
 * missing, malformed, or uses any other scheme (javascript:, data:, blob:,
 * file:, vbscript:, protocol-relative, ...). Use for every href / iframe src
 * that originates from API data or user input.
 */
export function safeExternalUrl(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
    // Return the original value (not the normalized href) so UI text and
    // existing anchors keep rendering exactly as before; validation above
    // already guarantees the http(s) scheme.
    return value;
  } catch {
    return undefined;
  }
}

/**
 * Stricter variant for iframe embedding: only absolute https URLs are
 * allowed, because iframe content runs with script permissions.
 */
export function safeEmbedUrl(
  value: string | null | undefined,
): string | undefined {
  const url = safeExternalUrl(value);
  return url?.toLowerCase().startsWith("https://") ? url : undefined;
}

/**
 * Validates an in-app return path (login redirects, OAuth "prev" values).
 * Only same-origin absolute paths are accepted; protocol-relative URLs,
 * scheme URLs and anything that escapes the current origin are rejected.
 */
export function safeReturnPath(value: unknown, fallback = "/"): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//")
  )
    return fallback;
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
