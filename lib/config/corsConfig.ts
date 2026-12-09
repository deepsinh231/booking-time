export function getCorsHeaders(requestOrigin: string | null): Record<string, string> {
  const configuredOrigins = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  const defaultOrigins = [
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:6541",
    "http://localhost:6541",
    "http://127.0.0.1:6541",
  ];

  const allowAll = configuredOrigins.includes("*");
  const allowedList =
    configuredOrigins.length > 0 ? configuredOrigins : defaultOrigins;

  const isOriginAllowed =
    Boolean(requestOrigin) &&
    (allowAll || allowedList.includes(requestOrigin as string));

  const headers: Record<string, string> = {
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };

  if (isOriginAllowed && requestOrigin) {
    headers["Access-Control-Allow-Origin"] = requestOrigin;
  }

  return headers;
}
