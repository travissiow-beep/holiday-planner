import type { Day, Hotel, Restaurant, Source, Trip, TripRequest } from "./types";
import { safeUrl } from "./links";
import { makeBookings } from "./bookings";
import { uid } from "./id";

export class PlanParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PlanParseError";
  }
}

/** Take everything from the first "{" to the last "}" and parse it. */
export function extractJson(text: string): unknown {
  const s = String(text ?? "");
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new PlanParseError("No JSON object found in the answer.");
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch {
    throw new PlanParseError("The answer was not valid JSON.");
  }
}

/** parseFloat(String(v).replace(/[^\d.]/g, "")), falling back to 0. */
export function num(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

const str = (v: unknown, fallback = ""): string =>
  v === null || v === undefined ? fallback : typeof v === "object" ? fallback : String(v);

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

function cleanHotel(v: unknown): Hotel {
  const h = obj(v);
  return {
    name: str(h.name, "Hotel") || "Hotel",
    area: str(h.area),
    rating: Math.min(5, num(h.rating)),
    price: num(h.price),
    highlights: str(h.highlights),
    url: safeUrl(h.url),
  };
}

function cleanRestaurant(v: unknown): Restaurant {
  const r = obj(v);
  return {
    meal: str(r.meal, "Meal") || "Meal",
    name: str(r.name),
    cuisine: str(r.cuisine),
    price: str(r.price),
    note: str(r.note),
    reserve: r.reserve === true || r.reserve === "true",
    url: safeUrl(r.url),
  };
}

function cleanDay(v: unknown): Day {
  const d = obj(v);
  return {
    title: str(d.title),
    items: arr(d.items).map((x) => {
      const i = obj(x);
      return { time: str(i.time), activity: str(i.activity), estCost: num(i.estCost) };
    }),
    restaurants: arr(d.restaurants).map(cleanRestaurant).filter((r) => r.name).slice(0, 4),
  };
}

export function cleanSources(v: unknown): Source[] {
  return arr(v)
    .map((x) => {
      const s = obj(x);
      return { title: str(s.title), url: safeUrl(s.url) };
    })
    .filter((s) => s.url);
}

export function mergeSources(...lists: Source[][]): Source[] {
  const seen = new Set<string>();
  const out: Source[] = [];
  for (const s of lists.flat()) {
    if (!s.url || seen.has(s.url)) continue;
    seen.add(s.url);
    out.push(s);
  }
  return out;
}

/** Highest-rated hotel within budget; falls back to 0. */
export function pickHotel(hotels: Hotel[], budget: number): number {
  const best = hotels
    .map((_, i) => i)
    .filter((i) => !budget || hotels[i].price <= budget)
    .sort((a, b) => hotels[b].rating - hotels[a].rating)[0];
  return best ?? 0;
}

/**
 * Turn raw model JSON into a checked Trip. Throws PlanParseError for output we can't use.
 */
export function parsePlan(raw: unknown, req: TripRequest, webSources: Source[] = []): Trip {
  const r = obj(raw);
  const hotels = arr(r.hotels).map(cleanHotel).slice(0, 8);
  const rawDays = arr(r.days);
  if (!hotels.length || !rawDays.length) throw new PlanParseError("The answer came back incomplete.");

  const days = rawDays.slice(0, 3).map(cleanDay);
  while (days.length < 3) days.push({ title: "Free day", items: [], restaurants: [] });

  const sel = pickHotel(hotels, req.budget);
  const base = {
    id: uid(),
    ...req,
    dest: str(r.destination) || req.dest,
    summary: str(r.summary),
    hotels,
    sel,
    days,
    tips: arr(r.tips).map((t) => str(t)).filter(Boolean).slice(0, 5),
    sources: mergeSources(cleanSources(r.sources), webSources),
    notes: "",
    sort: "price" as const,
    isSample: false,
  };
  return { ...base, bookings: makeBookings(base) };
}

/** Extract + parse text from the model in one step. */
export function parsePlanText(text: string, req: TripRequest, webSources: Source[] = []): Trip {
  return parsePlan(extractJson(text), req, webSources);
}
