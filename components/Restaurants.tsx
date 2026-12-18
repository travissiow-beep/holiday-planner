import type { Restaurant } from "@/lib/types";
import { mapUrl } from "@/lib/links";

type Props = { list: Restaurant[]; dest: string; onRemove: (i: number) => void };

export default function Restaurants({ list, dest, onRemove }: Props) {
  if (!list.length) return null;
  return (
    <div className="eat">
      <h3>Where to eat</h3>
      {list.map((r, i) => (
        <div className="rs" key={`${r.name}-${i}`}>
          <div>
            <span className="ml">{r.meal}</span>
            <b>{r.name}</b>
            <div className="rc">
              {r.cuisine}
              {r.price ? ` · ${r.price}` : ""}
              {r.reserve ? " · book ahead" : ""}
            </div>
            {r.note && <p>{r.note}</p>}
          </div>
          <div className="ra">
            <a href={mapUrl(r, dest)} target="_blank" rel="noopener noreferrer">Map ↗</a>
            <button type="button" className="x" aria-label={`Remove ${r.name}`} onClick={() => onRemove(i)}>×</button>
          </div>
        </div>
      ))}
    </div>
  );
}
