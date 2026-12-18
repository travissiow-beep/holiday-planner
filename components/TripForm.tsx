"use client";
import { useState } from "react";
import { CURRENCIES, PACES, type TripRequest } from "@/lib/types";

type Props = {
  initial: TripRequest;
  busy: boolean;
  status: string;
  onPlan: (req: TripRequest) => void;
  onError: (msg: string) => void;
};

export default function TripForm({ initial, busy, status, onPlan, onError }: Props) {
  const [f, setF] = useState<TripRequest>(initial);
  const set = <K extends keyof TripRequest>(k: K, v: TripRequest[K]) => setF((x) => ({ ...x, [k]: v }));

  return (
    <form
      className="form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.dest.trim()) {
          onError("Type a destination first.");
          (document.getElementById("dest") as HTMLInputElement | null)?.focus();
          return;
        }
        onPlan({ ...f, dest: f.dest.trim(), from: f.from.trim() || "Singapore", interests: f.interests.trim() });
      }}
    >
      <label className="dest">
        Destination
        <input id="dest" placeholder="e.g. Kyoto, Bali, Melbourne" autoComplete="off" value={f.dest} onChange={(e) => set("dest", e.target.value)} />
      </label>
      <label>
        Flying from
        <input value={f.from} onChange={(e) => set("from", e.target.value)} />
      </label>
      <label>
        Start date
        <input type="date" value={f.start} onChange={(e) => set("start", e.target.value)} />
      </label>
      <label>
        Travellers
        <select value={f.pax} onChange={(e) => set("pax", Number(e.target.value))}>
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Hotel budget / night
        <input type="number" min={0} step={10} value={f.budget} onChange={(e) => set("budget", Number(e.target.value) || 0)} />
      </label>
      <label>
        Currency
        <select value={f.cur} onChange={(e) => set("cur", e.target.value)}>
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Pace
        <select value={f.pace} onChange={(e) => set("pace", e.target.value as TripRequest["pace"])}>
          {PACES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        Interests
        <input placeholder="food, temples, shopping" value={f.interests} onChange={(e) => set("interests", e.target.value)} />
      </label>
      <div className="go">
        <button type="submit" disabled={busy}>{busy ? "Planning…" : "Plan my trip"}</button>
        <span className="status" role="status" aria-live="polite">{status}</span>
      </div>
    </form>
  );
}
