import type { Restaurant, Trip } from "./types";
import { makeBookings } from "./bookings";
import { defaultStart } from "./dates";

const r = (meal: string, name: string, cuisine: string, price: string, note: string, reserve = false): Restaurant => ({
  meal, name, cuisine, price, note, reserve, url: "",
});

/** Sample Kyoto plan shown before the first search. Prices are examples only. */
export function sampleTrip(start = defaultStart()): Trip {
  const base = {
    id: "sample",
    dest: "Kyoto",
    from: "Singapore",
    start,
    pax: 2,
    budget: 250,
    cur: "SGD",
    pace: "Balanced" as const,
    interests: "food, culture, views",
    isSample: true,
    summary: "Temples, gardens and food streets, split into east, west and a light last morning.",
    hotels: [
      { name: "Hotel The Celestine Kyoto Gion", area: "Gion", rating: 4.6, price: 380, highlights: "Steps from Yasaka Shrine, large public bath", url: "" },
      { name: "Mitsui Garden Hotel Kyoto Sanjo", area: "Downtown", rating: 4.3, price: 210, highlights: "Central, near Nishiki Market and subway", url: "" },
      { name: "Sotetsu Fresa Inn Kyoto-Shijokarasuma", area: "Shijo-Karasuma", rating: 4.1, price: 130, highlights: "Simple and good value, by two subway lines", url: "" },
      { name: "The Thousand Kyoto", area: "Kyoto Station", rating: 4.6, price: 420, highlights: "Calm design hotel, easy airport transfers", url: "" },
      { name: "Piece Hostel Sanjo", area: "Downtown", rating: 4.4, price: 75, highlights: "Private rooms in a stylish hostel", url: "" },
    ],
    sel: 1,
    days: [
      {
        title: "Eastern Kyoto & Gion",
        items: [
          { time: "07:30", activity: "Fushimi Inari torii gates, early before crowds", estCost: 0 },
          { time: "11:30", activity: "Lunch grazing at Nishiki Market", estCost: 25 },
          { time: "14:00", activity: "Kiyomizu-dera temple", estCost: 5 },
          { time: "16:00", activity: "Sannenzaka & Ninenzaka lanes", estCost: 0 },
          { time: "19:00", activity: "Dinner: Gyukatsu Kyoto Katsugyu", estCost: 25 },
        ],
        restaurants: [
          r("Breakfast", "Inoda Coffee Honten", "Kyoto coffee house", "$$", "Classic Kyoto breakfast set since 1940"),
          r("Lunch", "Nishiki Market", "Street food stalls", "$", "Graze on skewers, tamagoyaki and pickles"),
          r("Dinner", "Gyukatsu Kyoto Katsugyu", "Beef cutlet", "$$", "Crisp beef katsu; expect a short queue"),
        ],
      },
      {
        title: "Arashiyama & the Golden Pavilion",
        items: [
          { time: "08:00", activity: "Arashiyama bamboo grove", estCost: 0 },
          { time: "09:30", activity: "Tenryu-ji garden", estCost: 6 },
          { time: "12:30", activity: "Lunch: Shoraian tofu kaiseki", estCost: 45 },
          { time: "15:00", activity: "Kinkaku-ji", estCost: 5 },
          { time: "19:00", activity: "Dinner: Menbakaichidai fire ramen", estCost: 20 },
        ],
        restaurants: [
          r("Coffee", "% Arabica Kyoto Arashiyama", "Specialty coffee", "$", "Latte with river views"),
          r("Lunch", "Shoraian", "Tofu kaiseki", "$$$", "Hillside tofu courses; reserve ahead", true),
          r("Dinner", "Menbakaichidai", "Ramen", "$", "Fun flaming green-onion ramen"),
        ],
      },
      {
        title: "Temples & going home",
        items: [
          { time: "08:30", activity: "Nanzen-ji and the Philosopher's Path", estCost: 6 },
          { time: "12:00", activity: "Lunch: Omen Ginkakuji udon", estCost: 20 },
          { time: "14:00", activity: "Kyoto Station shopping", estCost: 30 },
          { time: "16:00", activity: "Early dinner: Kyoto Ramen Koji", estCost: 15 },
          { time: "17:00", activity: "Haruka express to Kansai Airport", estCost: 25 },
        ],
        restaurants: [
          r("Lunch", "Omen Ginkakuji", "Udon", "$$", "Signature dipping udon by the Philosopher's Path"),
          r("Early dinner", "Kyoto Ramen Koji", "Ramen food court", "$", "Eight ramen shops inside Kyoto Station"),
        ],
      },
    ],
    tips: ["Buy an ICOCA card for buses and trains.", "Many temples close by 17:00; start early.", "Book popular dinners a few days ahead."],
    sources: [],
    notes: "",
    sort: "price" as const,
  };
  return { ...base, bookings: makeBookings(base) };
}
