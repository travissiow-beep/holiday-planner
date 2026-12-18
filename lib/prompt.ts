import type { TripRequest } from "./types";

export function buildPrompt(f: TripRequest): string {
  return `You are a travel planning assistant. Plan a 3-day, 2-night holiday.
Destination: ${f.dest}
Travelling from: ${f.from}
Start date: ${f.start}
Travellers: ${f.pax}
Hotel budget: about ${f.budget} ${f.cur} per room per night
Pace: ${f.pace}
Interests: ${f.interests || "general sightseeing"}
Search the web for current hotel prices and real hotels in good areas for a short stay.
Return ONLY JSON with this shape:
{"destination":"clean place name","summary":"one sentence describing the plan",
 "hotels":[{"name":"","area":"neighbourhood","rating":4.5,"price":0,"highlights":"under 12 words","url":"https booking or official page, or empty"}],
 "days":[{"title":"short theme","items":[{"time":"09:00","activity":"what and where, under 10 words","estCost":0}],
   "restaurants":[{"meal":"Breakfast|Lunch|Dinner|Coffee","name":"real restaurant name","cuisine":"","price":"$ to $$$$","note":"why go / what to order, under 12 words","reserve":false,"url":"https page or empty"}]}],
 "tips":["short practical tip"],
 "sources":[{"title":"","url":""}]}
Rules: exactly 5 hotels across price levels around the budget; price is a number in ${f.cur} per room per night; rating out of 5.
Exactly 3 days with 4-6 items each, sensible travel order, day 1 starts after arrival and day 3 ends with departure.
Each day has 2-3 recommended restaurants (real, currently open, well reviewed, near that day's sights, matching the budget level),
and the lunch and dinner items in the schedule name those restaurants, e.g. "Dinner: <name>". Set reserve true where a booking is advised.
estCost is a number in ${f.cur} per person (0 if free). 3-5 tips.`;
}
