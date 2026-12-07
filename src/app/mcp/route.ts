import { NextResponse } from "next/server";
import { aiFactors, aiFromBearer, AiError, aiLog, aiPeople, aiPeriods, aiSubmit, type AiAccess } from "@/lib/ai";
import { bearer, CORS, json, preflight, unauthorized } from "@/lib/ai-http";

/**
 * RASAD's MCP server for the company's AI: the AI lists the open periods, the people to score (name and
 * personnel ID) and the factors, and sends its scores. Plain JSON over HTTP, one request at a time.
 */

const PARSE_ERROR = "Parse error";

const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const period_id = { type: "string", description: "A period_id from list_periods." };

const TOOLS = [
  {
    name: "list_periods",
    description: "The company's open evaluation periods. Scores are sent for one period at a time.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_people",
    description: "The people to score in a period: personnel_id and name, and whether you have already scored them.",
    inputSchema: { type: "object", properties: { period_id }, required: ["period_id"] },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_factors",
    description: "The factors people are scored on in a period, with their group and weight. Score each from 1 to 5.",
    inputSchema: { type: "object", properties: { period_id }, required: ["period_id"] },
    annotations: { readOnlyHint: true },
  },
  {
    name: "submit_scores",
    description:
      "Sends your scores for one person: every factor of list_factors, each a whole number from 1 (not achieved) to 5 (excellent) with a short reason. Sending again for the same person replaces your scores.",
    inputSchema: {
      type: "object",
      properties: {
        period_id,
        personnel_id: { type: "string", description: "The person's personnel_id from list_people." },
        scores: {
          type: "array",
          items: {
            type: "object",
            properties: {
              factor_id: { type: "string" },
              score: { type: "integer", minimum: 1, maximum: 5 },
              reason: { type: "string", description: "Why this score, in a sentence or two." },
            },
            required: ["factor_id", "score", "reason"],
          },
        },
      },
      required: ["period_id", "personnel_id", "scores"],
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  },
];

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

const str = (v: unknown) => (typeof v === "string" ? v : "");

async function callTool(a: AiAccess, name: string, args: Record<string, unknown>) {
  switch (name) {
    case "list_periods":
      return { periods: await aiPeriods(a) };
    case "list_people":
      return { people: await aiPeople(a, str(args.period_id)) };
    case "list_factors":
      return { factors: await aiFactors(a, str(args.period_id)) };
    case "submit_scores":
      return aiSubmit(a, str(args.period_id), str(args.personnel_id), args.scores as never);
    default:
      throw new AiError(`Unknown tool: ${name}`);
  }
}

async function handle(a: AiAccess, m: Rpc) {
  const ok = (result: unknown) => ({ jsonrpc: "2.0" as const, id: m.id ?? null, result });
  const fail = (code: number, why: string) => ({ jsonrpc: "2.0" as const, id: m.id ?? null, ["error"]: { code, message: why } });
  switch (m.method) {
    case "initialize": {
      const asked = str(m.params?.protocolVersion);
      return ok({
        protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "RASAD", version: "1.0.0" },
        instructions: "Score the company's staff: list_periods, then list_people and list_factors for a period, then submit_scores for each person.",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const name = str(m.params?.name);
      try {
        const data = await callTool(a, name, (m.params?.arguments as Record<string, unknown>) ?? {});
        if (name !== "submit_scores") await aiLog(a.aiId, name);
        return ok({ content: [{ type: "text", text: JSON.stringify(data) }], structuredContent: data });
      } catch (e) {
        if (e instanceof AiError) return ok({ content: [{ type: "text", text: e.message }], isError: true });
        throw e;
      }
    }
    default:
      return fail(-32601, `Method not found: ${m.method}`);
  }
}

export async function POST(req: Request) {
  const a = await aiFromBearer(bearer(req));
  if (!a) return unauthorized(req);
  const body = (await req.json().catch(() => null)) as Rpc | Rpc[] | null;
  if (!body) return json({ jsonrpc: "2.0", id: null, ["error"]: { code: -32700, message: PARSE_ERROR } }, 400);
  const list = Array.isArray(body) ? body : [body];
  const answers = [];
  for (const m of list) if (m && m.id !== undefined && m.id !== null) answers.push(await handle(a, m));
  // Notifications and responses only: accepted, nothing to answer.
  if (!answers.length) return new NextResponse(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? answers : answers[0]);
}

/** No server-sent stream: everything is answered in the POST. */
export function GET() {
  return new NextResponse(null, { status: 405, headers: { ...CORS, Allow: "POST" } });
}

export const OPTIONS = preflight;
