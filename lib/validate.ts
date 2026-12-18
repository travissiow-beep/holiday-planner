import { CURRENCIES, PACES, type TripRequest } from "./types";
import { isValidIsoDate } from "./dates";

const clip = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);

/** Check and tidy the form body sent to /api/plan. Returns an error message or the request. */
export function validateRequest(body: unknown): { ok: true; req: TripRequest } | { ok: false; error: string } {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const dest = clip(b.dest, 100);
  if (!dest) return { ok: false, error: "Type a destination first." };
  const start = clip(b.start, 10);
  if (!isValidIsoDate(start)) return { ok: false, error: "Pick a valid start date." };
  const pax = Math.round(Number(b.pax));
  if (!(pax >= 1 && pax <= 6)) return { ok: false, error: "Travellers must be between 1 and 6." };
  const budget = Number(b.budget);
  if (!(budget >= 0 && budget < 10_000_000)) return { ok: false, error: "Enter a hotel budget of 0 or more." };
  const cur = clip(b.cur, 3).toUpperCase();
  if (!(CURRENCIES as readonly string[]).includes(cur)) return { ok: false, error: "Pick a supported currency." };
  const pace = clip(b.pace, 10) as TripRequest["pace"];
  if (!PACES.includes(pace)) return { ok: false, error: "Pick a pace." };
  return {
    ok: true,
    req: { dest, from: clip(b.from, 100) || "Singapore", start, pax, budget, cur, pace, interests: clip(b.interests, 200) },
  };
}
