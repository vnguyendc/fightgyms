/** Live directory pricing stats. Missing prices stay missing; empty buckets never yield NaN or Infinity. */
import { money, stateName } from "./format";
import { cityPath, isStateHub, statePath } from "./site";
import { LIVE_STYLES, type GymCard, type Place } from "./types";

export type MoneyStats = {
  count: number;
  median: number | null;
  min: number | null;
  max: number | null;
};

export type TrialStats = {
  count: number;
  freeCount: number;
  paid: MoneyStats;
};

export type PriceGroup = {
  gyms: number;
  monthly: MoneyStats;
  dropIn: MoneyStats;
  trial: TrialStats;
};

export type StatePriceRow = PriceGroup & {
  state: string;
  name: string;
  href: string;
};

export type CityPriceRow = PriceGroup & {
  place: Place;
  pricedGyms: number;
};

export type PricingGuide = {
  overall: PriceGroup;
  states: StatePriceRow[];
  cities: CityPriceRow[];
  freeTrialGyms: GymCard[];
  monthlyGyms: GymCard[];
};

export type PricingFaq = { question: string; answer: string };

const LIST_LIMIT = 16;
const EMPTY_MONEY: MoneyStats = { count: 0, median: null, min: null, max: null };

/** Public live gyms only. Samples and disciplines that are not on the site stay out of every figure. */
export function publicLiveGyms(gyms: GymCard[]): GymCard[] {
  return gyms.filter((g) => g.is_sample === false && !g.slug.startsWith("sample-") && g.styles.some((s) => LIVE_STYLES.includes(s)));
}

function finite(n: number | null | undefined): n is number {
  return n != null && Number.isFinite(n);
}

function monthlyPrice(g: Pick<GymCard, "monthly_cents">): number | null {
  return finite(g.monthly_cents) && g.monthly_cents > 0 ? g.monthly_cents : null;
}

function dropInPrice(g: Pick<GymCard, "drop_in_cents">): number | null {
  return finite(g.drop_in_cents) && g.drop_in_cents > 0 ? g.drop_in_cents : null;
}

const STATE_PRICE_MIN_GYMS = 3;

export type GymStatePriceLine = {
  kind: "monthly" | "drop_in";
  state: string;
  name: string;
  median: number;
  count: number;
  text: string;
};

function gymStateCode(gym: Pick<GymCard, "state" | "place_slug">, places: Place[]): string | null {
  if (gym.state) return gym.state;
  return gym.place_slug ? places.find((p) => p.slug === gym.place_slug)?.state ?? null : null;
}

function statePriceLine(
  kind: "monthly" | "drop_in",
  stats: MoneyStats,
  state: string,
): GymStatePriceLine | null {
  if (stats.count < STATE_PRICE_MIN_GYMS || stats.median == null || !Number.isFinite(stats.median)) return null;
  const name = stateName(state);
  const amount = money(stats.median);
  if (!amount || amount === "—" || /NaN|undefined|Infinity/.test(amount)) return null;
  const text = kind === "monthly"
    ? `Published ${name} median: ${amount}/mo across ${stats.count} gyms that publish monthly pricing.`
    : `Published ${name} median: ${amount} drop-in across ${stats.count} gyms that publish drop-in pricing.`;
  return { kind, state, name, median: stats.median, count: stats.count, text };
}

/**
 * State median context for a priced gym page. Uses the same published-price buckets as the
 * pricing guide. A line is omitted unless this gym publishes that price kind and the state
 * has at least three public live gyms publishing it.
 */
export function gymStatePriceLines(
  gym: Pick<GymCard, "state" | "place_slug" | "monthly_cents" | "drop_in_cents">,
  gyms: GymCard[],
  places: Place[],
): GymStatePriceLine[] {
  const state = gymStateCode(gym, places);
  if (!state) return [];
  const row = pricingGuide(gyms, places).states.find((s) => s.state === state);
  if (!row) return [];
  const lines: GymStatePriceLine[] = [];
  if (monthlyPrice(gym) != null) {
    const line = statePriceLine("monthly", row.monthly, state);
    if (line) lines.push(line);
  }
  if (dropInPrice(gym) != null) {
    const line = statePriceLine("drop_in", row.dropIn, state);
    if (line) lines.push(line);
  }
  return lines;
}

/** Published trial amount, including a free trial as $0. Missing, negative, and non-finite values stay out. */
export function publishedTrialCents(g: Pick<GymCard, "trial_cents">): number | null {
  return finite(g.trial_cents) && g.trial_cents >= 0 ? g.trial_cents : null;
}

export function isFreeTrial(g: Pick<GymCard, "trial_cents">): boolean {
  return publishedTrialCents(g) === 0;
}

export function isPaidIntro(g: Pick<GymCard, "trial_cents">): boolean {
  const cents = publishedTrialCents(g);
  return cents != null && cents > 0;
}

/** A published monthly, drop-in, or trial amount, including a free trial. */
export function publishedPrice(g: Pick<GymCard, "monthly_cents" | "drop_in_cents" | "trial_cents">): boolean {
  return monthlyPrice(g) != null || dropInPrice(g) != null || publishedTrialCents(g) != null;
}

export function moneyStats(values: number[]): MoneyStats {
  const nums = values.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  if (!nums.length) return EMPTY_MONEY;
  const mid = Math.floor(nums.length / 2);
  const median = nums.length % 2 === 1 ? nums[mid] : Math.round((nums[mid - 1] + nums[mid]) / 2);
  return { count: nums.length, median, min: nums[0], max: nums[nums.length - 1] };
}

function trialStats(gyms: GymCard[]): TrialStats {
  const trials = gyms.flatMap((g) => {
    const cents = publishedTrialCents(g);
    return cents == null ? [] : [cents];
  });
  return {
    count: trials.length,
    freeCount: trials.filter((c) => c === 0).length,
    paid: moneyStats(trials.filter((c) => c > 0)),
  };
}

function priceGroup(gyms: GymCard[]): PriceGroup {
  return {
    gyms: gyms.length,
    monthly: moneyStats(gyms.flatMap((g) => {
      const cents = monthlyPrice(g);
      return cents == null ? [] : [cents];
    })),
    dropIn: moneyStats(gyms.flatMap((g) => {
      const cents = dropInPrice(g);
      return cents == null ? [] : [cents];
    })),
    trial: trialStats(gyms),
  };
}

function byNameSlug(a: Pick<GymCard, "name" | "slug">, b: Pick<GymCard, "name" | "slug">): number {
  return a.name.localeCompare(b.name) || a.slug.localeCompare(b.slug);
}

function gymState(g: GymCard, placesBySlug: Map<string, Place>): string | null {
  if (g.state) return g.state;
  return g.place_slug ? placesBySlug.get(g.place_slug)?.state ?? null : null;
}

/** Hub states link to /gyms/<state>; a single-city state (DC) links to its city page. */
export function stateGuideHref(state: string, populated: Place[]): string {
  const local = populated.filter((p) => p.state === state);
  if (isStateHub(local, state)) return statePath(state);
  return local[0] ? cityPath(local[0]) : statePath(state);
}

/** Overall, state, and city figures plus the gym lists the pricing guide links. */
export function pricingGuide(gyms: GymCard[], places: Place[]): PricingGuide {
  const live = publicLiveGyms(gyms);
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  const populated = places.filter((p) => live.some((g) => g.place_slug === p.slug));

  const byState = new Map<string, GymCard[]>();
  for (const g of live) {
    const state = gymState(g, placesBySlug);
    if (!state) continue;
    byState.set(state, [...(byState.get(state) ?? []), g]);
  }
  const states = [...byState.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([state, rows]) => ({
      state,
      name: stateName(state),
      href: stateGuideHref(state, populated),
      ...priceGroup(rows),
    }));

  const byPlace = new Map<string, GymCard[]>();
  for (const g of live) {
    if (!g.place_slug || !placesBySlug.has(g.place_slug)) continue;
    byPlace.set(g.place_slug, [...(byPlace.get(g.place_slug) ?? []), g]);
  }
  const cities = [...byPlace.entries()].flatMap(([slug, rows]) => {
    const place = placesBySlug.get(slug);
    if (!place) return [];
    const pricedGyms = rows.filter(publishedPrice).length;
    if (pricedGyms < 2) return [];
    return [{ place, pricedGyms, ...priceGroup(rows) }];
  }).sort((a, b) => b.pricedGyms - a.pricedGyms || a.place.city.localeCompare(b.place.city) || a.place.slug.localeCompare(b.place.slug));

  const freeTrialGyms = live.filter(isFreeTrial).sort(byNameSlug).slice(0, LIST_LIMIT);
  const monthlyGyms = live.filter((g) => monthlyPrice(g) != null)
    .sort((a, b) => (monthlyPrice(a) ?? 0) - (monthlyPrice(b) ?? 0) || byNameSlug(a, b))
    .slice(0, LIST_LIMIT);

  return { overall: priceGroup(live), states, cities, freeTrialGyms, monthlyGyms };
}

function span(stats: MoneyStats): string {
  if (!stats.count || stats.min == null || stats.max == null) return "";
  return stats.min === stats.max ? money(stats.min) : `${money(stats.min)} to ${money(stats.max)}`;
}

function cityAnswer(guide: PricingGuide): string {
  const named = ["new-york-ny", "washington-dc", "philadelphia-pa"];
  const rows = named.flatMap((slug) => guide.cities.filter((c) => c.place.slug === slug));
  const nj = guide.states.find((s) => s.state === "NJ");
  const parts: string[] = [];
  for (const row of rows) {
    const bits: string[] = [];
    if (row.monthly.median != null) bits.push(`median monthly membership ${money(row.monthly.median)} from ${row.monthly.count} listed price${row.monthly.count === 1 ? "" : "s"}`);
    if (row.dropIn.median != null) bits.push(`median drop-in ${money(row.dropIn.median)}`);
    if (row.trial.freeCount) bits.push(`${row.trial.freeCount} free trial${row.trial.freeCount === 1 ? "" : "s"}`);
    parts.push(bits.length
      ? `${row.place.city}, ${row.place.state}: ${bits.join("; ")}.`
      : `${row.place.city}, ${row.place.state} has ${row.pricedGyms} gyms with a published price.`);
  }
  if (nj) {
    const bits: string[] = [];
    if (nj.monthly.median != null) bits.push(`median monthly membership ${money(nj.monthly.median)} from ${nj.monthly.count} listed price${nj.monthly.count === 1 ? "" : "s"}`);
    if (nj.dropIn.median != null) bits.push(`median drop-in ${money(nj.dropIn.median)}`);
    parts.push(bits.length ? `New Jersey: ${bits.join("; ")}.` : `New Jersey has ${nj.gyms} listed gym${nj.gyms === 1 ? "" : "s"}.`);
  }
  if (parts.length) return `${parts.join(" ")} Confirm the current amount with the gym before you visit.`;
  if (guide.cities.length) {
    const top = guide.cities[0];
    const monthly = top.monthly.median != null ? ` The median listed monthly membership there is ${money(top.monthly.median)}.` : "";
    return `${top.place.city}, ${top.place.state} currently has the most gyms with a published price (${top.pricedGyms}).${monthly} Confirm the current amount with the gym before you visit.`;
  }
  return "City figures appear here once at least two gyms in a city publish a monthly, drop-in, or trial price. Confirm current amounts with the gym before you visit.";
}

/** Four answers built only from the live figures on this page. */
export function pricingFaqs(guide: PricingGuide): PricingFaq[] {
  const { overall } = guide;
  const monthly = overall.monthly;
  const dropIn = overall.dropIn;
  const trial = overall.trial;
  const classBits: string[] = [];
  if (dropIn.median != null) classBits.push(`the median listed drop-in class is ${money(dropIn.median)} (${span(dropIn)}, ${dropIn.count} gym${dropIn.count === 1 ? "" : "s"})`);
  if (monthly.median != null) classBits.push(`the median listed monthly membership is ${money(monthly.median)}`);
  const membershipBits: string[] = [];
  if (monthly.median != null) membershipBits.push(`median is ${money(monthly.median)}`);
  if (monthly.min != null && monthly.max != null && monthly.min !== monthly.max) membershipBits.push(`range ${money(monthly.min)} to ${money(monthly.max)}`);
  const trialBits: string[] = [];
  if (trial.freeCount) trialBits.push(`${trial.freeCount} gym${trial.freeCount === 1 ? " lists" : "s list"} a free trial`);
  if (trial.paid.count && trial.paid.median != null) trialBits.push(`${trial.paid.count} gym${trial.paid.count === 1 ? " lists" : "s list"} a paid intro, median ${money(trial.paid.median)} (${span(trial.paid)})`);
  return [
    {
      question: "How much do Muay Thai classes cost?",
      answer: classBits.length
        ? `Among ${overall.gyms} listed Muay Thai and kickboxing gym${overall.gyms === 1 ? "" : "s"}, ${classBits.join(", and ")}. These figures use only prices the gyms publish. Confirm the current class price with the gym.`
        : `The directory currently lists ${overall.gyms} Muay Thai and kickboxing gym${overall.gyms === 1 ? "" : "s"}, and none of them publish a drop-in or monthly price yet. Ask the gym for the current class rate.`,
    },
    {
      question: "How much is a Muay Thai membership?",
      answer: monthly.count && monthly.median != null
        ? `${monthly.count} listed gym${monthly.count === 1 ? " publishes" : "s publish"} a monthly membership. The ${membershipBits.join(", ")}. Unlimited memberships, class packs, and contract length change the monthly amount. Confirm the current price with the gym.`
        : "No listed gym currently publishes a monthly membership price. Ask the gym whether membership is unlimited or a class pack, and whether a contract applies.",
    },
    {
      question: "Are there free trial Muay Thai classes?",
      answer: trial.count
        ? `${trial.count} listed gym${trial.count === 1 ? " publishes" : "s publish"} an intro or trial price. ${trialBits.join(". ")}${trialBits.length ? "." : ""} A free or paid trial is a chance to check the class, coaching, and schedule before you sign. Confirm trial availability with the gym.`
        : "No listed gym currently publishes a free or paid intro trial. Ask the gym whether a first class is free, paid, or included with membership.",
    },
    {
      question: "How much does Muay Thai cost in NYC, DC, NJ, or Philadelphia?",
      answer: cityAnswer(guide),
    },
  ];
}
