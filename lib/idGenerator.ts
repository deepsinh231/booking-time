import crypto from "crypto";

const UNAMBIGUOUS_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32 chars (power of 2)

/**
 * Generates an unpredictable booking code in format GRB-XXXXXXXX using crypto.randomBytes.
 * Uses a 32-char alphabet (bitmask 0x1f) so distribution is strictly uniform with zero modulo bias.
 */
export function generateBookingCode(): string {
  const bytes = crypto.randomBytes(8);
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += UNAMBIGUOUS_ALPHABET[bytes[i] & 0x1f];
  }
  return `GRB-${code}`;
}

/**
 * Generates a 24-character hex verification token embedded inside QR pass URLs.
 */
export function generateQrToken(): string {
  return crypto.randomBytes(12).toString("hex");
}

/**
 * Normalizes user-entered codes (e.g., GRB-..., PHY-..., or URLs containing ?token= / ?code=).
 */
export function extractScannedIdentifier(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const token = url.searchParams.get("token")?.trim();
      if (token) return token;
      const code = url.searchParams.get("code")?.trim();
      if (code) return code.toUpperCase();
    }
  } catch {
    // Fall back to raw trimmed value if URL parsing fails
  }

  return trimmed;
}

export function normalizeCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}
