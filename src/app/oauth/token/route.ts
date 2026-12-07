import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { json, oauthError, preflight } from "@/lib/ai-http";
import { newSecret, sha256 } from "@/lib/ai";

/** Exchanges the sign-in page's grant for a token, checked against the connector's PKCE verifier. */
export async function POST(req: Request) {
  const type = req.headers.get("content-type") ?? "";
  const f = type.includes("application/json")
    ? new Map(Object.entries((await req.json().catch(() => ({}))) as Record<string, string>))
    : new Map((await req.formData().catch(() => new FormData())).entries());
  const get = (k: string) => {
    const v = f.get(k);
    return typeof v === "string" ? v : "";
  };
  if (get("grant_type") !== "authorization_code") return oauthError("unsupported_grant_type");
  const grant = await db.aiAuthCode.findUnique({ where: { codeHash: sha256(get("code")) } });
  if (grant) await db.aiAuthCode.delete({ where: { id: grant.id } });
  const challenge = createHash("sha256").update(get("code_verifier")).digest("base64url");
  if (
    !grant ||
    grant.expiresAt < new Date() ||
    grant.clientId !== get("client_id") ||
    grant.redirectUri !== get("redirect_uri") ||
    grant.codeChallenge !== challenge
  )
    return oauthError("invalid_grant");
  const token = newSecret("rasadt_");
  await db.aiToken.create({ data: { aiScorerId: grant.aiScorerId, tokenHash: sha256(token) } });
  return json({ access_token: token, token_type: "Bearer" });
}

export const OPTIONS = preflight;
