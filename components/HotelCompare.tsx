import type { Trip } from "@/lib/types";
import { formatMoney } from "@/lib/money";
import { hotelBookUrl, safeUrl } from "@/lib/links";

type Props = { trip: Trip; onSelect: (i: number) => void; onSort: (s: Trip["sort"]) => void };

export default function HotelCompare({ trip, onSelect, onSort }: Props) {
  const hs = trip.hotels;
  const idx = hs
    .map((_, i) => i)
    .sort((a, b) => (trip.sort === "rating" ? hs[b].rating - hs[a].rating : hs[a].price - hs[b].price));
  const max = Math.max(...hs.map((h) => h.price || 0), 1);
  const min = Math.min(...hs.map((h) => h.price || 0));
  const sources = trip.sources.filter((s) => safeUrl(s.url)).slice(0, 6);

  return (
    <section className="band" id="hotels">
      <div className="wrap">
        <div className="head">
          <div>
            <h2>Hotels compared</h2>
            <p>Price per room per night. Green is the cheapest. Pick one to add it to your bookings.</p>
          </div>
          <div className="seg" role="group" aria-label="Sort hotels">
            <button type="button" aria-pressed={trip.sort === "price"} onClick={() => onSort("price")}>Cheapest</button>
            <button type="button" aria-pressed={trip.sort === "rating"} onClick={() => onSort("rating")}>Top rated</button>
          </div>
        </div>
        {trip.isSample && (
          <p className="small sampleNote">Sample plan for Kyoto with example prices. Enter your own destination above and press Plan my trip.</p>
        )}
        <div data-testid="hotel-list">
          {idx.map((i) => {
            const h = hs[i];
            const on = i === trip.sel;
            const over = trip.budget > 0 && h.price > trip.budget;
            return (
              <div className={`hrow${on ? " sel" : ""}`} key={i} data-testid="hotel-row">
                <div>
                  <b>{h.name}</b>
                  <div className="meta">
                    {h.area}{h.area ? " · " : ""}★ {h.rating || "–"} / 5
                    {over && <span className="over"> · over budget</span>}
                  </div>
                  {h.highlights && <p>{h.highlights}</p>}
                </div>
                <div className={`bar${h.price === min ? " cheap" : ""}`}>
                  <i style={{ width: `${Math.max(18, (h.price / max) * 100)}%` }} />
                  <span>{formatMoney(h.price, trip.cur)} / night</span>
                </div>
                <div className="hact">
                  <button type="button" className={on ? "on" : ""} aria-pressed={on} onClick={() => onSelect(i)}>
                    {on ? "Selected" : "Select"}
                  </button>
                  <a href={hotelBookUrl(h, trip.dest)} target="_blank" rel="noopener noreferrer">Book ↗</a>
                </div>
              </div>
            );
          })}
        </div>
        {sources.length > 0 && (
          <p className="small">
            Sources:{" "}
            {sources.map((s, i) => (
              <span key={s.url}>
                {i > 0 && " · "}
                <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title || s.url}</a>
              </span>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
