# 3-day holiday planner

Type a destination and trip details. Claude searches the web for real hotels and prices, compares them, builds a 3-day itinerary with restaurants, and lists what to book. Everything you edit is saved in your browser.

Built from [HANDOVER.md](HANDOVER.md) and the prototype in `prototype/holiday-planner.html`.

## Run it locally

1. Install Node.js 20 or later.
2. `npm install`
3. Copy `.env.example` to `.env.local` and put your Anthropic API key in `ANTHROPIC_API_KEY` (from https://console.anthropic.com). `.env.local` is git-ignored; never commit it.
4. `npm run dev` and open http://localhost:3000

A plan takes about 30–60 seconds because Claude searches the web first.

## Put it online (Vercel)

Import the repo in Vercel and add these environment variables in Project Settings → Environment Variables:
- `ANTHROPIC_API_KEY`: your key
- `APP_ACCESS_CODE`: a code you choose. The site asks for it before planning, so strangers with the link can't use your API credits.

## How it works

- `app/api/plan/route.ts` checks the form, then `lib/planner.ts` calls the Anthropic Messages API (model `claude-sonnet-5-5`, change with `CLAUDE_MODEL`) with the web search tool. The key stays on the server.
- `lib/parsePlan.ts` pulls the JSON out of the answer and checks it: safe numbers, rating capped at 5, at most 8 hotels, exactly 3 days, at most 4 restaurants a day, `https://` links only. It retries once if the JSON is bad.
- All AI and web text is shown as plain text (no `dangerouslySetInnerHTML`).
- `lib/storage.ts` saves to `localStorage`; swap it for SQLite or Supabase later.

## Cost

Each plan is one or two Claude API calls plus up to 6 web searches, billed to your Anthropic account. Check current prices at https://www.anthropic.com/pricing.

## Tests

- `npm test` – unit tests for parsing, cost maths, bookings, copy text and form checks
- `npm run test:e2e` – Playwright end-to-end run with a mocked `/api/plan`, on desktop and at 360 px in dark mode. If Playwright can't download its browser, point it at Chrome: `PW_CHROME=/path/to/chrome npm run test:e2e`
- `npm run build && npm run check:bundle` – confirms no API key or SDK reaches the browser bundle
