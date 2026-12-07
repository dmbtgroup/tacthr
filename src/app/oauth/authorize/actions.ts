"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { aiLog, newSecret, sha256 } from "@/lib/ai";

/** The connector's request, as the sign-in page received it. */
export type AuthRequest = { client_id: string; redirect_uri: string; state?: string; code_challenge: string; code_challenge_method?: string; response_type?: string };

/** Whether the request comes from a registered connector, back to one of its addresses, with PKCE. */
export async function validRequest(r: Partial<AuthRequest>) {
  if (!r.client_id || !r.redirect_uri || !r.code_challenge || r.response_type !== "code") return false;
  if (r.code_challenge_method && r.code_challenge_method !== "S256") return false;
  const c = await db.aiClient.findUnique({ where: { id: r.client_id } });
  return !!c && c.redirectUris.includes(r.redirect_uri);
}

/** The company's code connects the AI: the connector gets a short-lived grant to exchange for its token. */
export async function connectAi(form: FormData) {
  const r = Object.fromEntries(["client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "response_type"].map((k) => [k, String(form.get(k) ?? "")])) as AuthRequest;
  const back = `/oauth/authorize?${new URLSearchParams({ ...r, error: "1" })}`;
  if (!(await validRequest(r))) redirect(back);
  const ai = await db.aiScorer.findUnique({ where: { codeHash: sha256(String(form.get("code") ?? "").trim()) } });
  if (!ai) redirect(back);
  const grant = newSecret("rasadg_");
  await db.aiAuthCode.create({
    data: { aiScorerId: ai!.id, codeHash: sha256(grant), clientId: r.client_id, redirectUri: r.redirect_uri, codeChallenge: r.code_challenge, expiresAt: new Date(Date.now() + 10 * 60_000) },
  });
  await aiLog(ai!.id, "connected", (await db.aiClient.findUnique({ where: { id: r.client_id } }))?.name ?? undefined);
  const to = new URL(r.redirect_uri);
  to.searchParams.set("code", grant);
  if (r.state) to.searchParams.set("state", r.state);
  redirect(to.toString());
}
