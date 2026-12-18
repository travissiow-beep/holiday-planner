export type Pace = "Relaxed" | "Balanced" | "Packed";

export type Hotel = {
  name: string;
  area: string;
  rating: number;
  price: number;
  highlights: string;
  url: string;
};

export type Item = { time: string; activity: string; estCost: number }; // estCost is per person

export type Restaurant = {
  meal: string;
  name: string;
  cuisine: string;
  price: string;
  note: string;
  reserve: boolean;
  url: string;
};

export type Day = { title: string; items: Item[]; restaurants: Restaurant[] };

export type Booking = { id: string; what: string; kind: string; link: string; done: boolean };

export type Source = { title: string; url: string };

export type Trip = {
  id: string;
  dest: string;
  from: string;
  start: string; // YYYY-MM-DD, treated as a local date
  pax: number;
  budget: number;
  cur: string;
  pace: Pace;
  interests: string;
  summary: string;
  hotels: Hotel[];
  sel: number; // index of the selected hotel
  days: Day[]; // always 3
  tips: string[];
  sources: Source[];
  bookings: Booking[];
  notes: string;
  sort: "price" | "rating";
  isSample?: boolean;
};

/** What the user enters in the trip form. */
export type TripRequest = {
  dest: string;
  from: string;
  start: string;
  pax: number;
  budget: number;
  cur: string;
  pace: Pace;
  interests: string;
};

export const CURRENCIES = ["SGD", "USD", "EUR", "GBP", "AUD", "JPY", "MYR", "THB"] as const;
export const PACES: Pace[] = ["Relaxed", "Balanced", "Packed"];
