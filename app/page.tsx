"use client";
import { useEffect, useRef, useState } from "react";
import type { Trip, TripRequest } from "@/lib/types";
import { sampleTrip } from "@/lib/sample";
import { localTripStore } from "@/lib/storage";
import { selectHotel } from "@/lib/bookings";
import { itineraryText } from "@/lib/copyText";
import TripForm from "@/components/TripForm";
import SummaryCard from "@/components/SummaryCard";
import HotelCompare from "@/components/HotelCompare";
import DayCard from "@/components/DayCard";
import Bookings from "@/components/Bookings";
import Notes from "@/components/Notes";

const toRequest = (t: Trip): TripRequest => ({
  dest: t.isSample ? "" : t.dest,
  from: t.from,
  start: t.start,
  pax: t.pax,
  budget: t.budget,
  cur: t.cur,
  pace: t.pace,
  interests: t.interests,
});

export default function Home() {
  const [trip, setTrip] = useState<Trip>(() => sampleTrip("")); // real dates are set after mount, avoiding a server/browser mismatch
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [saved, setSaved] = useState("Saved in this browser.");
  const [copyLabel, setCopyLabel] = useState("Copy itinerary");
  const [formKey, setFormKey] = useState(0);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the saved trip after mount (localStorage is browser-only).
  useEffect(() => {
    const stored = localTripStore.load();
    setTrip(stored && !stored.isSample ? stored : sampleTrip());
    const c = localStorage.getItem("holiday-planner-code") || "";
    setCode(c);
    if (c) setNeedCode(true);
    setFormKey((k) => k + 1);
    setLoaded(true);
  }, []);

  // Save shortly after each change.
  useEffect(() => {
    if (!loaded) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setSaved(localTripStore.save(trip) ? "Saved in this browser." : "Could not save in this browser; copy your notes somewhere safe.");
    }, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [trip, loaded]);

  const update = (patch: Partial<Trip> | ((t: Trip) => Trip)) =>
    setTrip((t) => (typeof patch === "function" ? patch(t) : { ...t, ...patch }));

  async function plan(req: TripRequest) {
    setBusy(true);
    let sec = 0;
    setStatus("Searching hotels and building your itinerary…");
    const tick = setInterval(() => setStatus(`Searching hotels and building your itinerary… ${++sec}s`), 1000);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-access-code": code },
        body: JSON.stringify(req),
      });
      let data: { trip?: Trip; error?: string; code?: string } = {};
      try {
        data = await res.json();
      } catch {
        /* non-JSON error page */
      }
      if (!res.ok || !data.trip) {
        if (res.status === 401 && data.code === "access") {
          setNeedCode(true);
          throw new Error("This site needs an access code. Type it in the box and press Plan my trip again.");
        }
        if (res.status === 429 || data.code === "rate_limited") throw new Error("Claude is busy right now. Try again in a minute.");
        throw new Error(data.error || "Something went wrong. Please try again.");
      }
      const next: Trip = { ...data.trip, notes: trip.notes };
      setTrip(next);
      setStatus("Done. Hotel picked within budget; change it below.");
      document.getElementById("hotels")?.scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      setStatus(e instanceof TypeError ? "Couldn't reach the server. Check your connection and try again." : (e as Error).message);
    } finally {
      clearInterval(tick);
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(itineraryText(trip));
      setCopyLabel("Copied ✓");
    } catch {
      setCopyLabel("Copy blocked");
    }
    setTimeout(() => setCopyLabel("Copy itinerary"), 1800);
  }

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <div>
            <h1>Plan a 3-day holiday</h1>
            <p className="lead">
              Type where you want to go. Claude searches hotels, compares prices, drafts a day-by-day itinerary and lines up everything you need to book.
            </p>
            {needCode && (
              <label className="codeBox">
                Access code
                <input
                  type="password"
                  autoComplete="current-password"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    try {
                      localStorage.setItem("holiday-planner-code", e.target.value);
                    } catch {}
                  }}
                />
              </label>
            )}
            <TripForm key={formKey} initial={toRequest(trip)} busy={busy} status={status} onPlan={plan} onError={setStatus} />
          </div>
          <SummaryCard trip={trip} />
        </div>
      </header>

      <HotelCompare
        trip={trip}
        onSelect={(i) => update((t) => selectHotel(t, i))}
        onSort={(sort) => update({ sort })}
      />

      <section className="band alt" id="itinerary">
        <div className="wrap">
          <div className="head">
            <div>
              <h2>Your 3-day itinerary</h2>
              <p>Click any line to edit it. Costs are per person in your currency.</p>
            </div>
            <button type="button" className="btn" onClick={copy}>{copyLabel}</button>
          </div>
          <div className="days">
            {trip.days.map((d, i) => (
              <DayCard
                key={i}
                day={d}
                index={i}
                start={trip.start}
                cur={trip.cur}
                dest={trip.dest}
                onChange={(nd) => update((t) => ({ ...t, days: t.days.map((x, j) => (j === i ? nd : x)) }))}
              />
            ))}
          </div>
          {trip.tips.length > 0 && (
            <div className="tips">
              {trip.tips.map((x, i) => (
                <div key={i}>{x}</div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="band" id="bookings">
        <div className="wrap two">
          <Bookings list={trip.bookings} onChange={(bookings) => update({ bookings })} />
          <Notes
            value={trip.notes}
            saved={saved}
            onChange={(notes) => {
              setSaved("Saving…");
              update({ notes });
            }}
          />
        </div>
      </section>

      <footer className="band alt">
        <div className="wrap small">Prices and opening hours change often; check them on the booking site before you pay.</div>
      </footer>
    </>
  );
}
