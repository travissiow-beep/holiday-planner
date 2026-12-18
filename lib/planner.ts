import Anthropic from "@anthropic-ai/sdk";
import type { Source, Trip, TripRequest } from "./types";
import { buildPrompt } from "./prompt";
import { parsePlanText, PlanParseError } from "./parsePlan";
import { safeUrl } from "./links";

// Server-only: this file reads the API key and must never be imported by client components.

export const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";

export class PlanError extends Error {
  constructor(public code: "rate_limited" | "config" | "refused" | "bad_output" | "upstream", message: string) {
    super(message);
  }
}

type Msg = Anthropic.Beta.Messages.BetaMessage;
type Param = Anthropic.Beta.Messages.BetaMessageParam;

function textOf(m: Msg): string {
  // Use the text after the last web search so earlier chatter doesn't confuse the JSON extractor.
  const blocks = m.content;
  let lastTool = -1;
  blocks.forEach((b, i) => {
    if (b.type === "server_tool_use" || b.type === "web_search_tool_result") lastTool = i;
  });
  const after = blocks.slice(lastTool + 1).filter((b) => b.type === "text");
  const all = after.length ? after : blocks.filter((b) => b.type === "text");
  return all.map((b) => (b as Anthropic.Beta.Messages.BetaTextBlock).text).join("\n");
}

function webSourcesOf(msgs: Msg[]): Source[] {
  const out: Source[] = [];
  for (const m of msgs)
    for (const b of m.content)
      if (b.type === "web_search_tool_result" && Array.isArray(b.content))
        for (const r of b.content)
          if (r.type === "web_search_result" && safeUrl(r.url)) out.push({ title: r.title || r.url, url: r.url });
  return out;
}

export async function planTrip(req: TripRequest, client = new Anthropic()): Promise<Trip> {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    throw new PlanError("config", "The server has no Anthropic API key. Add ANTHROPIC_API_KEY to .env.local and restart.");
  }

  const messages: Param[] = [{ role: "user", content: buildPrompt(req) }];
  const responses: Msg[] = [];

  const call = async (): Promise<Msg> => {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 6 }],
      messages,
    });
    const m = await stream.finalMessage();
    responses.push(m);
    return m;
  };

  try {
    let m = await call();
    // Long server-tool turns can pause; send them back so the server continues.
    for (let i = 0; m.stop_reason === "pause_turn" && i < 3; i++) {
      messages.push({ role: "assistant", content: m.content });
      m = await call();
    }
    if (m.stop_reason === "refusal") throw new PlanError("refused", "Claude couldn't plan this trip. Try a different destination or wording.");

    const sources = webSourcesOf(responses);
    try {
      return parsePlanText(textOf(m), req, sources);
    } catch (e) {
      if (!(e instanceof PlanParseError)) throw e;
      // Retry once, asking for only the JSON.
      messages.push({ role: "assistant", content: m.content });
      messages.push({ role: "user", content: "That was not usable JSON. Reply with ONLY the JSON object in the shape requested, nothing else." });
      const m2 = await call();
      if (m2.stop_reason === "refusal") throw new PlanError("refused", "Claude couldn't plan this trip. Try a different destination or wording.");
      try {
        return parsePlanText(textOf(m2), req, webSourcesOf(responses));
      } catch (e2) {
        if (e2 instanceof PlanParseError) throw new PlanError("bad_output", "The plan came back incomplete. Please try again.");
        throw e2;
      }
    }
  } catch (e) {
    if (e instanceof PlanError) throw e;
    if (e instanceof Anthropic.RateLimitError || e instanceof Anthropic.InternalServerError && e.status === 529)
      throw new PlanError("rate_limited", "Claude is busy right now. Try again in a minute.");
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError)
      throw new PlanError("config", "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.");
    if (e instanceof Anthropic.APIError) throw new PlanError("upstream", `Claude returned an error (${e.status ?? "network"}). Please try again.`);
    throw e;
  }
}
