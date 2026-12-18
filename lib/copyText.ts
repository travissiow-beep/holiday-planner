import type { Trip } from "./types";
import { formatMoney } from "./money";

export function itineraryText(t: Trip): string {
  const m = (n: number) => formatMoney(n, t.cur);
  const h = t.hotels[t.sel];
  const head = `${t.dest} – 3-day plan\nHotel: ${h ? `${h.name} (${m(h.price)}/night)` : "tbc"}\n\n`;
  const days = t.days
    .map((d, i) => {
      const items = d.items.map((it) => `  ${it.time}  ${it.activity}${Number(it.estCost) ? " – " + m(it.estCost) : ""}`).join("\n");
      const eat = d.restaurants.length
        ? "\n  Where to eat:\n" +
          d.restaurants
            .map((r) => `   - ${r.meal}: ${r.name} (${r.cuisine}${r.price ? ", " + r.price : ""})${r.note ? " – " + r.note : ""}`)
            .join("\n")
        : "";
      return `Day ${i + 1}: ${d.title}\n${items}${eat}`;
    })
    .join("\n\n");
  const notes = t.notes ? `\n\nNotes:\n${t.notes}` : "";
  return head + days + notes;
}
