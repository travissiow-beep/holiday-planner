import type { Booking, Trip } from "./types";
import { flightUrl, hotelBookUrl, mapUrl } from "./links";
import { uid } from "./id";

const PAID_ACTIVITY = /ticket|tour|show|class|museum|pass|park|cruise|experience|admission|entry/i;

/** Build the bookings checklist after a new plan. */
export function makeBookings(t: Pick<Trip, "from" | "dest" | "start" | "hotels" | "sel" | "days">): Booking[] {
  const out: Booking[] = [
    { id: "flight", what: `Flights ${t.from} → ${t.dest}`, kind: "Flights", link: flightUrl(t.from, t.dest, t.start), done: false },
  ];
  const h = t.hotels[t.sel];
  if (h) out.push({ id: "hotel", what: h.name, kind: "Hotel, 2 nights", link: hotelBookUrl(h, t.dest), done: false });

  t.days
    .flatMap((d) => d.items)
    .filter((i) => Number(i.estCost) >= 20 && PAID_ACTIVITY.test(i.activity))
    .slice(0, 3)
    .forEach((a) =>
      out.push({
        id: uid(),
        what: a.activity,
        kind: "Activity",
        link: "https://www.google.com/search?q=" + encodeURIComponent(`${a.activity} ${t.dest} tickets`),
        done: false,
      }),
    );

  t.days.forEach((d, i) =>
    d.restaurants
      .filter((r) => r.reserve || /dinner/i.test(r.meal) || r.price === "$$$" || r.price === "$$$$")
      .forEach((r) =>
        out.push({
          id: uid(),
          what: "Table at " + r.name,
          kind: `Restaurant, day ${i + 1} ${String(r.meal).toLowerCase()}`,
          link: mapUrl(r, t.dest),
          done: false,
        }),
      ),
  );

  out.push({ id: "ins", what: "Travel insurance", kind: "Insurance", link: "", done: false });
  return out;
}

/** Select a hotel and update (or add) the hotel booking, resetting it to "To book". */
export function selectHotel(t: Trip, index: number): Trip {
  const h = t.hotels[index];
  if (!h) return t;
  const link = hotelBookUrl(h, t.dest);
  const has = t.bookings.some((b) => b.id === "hotel");
  const bookings = has
    ? t.bookings.map((b) => (b.id === "hotel" ? { ...b, what: h.name, link, done: false } : b))
    : [...t.bookings.slice(0, 1), { id: "hotel", what: h.name, kind: "Hotel, 2 nights", link, done: false }, ...t.bookings.slice(1)];
  return { ...t, sel: index, bookings };
}
