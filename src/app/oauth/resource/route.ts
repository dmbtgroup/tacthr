import { baseUrl, json, preflight } from "@/lib/ai-http";

/** OAuth protected-resource metadata: the scoring server and who signs AI connectors in to it. */
export function GET(req: Request) {
  const base = baseUrl(req);
  return json({ resource: `${base}/mcp`, authorization_servers: [base], bearer_methods_supported: ["header"], resource_name: "RASAD" });
}

export const OPTIONS = preflight;
