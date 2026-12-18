import type { Trip } from "./types";

export const rooms = (pax: number) => Math.ceil((Number(pax) || 1) / 2);

/** Sum of activity costs per person across all days. */
export function activityCostPerPerson(trip: Pick<Trip, "days">): number {
  return trip.days.reduce((a, d) => a + dayCost(d.items), 0);
}

export function dayCost(items: { estCost: number }[]): number {
  return items.reduce((a, i) => a + (Number(i.estCost) || 0), 0);
}

/**
 * Estimated cost, excluding flights:
 * hotel price × 2 nights × rooms + (activity costs per person × travellers)
 */
export function estimateTotal(trip: Pick<Trip, "days" | "hotels" | "sel" | "pax">): number {
  const h = trip.hotels[trip.sel];
  const hotel = h ? (Number(h.price) || 0) * 2 * rooms(trip.pax) : 0;
  return hotel + activityCostPerPerson(trip) * (Number(trip.pax) || 0);
}

export function formatMoney(n: number, cur: string): string {
  try {
    return new Intl.NumberFormat("en-SG", {
      style: "currency",
      currency: cur,
      maximumFractionDigits: 0,
    }).format(Number(n) || 0);
  } catch {
    return `${cur} ${Math.round(Number(n) || 0)}`;
  }
}
