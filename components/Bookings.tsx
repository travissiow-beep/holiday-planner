"use client";
import { useState } from "react";
import type { Booking } from "@/lib/types";
import { safeUrl } from "@/lib/links";
import { uid } from "@/lib/id";

type Props = { list: Booking[]; onChange: (list: Booking[]) => void };

export default function Bookings({ list, onChange }: Props) {
  const [what, setWhat] = useState("");
  const [link, setLink] = useState("");
  return (
    <div>
      <div className="head">
        <div>
          <h2>Bookings</h2>
          <p>Open each booking site, book, then tick it off.</p>
        </div>
      </div>
      <div data-testid="bookings">
        {list.map((b, i) => (
          <div className="bk" key={b.id + i}>
            <div>
              <div className="w">{b.what}</div>
              <div className="kind">{b.kind}</div>
            </div>
            {safeUrl(b.link) ? (
              <a href={b.link} target="_blank" rel="noopener noreferrer">Open site ↗</a>
            ) : (
              <span />
            )}
            <button
              type="button"
              className={`st${b.done ? " done" : ""}`}
              aria-pressed={b.done}
              onClick={() => onChange(list.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
            >
              {b.done ? "✓ Booked" : "To book"}
            </button>
          </div>
        ))}
      </div>
      <form
        className="addBk"
        onSubmit={(e) => {
          e.preventDefault();
          const w = what.trim();
          if (!w) return;
          let l = link.trim();
          if (l && !/^https?:\/\//i.test(l)) l = "https://" + l;
          l = l.replace(/^http:/i, "https:");
          onChange([...list, { id: uid(), what: w, kind: "Added by you", link: l, done: false }]);
          setWhat("");
          setLink("");
        }}
      >
        <input placeholder="Add a booking, e.g. airport transfer" aria-label="Booking name" value={what} onChange={(e) => setWhat(e.target.value)} />
        <input placeholder="Link (optional)" aria-label="Booking link" value={link} onChange={(e) => setLink(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <p className="bkNote">This app doesn&apos;t pay or reserve anything itself. It only links to booking sites.</p>
    </div>
  );
}
