/**
 * Strips ASCII control characters and collapses inline whitespace to single spaces.
 */
export function normalizeSingleLineText(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Strips unsafe control characters and collapses excessive whitespace in multiline text
 * while preserving clean paragraph breaks.
 */
export function normalizeMultiLineText(value: string): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const LINK_ONLY_TOKEN_REGEX =
  /^(?:https?:\/\/\S+|www\.\S+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*|[a-z0-9-]+\.(?:com|in|org|net|io|co|xyz|me|info|biz|shop|online))$/i;

const REPEATED_CHAR_RUN_REGEX = /(.)\1{9,}/;

/**
 * Rejects text made solely of URLs/domain links or obvious repeated-character spam.
 */
export function isLowQualityOrSpamText(value: string): {
  spam: boolean;
  reason?: string;
} {
  const tokens = value.split(/\s+/).filter(Boolean);
  if (
    tokens.length > 0 &&
    tokens.every((token) => LINK_ONLY_TOKEN_REGEX.test(token))
  ) {
    return {
      spam: true,
      reason: "Please include a message in your own words, not only links.",
    };
  }

  const compact = value.replace(/\s+/g, "").toLowerCase();
  if (compact.length >= 6 && new Set(compact).size <= 2) {
    return {
      spam: true,
      reason: "Please avoid repeated characters.",
    };
  }

  if (REPEATED_CHAR_RUN_REGEX.test(value)) {
    return {
      spam: true,
      reason: "Please avoid long runs of repeated characters.",
    };
  }

  return { spam: false };
}
