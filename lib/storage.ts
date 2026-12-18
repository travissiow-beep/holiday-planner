import type { Trip } from "./types";

/**
 * Small storage wrapper so this can move to SQLite or Supabase later.
 * v1 uses localStorage in the browser.
 */
export interface TripStore {
  load(): Trip | null;
  save(trip: Trip): boolean;
}

const KEY = "holiday-planner-v1";

export function isTrip(v: unknown): v is Trip {
  const t = v as Trip;
  return !!t && typeof t === "object" && Array.isArray(t.hotels) && Array.isArray(t.days) && Array.isArray(t.bookings);
}

export const localTripStore: TripStore = {
  load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      return isTrip(v) ? v : null;
    } catch {
      return null;
    }
  },
  save(trip) {
    try {
      localStorage.setItem(KEY, JSON.stringify(trip));
      return true;
    } catch {
      return false;
    }
  },
};
