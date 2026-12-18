import { describe, expect, it } from "vitest";
import { extractJson, num, parsePlan, parsePlanText, pickHotel, PlanParseError } from "../lib/parsePlan";
import type { TripRequest } from "../lib/types";

const req: TripRequest = {
  dest: "bali", from: "Singapore", start: "2027-01-10", pax: 3, budget: 200,
  cur: "SGD", pace: "Balanced", interests: "food",
};

const good = {
  destination: "Bali, Indonesia",
  summary: "Beaches and temples.",
  hotels: [
    { name: "A", area: "Ubud", rating: 4.2, price: "SGD 150", highlights: "x", url: "https://a.example" },
    { name: "B", area: "Seminyak", rating: 4.8, price: 190, highlights: "y", url: "http://insecure.example" },
    { name: "C", area: "Kuta", rating: 4.9, price: 320, highlights: "z", url: "javascript:alert(1)" },
    { name: "D", area: "Canggu", rating: 7, price: 90, highlights: "", url: "" },
    { name: "E", area: "Sanur", rating: 4, price: 60, highlights: "", url: "" },
  ],
  days: [
    {
      title: "Ubud",
      items: [{ time: "09:00", activity: "Monkey Forest tickets", estCost: "25" }],
      restaurants: [
        { meal: "Dinner", name: "Locavore", cuisine: "Modern", price: "$$$$", note: "", reserve: true, url: "https://loc.example" },
        { meal: "Lunch", name: "", cuisine: "", price: "$" },
        { meal: "Lunch", name: "R2" }, { meal: "Lunch", name: "R3" }, { meal: "Lunch", name: "R4" }, { meal: "Lunch", name: "R5" },
      ],
    },
  ],
  tips: ["Tip 1", "Tip 2"],
  sources: [{ title: "S", url: "https://s.example" }, { title: "bad", url: "ftp://x" }],
};

describe("extractJson", () => {
  it("takes the text between the first { and the last }", () => {
    expect(extractJson('Here you go:\n```json\n{"a":{"b":1}}\n```')).toEqual({ a: { b: 1 } });
  });
  it("throws a PlanParseError on garbage", () => {
    expect(() => extractJson("sorry, no plan")).toThrow(PlanParseError);
    expect(() => extractJson("{not json}")).toThrow(PlanParseError);
  });
});

describe("num", () => {
  it("strips symbols and falls back to 0", () => {
    expect(num("SGD 1,250")).toBe(1250);
    expect(num("$4.5")).toBe(4.5);
    expect(num(undefined)).toBe(0);
    expect(num("free")).toBe(0);
    expect(num(42)).toBe(42);
  });
});

describe("parsePlan", () => {
  const t = parsePlan(good, req, [{ title: "Web", url: "https://web.example" }, { title: "dup", url: "https://s.example" }]);

  it("cleans hotels: numbers, rating cap, https-only urls", () => {
    expect(t.hotels).toHaveLength(5);
    expect(t.hotels[0].price).toBe(150);
    expect(t.hotels[0].url).toBe("https://a.example");
    expect(t.hotels[1].url).toBe("");
    expect(t.hotels[2].url).toBe("");
    expect(t.hotels[3].rating).toBe(5);
  });

  it("always has exactly 3 days, padding with Free day", () => {
    expect(t.days).toHaveLength(3);
    expect(t.days[1].title).toBe("Free day");
    expect(t.days[2].items).toEqual([]);
  });

  it("keeps at most 4 named restaurants per day", () => {
    expect(t.days[0].restaurants.map((r) => r.name)).toEqual(["Locavore", "R2", "R3", "R4"]);
  });

  it("auto-selects the highest-rated hotel within budget", () => {
    // D is rated 5 (capped) at 90 and within 200
    expect(t.hotels[t.sel].name).toBe("D");
  });

  it("merges and de-duplicates web sources, dropping non-https", () => {
    expect(t.sources).toEqual([
      { title: "S", url: "https://s.example" },
      { title: "Web", url: "https://web.example" },
    ]);
  });

  it("uses the clean destination name and builds bookings", () => {
    expect(t.dest).toBe("Bali, Indonesia");
    expect(t.bookings[0].kind).toBe("Flights");
    expect(t.bookings.find((b) => b.id === "hotel")?.what).toBe("D");
    expect(t.bookings.some((b) => b.what === "Monkey Forest tickets")).toBe(true);
    expect(t.bookings.some((b) => b.what === "Table at Locavore")).toBe(true);
    expect(t.bookings.at(-1)?.what).toBe("Travel insurance");
  });

  it("limits hotels to 8", () => {
    const many = { ...good, hotels: Array.from({ length: 12 }, (_, i) => ({ name: "H" + i, price: i, rating: 4 })) };
    expect(parsePlan(many, req).hotels).toHaveLength(8);
  });

  it("rejects incomplete output", () => {
    expect(() => parsePlan({ hotels: [] , days: [] }, req)).toThrow(PlanParseError);
    expect(() => parsePlan({ days: [{}] }, req)).toThrow(PlanParseError);
    expect(() => parsePlan(null, req)).toThrow(PlanParseError);
    expect(() => parsePlan("x", req)).toThrow(PlanParseError);
  });

  it("does not crash on wrong types inside", () => {
    const weird = { hotels: [null, 5, { name: { x: 1 } }], days: [null, "x", { items: "no", restaurants: {} }] };
    const t2 = parsePlan(weird, req);
    expect(t2.hotels).toHaveLength(3);
    expect(t2.days).toHaveLength(3);
    expect(t2.days[2].items).toEqual([]);
  });

  it("keeps HTML-looking text as plain strings", () => {
    const t3 = parsePlanText(JSON.stringify({ ...good, summary: "<img src=x onerror=alert(1)>" }), req);
    expect(t3.summary).toBe("<img src=x onerror=alert(1)>");
  });
});

describe("pickHotel", () => {
  it("falls back to index 0 when nothing is within budget", () => {
    expect(pickHotel([{ name: "a", area: "", rating: 4, price: 500, highlights: "", url: "" }], 100)).toBe(0);
  });
  it("ignores budget when budget is 0", () => {
    const hs = [
      { name: "a", area: "", rating: 4, price: 500, highlights: "", url: "" },
      { name: "b", area: "", rating: 4.9, price: 900, highlights: "", url: "" },
    ];
    expect(pickHotel(hs, 0)).toBe(1);
  });
});
