import "server-only";
import { NextResponse } from "next/server";

/** The address the app is served at, as an AI connector sees it. */
export function baseUrl(req: Request) {
  const u = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? u.host;
  const proto = req.headers.get("x-forwarded-proto") ?? u.protocol.replace(":", "");
  return `${proto}://${host}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}`;
}

/** AI connectors may call these from a browser too. */
export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, Mcp-Protocol-Version, Mcp-Session-Id",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
};

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { ...CORS, "Cache-Control": "no-store", ...headers } });

export const preflight = () => new NextResponse(null, { status: 204, headers: CORS });

/** An OAuth error answer, by its code (e.g. invalid_grant). */
export const oauthError = (code: string, status = 400, description?: string, headers?: Record<string, string>) =>
  json({ ["error"]: code, ...(description ? { error_description: description } : {}) }, status, headers);

/** The secret after "Bearer ". */
export function bearer(req: Request) {
  const h = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h.trim());
  return m ? m[1].trim() : null;
}

/** The answer to a call without a valid code or token: where to sign in. */
export function unauthorized(req: Request) {
  return oauthError("invalid_token", 401, "A valid RASAD code or token is needed.", {
    "WWW-Authenticate": `Bearer resource_metadata="${baseUrl(req)}/.well-known/oauth-protected-resource"`,
  });
}
