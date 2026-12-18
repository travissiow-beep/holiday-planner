const pad = (n: number) => String(n).padStart(2, "0");

export function toIsoLocal(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Default start date: today + 14 days. */
export function defaultStart(now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() + 14);
  return toIsoLocal(d);
}

/** Parse YYYY-MM-DD as a local date (not UTC). */
export function parseLocalDate(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return isNaN(d.getTime()) ? null : d;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function isValidIsoDate(s: string): boolean {
  return parseLocalDate(s) !== null;
}
