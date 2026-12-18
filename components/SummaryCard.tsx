import type { Trip } from "@/lib/types";
import { addDays, parseLocalDate } from "@/lib/dates";
import { estimateTotal, formatMoney, rooms } from "@/lib/money";

const fmt = (d: Date) => d.toLocaleDateString("en-SG", { day: "numeric", month: "short" });

export default function SummaryCard({ trip }: { trip: Trip }) {
  const d = parseLocalDate(trip.start);
  const r = rooms(trip.pax);
  const h = trip.hotels[trip.sel];
  const n = trip.bookings.length;
  const k = trip.bookings.filter((b) => b.done).length;
  return (
    <aside className="pass" aria-label="Trip summary">
      <div className="top">
        <b data-testid="sum-dest">{trip.dest || "—"}</b>
        <span>2 nights</span>
      </div>
      <div className="grid">
        <div>
          <div className="k">Dates</div>
          <div className="v">{d ? `${fmt(d)} – ${fmt(addDays(d, 2))}` : "—"}</div>
        </div>
        <div>
          <div className="k">Travellers</div>
          <div className="v">{`${trip.pax} ${trip.pax == 1 ? "person" : "people"} · ${r} ${r > 1 ? "rooms" : "room"}`}</div>
        </div>
        <div className="span2">
          <div className="k">Hotel</div>
          <div className="v" data-testid="sum-hotel">{h ? h.name : "Not chosen yet"}</div>
        </div>
        <div>
          <div className="k">Est. cost, excl. flights</div>
          <div className="v" data-testid="sum-total">{formatMoney(estimateTotal(trip), trip.cur)}</div>
        </div>
        <div>
          <div className="k">Bookings done</div>
          <div className="v" data-testid="sum-book">{k} / {n}</div>
          <div className="meter" role="progressbar" aria-label="Bookings done" aria-valuemin={0} aria-valuemax={n} aria-valuenow={k}>
            <i style={{ width: `${n ? (k / n) * 100 : 0}%` }} />
          </div>
        </div>
      </div>
      <div className="cut" />
      <div className="foot">{trip.summary || "Enter a destination to start."}</div>
    </aside>
  );
}
