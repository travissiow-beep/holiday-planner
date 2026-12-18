import { expect, test } from "@playwright/test";
import { parsePlan } from "../lib/parsePlan";
import type { TripRequest } from "../lib/types";

const req: TripRequest = { dest: "Penang", from: "Singapore", start: "2027-02-01", pax: 3, budget: 200, cur: "MYR", pace: "Balanced", interests: "food" };
const rest = (meal: string, name: string, reserve = false) => ({ meal, name, cuisine: "Local", price: "$$", note: "Try it", reserve, url: "" });
const mockTrip = parsePlan(
  {
    destination: "Penang",
    summary: "Street food and heritage lanes.",
    hotels: [
      { name: "Cheap Inn", area: "George Town", rating: 4.0, price: 90, highlights: "Basic" },
      { name: "Mid Hotel", area: "George Town", rating: 4.5, price: 180, highlights: "Pool" },
      { name: "Fancy Resort", area: "Batu Ferringhi", rating: 4.9, price: 450, highlights: "Beach" },
      { name: "Boutique", area: "Armenian St", rating: 4.4, price: 210, highlights: "Heritage" },
      { name: "Hostel", area: "Chulia St", rating: 3.9, price: 50, highlights: "Cheap" },
    ],
    days: [1, 2, 3].map((n) => ({
      title: `Day theme ${n}`,
      items: [
        { time: "09:00", activity: `Morning walk ${n}`, estCost: 0 },
        { time: "12:00", activity: `Lunch: Lunch Place ${n}`, estCost: 20 },
        { time: "19:00", activity: `Dinner: Dinner Place ${n}`, estCost: 40 },
      ],
      restaurants: [rest("Lunch", `Lunch Place ${n}`), rest("Dinner", `Dinner Place ${n}`, true)],
    })),
    tips: ["Carry cash."],
    sources: [{ title: "Source A", url: "https://example.com/a" }],
  },
  req,
);

test("plan a trip with a mocked API, edit, and keep changes after reload", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.route("**/api/plan", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.dest).toBe("Penang");
    await route.fulfill({ json: { trip: mockTrip } });
  });

  await page.goto("/");
  await expect(page.getByText("Sample plan for Kyoto")).toBeVisible();

  await page.getByLabel("Destination").fill("Penang");
  await page.getByLabel("Travellers").selectOption("3");
  await page.getByLabel("Hotel budget / night").fill("200");
  await page.getByLabel("Currency").selectOption("MYR");
  await page.getByRole("button", { name: "Plan my trip" }).click();

  await expect(page.getByRole("status")).toContainText("Done");
  await expect(page.getByTestId("hotel-row")).toHaveCount(5);
  await expect(page.getByTestId("day")).toHaveCount(3);
  await expect(page.getByText("Sample plan for Kyoto")).toBeHidden();
  // Highest-rated within budget 200 is Mid Hotel (4.5)
  await expect(page.getByTestId("sum-hotel")).toHaveText("Mid Hotel");
  // 180 × 2 nights × 2 rooms + (60 × 3 days) × 3 people = 720 + 540 = 1260
  await expect(page.getByTestId("sum-total")).toContainText("1,260");
  await expect(page.getByText("over budget")).toHaveCount(2);

  // Select a different hotel: summary + booking update
  await page.getByTestId("hotel-row").filter({ hasText: "Boutique" }).getByRole("button", { name: "Select" }).click();
  await expect(page.getByTestId("sum-hotel")).toHaveText("Boutique");
  await expect(page.getByTestId("bookings")).toContainText("Boutique");

  // Edit itinerary, remove a restaurant, tick a booking, write notes
  const day1 = page.getByTestId("day").first();
  await day1.getByLabel("Day 1 title").fill("My custom day");
  await day1.getByLabel("Remove Lunch Place 1").click();
  await page.getByTestId("bookings").getByRole("button", { name: "To book" }).first().click();
  await page.getByLabel("Trip notes").fill("Passport expires 2030");
  await expect(page.getByText("Saved in this browser.")).toBeVisible();
  await page.waitForTimeout(500);

  await page.reload();
  await expect(page.getByLabel("Day 1 title")).toHaveValue("My custom day");
  await expect(page.getByText("Lunch Place 1", { exact: true })).toHaveCount(0);
  await expect(page.getByTestId("sum-book")).toContainText("1 /");
  await expect(page.getByLabel("Trip notes")).toHaveValue("Passport expires 2030");
  await expect(page.getByTestId("sum-hotel")).toHaveText("Boutique");

  // Copy itinerary includes restaurants and notes
  await page.getByRole("button", { name: "Copy itinerary" }).click();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain("Where to eat:");
  expect(clip).toContain("Dinner Place 1");
  expect(clip).toContain("Passport expires 2030");

  // No horizontal scrolling (360 px check)
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("shows a friendly error when the API fails", async ({ page }) => {
  await page.route("**/api/plan", (route) =>
    route.fulfill({ status: 502, json: { error: "The plan came back incomplete. Please try again.", code: "bad_output" } }),
  );
  await page.goto("/");
  await page.getByLabel("Destination").fill("Nowhere");
  await page.getByRole("button", { name: "Plan my trip" }).click();
  await expect(page.getByRole("status")).toContainText("incomplete");
  await expect(page.getByRole("button", { name: "Plan my trip" })).toBeEnabled();

  await page.unroute("**/api/plan");
  await page.route("**/api/plan", (route) => route.fulfill({ status: 429, json: { error: "x", code: "rate_limited" } }));
  await page.getByRole("button", { name: "Plan my trip" }).click();
  await expect(page.getByRole("status")).toContainText("busy");
});

test("asks for an access code when the server needs one", async ({ page }) => {
  let sent = "";
  await page.route("**/api/plan", (route) => {
    sent = route.request().headers()["x-access-code"] || "";
    return sent === "secret"
      ? route.fulfill({ json: { trip: mockTrip } })
      : route.fulfill({ status: 401, json: { error: "x", code: "access" } });
  });
  await page.goto("/");
  await page.getByLabel("Destination").fill("Penang");
  await page.getByRole("button", { name: "Plan my trip" }).click();
  await expect(page.getByRole("status")).toContainText("access code");
  await page.getByLabel("Access code").fill("secret");
  await page.getByRole("button", { name: "Plan my trip" }).click();
  await expect(page.getByRole("status")).toContainText("Done");
});
