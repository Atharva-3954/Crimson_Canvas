/**
 * Resolves the canonical public base URL from NEXT_PUBLIC_SITE_URL.
 * Falls back to http://localhost:3000 only outside production builds/runtime.
 */
export function getSiteUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed env URL.
    }
  }

  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  return null;
}

/**
 * Returns a URL object for Next.js metadataBase when a valid site URL is configured.
 */
export function getMetadataBase(): URL | undefined {
  const siteUrl = getSiteUrl();
  if (!siteUrl) {
    return undefined;
  }
  return new URL(siteUrl);
}
