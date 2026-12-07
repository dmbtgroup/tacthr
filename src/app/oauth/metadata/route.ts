import { baseUrl, json, preflight } from "@/lib/ai-http";

/** OAuth authorization-server metadata, read by AI connectors before they sign in. */
export function GET(req: Request) {
  const base = baseUrl(req);
  return json({
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
  });
}

export const OPTIONS = preflight;
