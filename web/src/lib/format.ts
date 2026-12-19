/** Display helpers that are safe in client bundles: no Supabase client, no sample data, no env-dependent site config. */

export function money(cents: number | null | undefined): string {
  if (cents == null) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: cents % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 }).format(cents / 100);
}

export const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function fmtTime(t: string): string {
  const [h, m] = t.split(":").map(Number);
  const ampm = h >= 12 ? "pm" : "am";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hh}:${String(m).padStart(2, "0")}${ampm}` : `${hh}${ampm}`;
}

/**
 * A class row whose start time is midnight: imports store "time not listed" this way (fight gyms
 * do not run midnight classes), so it must not be printed as "12am".
 */
export function untimedClass(c: { start_time: string }): boolean {
  return /^00:00(?::00)?$/.test(c.start_time.trim());
}

/** Split a gym's classes into a weekly grid of timed classes and a de-duplicated list of untimed class names. */
export function scheduleParts<T extends { dow: number; start_time: string; name: string | null }>(classes: T[]): { byDay: Map<number, T[]>; untimed: string[] } {
  const byDay = new Map<number, T[]>();
  const seen = new Set<string>();
  const untimed: string[] = [];
  for (const c of classes) {
    if (!untimedClass(c)) { byDay.set(c.dow, [...(byDay.get(c.dow) ?? []), c]); continue; }
    const name = c.name?.trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    untimed.push(name);
  }
  return { byDay, untimed };
}

/** Sentences already said once on every gym page (the footer and price section tell visitors to confirm with the gym). */
const BOILERPLATE = [/^age eligibility not specified;? confirm with (the )?gym\.?$/i, /^confirm current availability and terms with (the )?gym\.?$/i];

/**
 * Price notes as imported repeat themselves ("Must be used with in 21 days. Must be used within 21 days")
 * and end in boilerplate. Keep each distinct sentence once, in order, and drop the boilerplate.
 */
export function cleanPriceNote(note: string | null | undefined): string {
  if (!note) return "";
  const sentences = note.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+|(?<=[a-z0-9)])\s+(?=(?:Age eligibility|Confirm current availability)\b)/);
  let kept: { s: string; key: string }[] = [];
  for (const raw of sentences) {
    const s = raw.trim();
    if (!s || BOILERPLATE.some((b) => b.test(s))) continue;
    const key = s.toLowerCase().replace(/[^a-z0-9]/g, "");
    // A sentence already said inside a longer one adds nothing; a longer one replaces the shorter ones it contains.
    const within = (inner: string, outer: string) => inner === outer || (inner.length >= 6 && outer.includes(inner));
    if (!key || kept.some((k) => within(key, k.key))) continue;
    kept = kept.filter((k) => !within(k.key, key));
    kept.push({ s, key });
  }
  return kept.map((k) => k.s).join(" ");
}

/** Public URL for a photo. Sample data uses site-relative paths under /public. */
export function photoUrl(path: string): string {
  return path.startsWith("/") ? path : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/gym-photos/${path}`;
}

/** "0.8 mi" under ten miles, whole miles from ten up. */
export function miles(distance: number): string {
  return `${distance < 10 ? distance.toFixed(1) : Math.round(distance)} mi`;
}

/** The printed address, plus city and state when it names only the street ("67 Ingraham St"). */
export function fullAddress(g: { address: string | null; city: string | null; state: string | null }): string | null {
  if (!g.address) return null;
  const printed = /\b\d{5}(?:-\d{4})?\b/.test(g.address) || (!!g.city && g.address.toLowerCase().includes(`, ${g.city.toLowerCase()}`));
  return printed || !g.city ? g.address : `${g.address}, ${g.city}, ${g.state}`;
}

/** "DC, MD and VA" from any list of state codes. */
export function listStates(states: string[]): string {
  const s = [...new Set(states)].sort();
  return s.length > 1 ? `${s.slice(0, -1).join(", ")} and ${s[s.length - 1]}` : s[0] ?? "";
}

const STATE_NAME: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia",
  FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois",
  IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana",
  ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada",
  NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York",
  NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon",
  PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota",
  TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia",
  WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/** Full name for a two-letter state or DC code; unknown codes stay as given. */
export function stateName(code: string): string {
  return STATE_NAME[code.toUpperCase()] ?? code.toUpperCase();
}
