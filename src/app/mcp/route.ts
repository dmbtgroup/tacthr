import { NextResponse } from "next/server";
import { aiCompanyFactors, aiFactors, aiFromBearer, AiError, aiLanguage, aiLog, aiPeople, aiPeriods, aiSubmit, aiSuggest, MAX_SUGGESTED_WEIGHT, type AiAccess } from "@/lib/ai";
import { bearer, CORS, json, preflight, unauthorized } from "@/lib/ai-http";

/**
 * RASAD's MCP server for the company's AI: the AI lists the open periods, the people to score (name and
 * personnel ID) and the factors, and sends its scores. It can also suggest new factors, which wait for HR. Plain JSON over HTTP, one request at a time.
 */

const PARSE_ERROR = "Parse error";

const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const period_id = { type: "string", description: "A period_id from list_periods." };

const TOOLS = [
  {
    name: "list_periods",
    description: "The company's language and its open evaluation periods. Scores are sent for one period at a time; write every reason, title and description in the company's language.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_people",
    description: "The people to score in a period: personnel_id and name, whether you have already scored them, and factor_ids, the factors that apply to each person.",
    inputSchema: { type: "object", properties: { period_id }, required: ["period_id"] },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_factors",
    description: "The factors people are scored on in a period, with their group and weight. Some effectiveness factors are only for some people (for_everyone false): score each person on their factor_ids from list_people, from 1 to 5.",
    inputSchema: { type: "object", properties: { period_id }, required: ["period_id"] },
    annotations: { readOnlyHint: true },
  },
  {
    name: "submit_scores",
    description:
      "Sends your scores for one person: every factor in their factor_ids from list_people, each a whole number from 1 (not achieved) to 5 (excellent) with a short reason. Sending again for the same person replaces your scores.",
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
  {
    name: "list_company_factors",
    description:
      'The company\'s evaluation mode and its current factors, with your suggestions waiting for HR and those HR turned down. In "ai" mode you build the whole set of factors; in "standard" and "custom" mode you can suggest factors to add.',
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: "suggest_factors",
    description: `Suggests new factors for the company. Each waits for HR to accept or reject it; accepted factors are scored from then on, in open periods too. Don't repeat a current factor, one waiting for HR or one HR turned down.`,
    inputSchema: {
      type: "object",
      properties: {
        factors: {
          type: "array",
          items: {
            type: "object",
            properties: {
              group: { type: "string", enum: ["efficiency", "effectiveness"] },
              name: { type: "string", description: "A short title." },
              description: { type: "string", description: "What is scored, in a sentence or two." },
              weight: { type: "integer", minimum: 1, maximum: MAX_SUGGESTED_WEIGHT, description: "How much it counts in its group." },
              reason: { type: "string", description: "Why the company should score this, for HR." },
            },
            required: ["group", "name", "weight", "reason"],
          },
        },
      },
      required: ["factors"],
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  },
];

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

const str = (v: unknown) => (typeof v === "string" ? v : "");

async function callTool(a: AiAccess, name: string, args: Record<string, unknown>) {
  switch (name) {
    case "list_periods":
      return { language: await aiLanguage(a), periods: await aiPeriods(a) };
    case "list_people":
      return { people: await aiPeople(a, str(args.period_id)) };
    case "list_factors":
      return { factors: await aiFactors(a, str(args.period_id)) };
    case "submit_scores":
      return aiSubmit(a, str(args.period_id), str(args.personnel_id), args.scores as never);
    case "list_company_factors":
      return aiCompanyFactors(a);
    case "suggest_factors":
      return aiSuggest(a, args.factors as never);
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
        instructions:
          "Score the company's staff: list_periods, then list_people and list_factors for a period, then submit_scores for each person. To shape what people are scored on, read list_company_factors and send suggest_factors; HR accepts or rejects each suggestion. Write every reason, title and description in the company's language, which list_periods gives.",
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
        if (name !== "submit_scores" && name !== "suggest_factors") await aiLog(a.aiId, name);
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
