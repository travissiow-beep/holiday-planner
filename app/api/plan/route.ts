import { NextResponse } from "next/server";
import { planTrip, PlanError } from "@/lib/planner";
import { validateRequest } from "@/lib/validate";

export const runtime = "nodejs";
export const maxDuration = 300; // web search plans take 30-60 s, sometimes longer

const STATUS: Record<PlanError["code"], number> = {
  rate_limited: 429,
  config: 500,
  refused: 422,
  bad_output: 502,
  upstream: 502,
};

/** If APP_ACCESS_CODE is set, only people who know it can plan (protects your API credits on a public site). */
function allowed(request: Request): boolean {
  const code = process.env.APP_ACCESS_CODE;
  if (!code) return true;
  const given = request.headers.get("x-access-code") || "";
  if (given.length !== code.length) return false;
  let diff = 0;
  for (let i = 0; i < code.length; i++) diff |= code.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

export async function POST(request: Request) {
  if (!allowed(request)) {
    return NextResponse.json({ error: "Enter the right access code to plan a trip.", code: "access" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Send the trip details as JSON.", code: "bad_request" }, { status: 400 });
  }
  const v = validateRequest(body);
  if (!v.ok) return NextResponse.json({ error: v.error, code: "bad_request" }, { status: 400 });

  try {
    const trip = await planTrip(v.req);
    return NextResponse.json({ trip });
  } catch (e) {
    if (e instanceof PlanError) {
      return NextResponse.json({ error: e.message, code: e.code }, { status: STATUS[e.code] });
    }
    console.error("plan failed", e);
    return NextResponse.json({ error: "Something went wrong. Please try again.", code: "unknown" }, { status: 500 });
  }
}
