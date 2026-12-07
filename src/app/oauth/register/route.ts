import { db } from "@/lib/db";
import { json, oauthError, preflight } from "@/lib/ai-http";

/** An AI connector registers itself (OAuth dynamic client registration) before it signs in. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { redirect_uris?: unknown; client_name?: unknown } | null;
  const uris = Array.isArray(body?.redirect_uris) ? body!.redirect_uris.filter((u): u is string => typeof u === "string") : [];
  const ok = uris.length > 0 && uris.length <= 10 && uris.every((u) => /^https:\/\//.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u));
  if (!ok) return oauthError("invalid_redirect_uri");
  const name = typeof body?.client_name === "string" ? body.client_name.slice(0, 200) : null;
  const c = await db.aiClient.create({ data: { name, redirectUris: uris } });
  return json(
    {
      client_id: c.id,
      client_name: name ?? undefined,
      redirect_uris: uris,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code"],
      response_types: ["code"],
      client_id_issued_at: Math.floor(c.createdAt.getTime() / 1000),
    },
    201,
  );
}

export const OPTIONS = preflight;
