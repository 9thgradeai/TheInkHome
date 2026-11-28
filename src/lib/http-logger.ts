/**
 * Minimal structured logging + request correlation for the Vercel functions.
 *
 * The serverless runtime has no persistent logger, so we emit one JSON line per
 * request to stdout/stderr. Vercel captures stdout and indexes it, which makes
 * these logs searchable by `requestId` across the whole deploy.
 */
export type Headers = Record<string, string | string[] | undefined>;

export function requestIdFrom(headers: Headers): string {
  const incoming = headers["x-request-id"];
  const raw = Array.isArray(incoming) ? incoming[0] : incoming;
  if (raw && /^[a-zA-Z0-9_-]{8,128}$/.test(raw)) return raw;
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function logEvent(event: string, fields: Record<string, unknown>): void {
  console.log(JSON.stringify({ level: "info", event, timestamp: new Date().toISOString(), ...fields }));
}

export function logError(event: string, error: unknown, fields: Record<string, unknown> = {}): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    JSON.stringify({ level: "error", event, message, timestamp: new Date().toISOString(), ...fields }),
  );
}
