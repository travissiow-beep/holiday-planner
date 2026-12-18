import type { Day, Item } from "@/lib/types";
import { addDays, parseLocalDate } from "@/lib/dates";
import { dayCost, formatMoney } from "@/lib/money";
import Restaurants from "./Restaurants";

type Props = {
  day: Day;
  index: number;
  start: string;
  cur: string;
  dest: string;
  onChange: (d: Day) => void;
};

export default function DayCard({ day, index, start, cur, dest, onChange }: Props) {
  const d0 = parseLocalDate(start);
  const label = d0
    ? " · " + addDays(d0, index).toLocaleDateString("en-SG", { weekday: "short", day: "numeric", month: "short" })
    : "";
  const setItem = (i: number, patch: Partial<Item>) =>
    onChange({ ...day, items: day.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });

  return (
    <div className="day" data-testid="day">
      <div className="dn">Day {index + 1}{label}</div>
      <input className="title" value={day.title} aria-label={`Day ${index + 1} title`} onChange={(e) => onChange({ ...day, title: e.target.value })} />
      {day.items.map((it, i) => (
        <div className="it" key={i}>
          <input className="t" value={it.time} aria-label="Time" onChange={(e) => setItem(i, { time: e.target.value })} />
          <input value={it.activity} aria-label="Activity" onChange={(e) => setItem(i, { activity: e.target.value })} />
          <input
            className="c"
            type="number"
            min={0}
            value={it.estCost}
            aria-label="Cost per person"
            onChange={(e) => setItem(i, { estCost: Number(e.target.value) || 0 })}
          />
          <button type="button" className="x" aria-label="Remove activity" onClick={() => onChange({ ...day, items: day.items.filter((_, j) => j !== i) })}>×</button>
        </div>
      ))}
      <button type="button" className="addIt" onClick={() => onChange({ ...day, items: [...day.items, { time: "", activity: "", estCost: 0 }] })}>
        + Add activity
      </button>
      <div className="dayTot">{formatMoney(dayCost(day.items), cur)} per person</div>
      <Restaurants
        list={day.restaurants}
        dest={dest}
        onRemove={(i) => onChange({ ...day, restaurants: day.restaurants.filter((_, j) => j !== i) })}
      />
    </div>
  );
}
