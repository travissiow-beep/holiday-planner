import { describe, expect, it } from "vitest";
import { estimateTotal, rooms, formatMoney } from "../lib/money";
import { sampleTrip } from "../lib/sample";
import { selectHotel } from "../lib/bookings";
import { itineraryText } from "../lib/copyText";
import { validateRequest } from "../lib/validate";
import { parseLocalDate } from "../lib/dates";

describe("rooms", () => {
  it("is ceil(travellers / 2)", () => {
    expect([1, 2, 3, 4, 5, 6].map(rooms)).toEqual([1, 1, 2, 2, 3, 3]);
  });
});

describe("estimateTotal", () => {
  it("matches hotel × 2 nights × rooms + activities per person × travellers", () => {
    const t = sampleTrip("2027-01-10");
    // Sample: hotel index 1 = 210, pax 2 -> 1 room. Activities: day1 55, day2 76, day3 96 = 227 per person.
    expect(estimateTotal(t)).toBe(210 * 2 * 1 + 227 * 2);
    const t3 = { ...t, pax: 3 };
    expect(estimateTotal(t3)).toBe(210 * 2 * 2 + 227 * 3);
  });
  it("handles no hotel", () => {
    const t = { ...sampleTrip(), hotels: [], sel: 0 };
    expect(estimateTotal(t)).toBe(227 * 2);
  });
});

describe("formatMoney", () => {
  it("formats in the chosen currency", () => {
    expect(formatMoney(1234.4, "SGD")).toMatch(/1,234/);
    expect(formatMoney(5000, "JPY")).toMatch(/5,000/);
  });
});

describe("selectHotel", () => {
  it("updates the hotel booking and resets it to To book", () => {
    let t = sampleTrip();
    t = { ...t, bookings: t.bookings.map((b) => (b.id === "hotel" ? { ...b, done: true } : b)) };
    const t2 = selectHotel(t, 0);
    const hb = t2.bookings.find((b) => b.id === "hotel")!;
    expect(t2.sel).toBe(0);
    expect(hb.what).toBe(t.hotels[0].name);
    expect(hb.done).toBe(false);
    expect(hb.link).toContain("booking.com");
  });
  it("re-adds the hotel booking if it was missing", () => {
    const t = { ...sampleTrip(), bookings: sampleTrip().bookings.filter((b) => b.id !== "hotel") };
    expect(selectHotel(t, 2).bookings[1].id).toBe("hotel");
  });
});

describe("itineraryText", () => {
  it("includes restaurants and notes", () => {
    const t = { ...sampleTrip(), notes: "Passport check" };
    const txt = itineraryText(t);
    expect(txt).toContain("Day 1: Eastern Kyoto & Gion");
    expect(txt).toContain("Where to eat:");
    expect(txt).toContain("Shoraian");
    expect(txt).toContain("Notes:\nPassport check");
  });
});

describe("validateRequest", () => {
  const ok = { dest: "Bali", from: "", start: "2027-01-10", pax: 2, budget: 250, cur: "SGD", pace: "Balanced", interests: "" };
  it("accepts a good request and defaults from to Singapore", () => {
    const r = validateRequest(ok);
    expect(r.ok && r.req.from).toBe("Singapore");
  });
  it("rejects bad fields", () => {
    expect(validateRequest({ ...ok, dest: " " }).ok).toBe(false);
    expect(validateRequest({ ...ok, pax: 9 }).ok).toBe(false);
    expect(validateRequest({ ...ok, cur: "XYZ" }).ok).toBe(false);
    expect(validateRequest({ ...ok, start: "tomorrow" }).ok).toBe(false);
    expect(validateRequest(null).ok).toBe(false);
  });
});

describe("parseLocalDate", () => {
  it("treats YYYY-MM-DD as a local date", () => {
    const d = parseLocalDate("2027-01-10")!;
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2027, 0, 10]);
  });
});
