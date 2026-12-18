# Handover: 3-Day Holiday Planner app

## 1. What this is

A personal-assistant app for planning a **3-day / 2-night holiday**. The user types a destination and trip details. The app then:

1. Searches for hotels and compares their prices
2. Builds a day-by-day itinerary with recommended restaurants
3. Lets the user edit the itinerary and their own trip notes
4. Tracks bookings (flights, hotel, restaurants, activities, insurance) with links to booking sites

A working single-page prototype exists: `prototype/holiday-planner.html`, attached with this file. It runs inside claude.ai, where it uses the built-in `claude.use("sample")` call to reach Claude. **In a standalone app, replace that call with a backend that calls the Anthropic API** (see section 5).

Owner context: the user is based in Singapore, so the defaults are SGD and departing from Singapore.

---

## 2. Goals for v1

- A form where the user can enter **any destination**, plus trip details
- An AI-generated plan that uses **live web search**, so hotels, prices and restaurants are real and current
- A dashboard with five parts: trip summary, hotel comparison, itinerary with restaurants, bookings checklist, notes
- Everything the user edits is saved
- Runs locally first (`npm run dev`); deployable later

### Not in v1
- Paying for or reserving anything inside the app. The app only links out to booking sites. Real booking would need partner APIs (see section 9).
- User accounts or multi-user sharing (optional for v2)

---

## 3. Features (based on the prototype)

### 3.1 Trip setup form
| Field | Type | Default |
|---|---|---|
| Destination | text (required) | empty |
| Flying from | text | `Singapore` |
| Start date | date | today + 14 days |
| Travellers | 1–6 | 2 |
| Hotel budget per room per night | number | 250 |
| Currency | SGD, USD, EUR, GBP, AUD, JPY, MYR, THB | SGD |
| Pace | Relaxed, Balanced, Packed | Balanced |
| Interests | free text | `food, culture, views` |

The **Plan my trip** button sends the request to the AI. While the plan is generating (30–60 s with web search), show elapsed time and disable the button. Show clear messages if the request is rate-limited or fails.

### 3.2 Trip summary card (shaped like a boarding pass)
- Destination, number of nights (fixed at 2), dates (start to start + 2 days)
- Travellers and rooms (`rooms = ceil(travellers / 2)`)
- Chosen hotel
- **Estimated cost, excluding flights** = `hotel price × 2 nights × rooms + (sum of activity costs per person × travellers)`
- Bookings done (x / y) with a progress bar
- A one-sentence plan summary from the AI

### 3.3 Hotel comparison
- 5 hotels at different price levels around the budget
- Each row shows: name, area, rating out of 5, highlights, and a price bar scaled to the most expensive hotel. The cheapest bar is green. Rows above budget are labelled "over budget".
- Sort by **Cheapest** or **Top rated**
- **Select** marks the hotel as chosen and updates the hotel booking. Auto-select the highest-rated hotel that's within budget.
- **Book ↗** opens the hotel's own URL if there is one. Otherwise it opens a Booking.com search: `https://www.booking.com/searchresults.html?ss=<name + destination>`
- Show the web sources the AI used, as links

### 3.4 Itinerary (3 day cards)
- Each day: date label, an editable title, and a list of items `{time, activity, estCost}`, all editable inline
- Add or remove items; each day shows its total cost per person
- **Where to eat** block for each day: 2–3 restaurants `{meal, name, cuisine, price ($–$$$$), note, reserve, url}`, each with a map link (`https://www.google.com/maps/search/?api=1&query=<name + destination>`) and a remove button
- The lunch and dinner items in the schedule name the recommended restaurant, e.g. "Dinner: <name>"
- 3–5 practical tips under the day cards
- **Copy itinerary** copies a plain-text version to the clipboard, including restaurants and notes

### 3.5 Bookings checklist
Created automatically after each plan:
- Flights: `Flights <from> → <destination>`, linked to a Google Flights search
- Hotel: the selected hotel, labelled "2 nights"
- Up to 3 paid activities (cost ≥ 20, and the activity sounds like a ticket, tour, museum, pass and so on)
- Restaurants: every dinner, any place marked `reserve: true`, and any place priced $$$ or above
- Travel insurance

Each row has an **Open site ↗** link and a **To book / ✓ Booked** toggle. The user can add their own bookings (name and optional link).

### 3.6 Trip notes
A free-text area that saves as the user types.

---

## 4. Data model

```ts
type Trip = {
  id: string;
  dest: string; from: string; start: string; // start is YYYY-MM-DD, treated as a local date
  pax: number; budget: number; cur: string;
  pace: "Relaxed" | "Balanced" | "Packed";
  interests: string;
  summary: string;
  hotels: Hotel[];
  sel: number;                 // index of the selected hotel
  days: Day[];                 // always 3
  tips: string[];
  sources: { title: string; url: string }[];
  bookings: Booking[];
  notes: string;
  sort: "price" | "rating";
  isSample?: boolean;
};
type Hotel = { name: string; area: string; rating: number; price: number; highlights: string; url: string };
type Day = { title: string; items: Item[]; restaurants: Restaurant[] };
type Item = { time: string; activity: string; estCost: number }; // estCost is per person
type Restaurant = { meal: string; name: string; cuisine: string; price: string; note: string; reserve: boolean; url: string };
type Booking = { id: string; what: string; kind: string; link: string; done: boolean };
```

---

## 5. AI integration

### 5.1 Architecture
- **Never put the API key in the browser.** Add a small backend route, for example `POST /api/plan`, that calls the Anthropic Messages API with the **web search tool** turned on.
- Model: use a current Claude model such as `claude-sonnet-5-5`. Check https://docs.claude.com for the latest model names and for the current web search tool type and settings.
- Store the key in `.env` as `ANTHROPIC_API_KEY` and add `.env` to `.gitignore`.

### 5.2 Prompt (as used in the prototype)
```
You are a travel planning assistant. Plan a 3-day, 2-night holiday.
Destination: {dest}
Travelling from: {from}
Start date: {start}
Travellers: {pax}
Hotel budget: about {budget} {cur} per room per night
Pace: {pace}
Interests: {interests}
Search the web for current hotel prices and real hotels in good areas for a short stay.
Return ONLY JSON with this shape:
{"destination":"clean place name","summary":"one sentence describing the plan",
 "hotels":[{"name":"","area":"neighbourhood","rating":4.5,"price":0,"highlights":"under 12 words","url":"https booking or official page, or empty"}],
 "days":[{"title":"short theme","items":[{"time":"09:00","activity":"what and where, under 10 words","estCost":0}],
   "restaurants":[{"meal":"Breakfast|Lunch|Dinner|Coffee","name":"real restaurant name","cuisine":"","price":"$ to $$$$","note":"why go / what to order, under 12 words","reserve":false,"url":"https page or empty"}]}],
 "tips":["short practical tip"],
 "sources":[{"title":"","url":""}]}
Rules: exactly 5 hotels across price levels around the budget; price is a number in {cur} per room per night; rating out of 5.
Exactly 3 days with 4-6 items each, sensible travel order, day 1 starts after arrival and day 3 ends with departure.
Each day has 2-3 recommended restaurants (real, currently open, well reviewed, near that day's sights, matching the budget level),
and the lunch and dinner items in the schedule name those restaurants, e.g. "Dinner: <name>". Set reserve true where a booking is advised.
estCost is a number in {cur} per person (0 if free). 3-5 tips.
```

### 5.3 Checking the response (keep all of this)
- Pull the JSON out of the model's text: take everything from the first `{` to the last `}`, then parse it. Retry once if parsing fails.
- Convert numbers safely: `parseFloat(String(v).replace(/[^\d.]/g, ""))`, falling back to 0
- Cap rating at 5. Limit to 8 hotels at most, exactly 3 days (add a "Free day" if any are missing) and 4 restaurants per day at most.
- Keep a URL only if it starts with `https://`
- **Always show AI and web text as plain text, never as HTML.** In React, normal rendering is fine; don't use `dangerouslySetInnerHTML`.
- Merge any web sources the API returns into `sources`

---

## 6. Suggested tech stack
- **Next.js (App Router) + TypeScript.** The API route keeps the key on the server.
- Styling: plain CSS or Tailwind
- Saving: start with `localStorage`, behind a small `storage.ts` so it can switch to SQLite (Prisma or Drizzle) or Supabase later
- Testing: Vitest for parsing and cost maths; Playwright for one end-to-end run with a mocked `/api/plan`

Suggested layout:
```
app/
  page.tsx                 # dashboard
  api/plan/route.ts        # calls Anthropic, checks and returns a Trip
components/
  TripForm.tsx  SummaryCard.tsx  HotelCompare.tsx
  DayCard.tsx   Restaurants.tsx  Bookings.tsx  Notes.tsx
lib/
  types.ts  prompt.ts  parsePlan.ts  bookings.ts  money.ts  storage.ts  sample.ts
prototype/holiday-planner.html
```

---

## 7. Design notes (carry over from the prototype)
- Colours: deep sea blue `#0a4a6e` for the header band, sunset orange `#ff7a45` accent, sand `#f4efe6` for alternate sections, green `#1f9d6b` for cheapest and booked
- Fonts: **Sora** for headings, **Inter** for body text
- Supports light and dark mode
- Works down to 360 px wide. Hotel rows and day cards stack into one column on narrow screens.
- Buttons and links at least 44 px tall; visible focus outline in the accent colour
- Shows a sample Kyoto plan before the first search, labelled as a sample

---

## 8. Acceptance checklist
- [ ] Entering any destination and pressing Plan returns 5 hotels, 3 days and 2–3 restaurants per day
- [ ] Prices use the chosen currency; the summary total matches the formula in 3.2
- [ ] Selecting a hotel updates the summary and the hotel booking (and resets it to "To book")
- [ ] Itinerary edits, removed restaurants, booking ticks and notes survive a page reload
- [ ] Copy itinerary includes restaurants and notes
- [ ] No API key reaches the browser bundle
- [ ] Bad or partial AI output shows a friendly error, not a crash
- [ ] Usable at 360 px wide and in dark mode

---

## 9. Ideas for v2
- **Real booking and live prices:** hotel partner APIs (Booking.com or Agoda affiliate programmes, Expedia Rapid, Amadeus for hotels and flights). Restaurant bookings through Google Places, TableCheck or Chope (popular in Singapore and Asia).
- **Map view** of hotels, sights and restaurants for each day (Leaflet or Mapbox)
- Regenerate one day, or swap one restaurant, without redoing the whole plan
- Choose the trip length (not fixed at 3 days)
- Flight budget field to include in the total
- Export to PDF or calendar (.ics); share a read-only link
- User accounts and saved trips

---

## 10. Starting prompt for Claude Code
> Read HANDOVER.md and prototype/holiday-planner.html. Build v1 as described: a Next.js + TypeScript app with a `/api/plan` route that calls the Anthropic API with web search. Match the prototype's features, data model and design. Start with `lib/types.ts`, `lib/parsePlan.ts` and their tests, then the UI. Ask me before adding any paid service.
