import type { Hotel, Restaurant } from "./types";

/** Keep a URL only if it starts with https://. */
export const safeUrl = (u: unknown): string =>
  /^https:\/\//i.test(String(u ?? "")) ? String(u) : "";

export const hotelBookUrl = (h: Hotel, dest: string) =>
  safeUrl(h.url) ||
  "https://www.booking.com/searchresults.html?ss=" + encodeURIComponent(`${h.name} ${dest}`);

export const mapUrl = (r: Pick<Restaurant, "name" | "url">, dest: string) =>
  safeUrl(r.url) ||
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${r.name} ${dest}`);

export const flightUrl = (from: string, dest: string, start: string) =>
  "https://www.google.com/travel/flights?q=" +
  encodeURIComponent(`flights from ${from} to ${dest} on ${start}`);
