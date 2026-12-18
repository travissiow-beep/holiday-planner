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

export async function POST(request: Request) {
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
