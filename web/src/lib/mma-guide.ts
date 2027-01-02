/** Live MMA gym lists. A gym is included only when its listing styles include MMA. */
import { money, stateName } from "./format";
import {
  isFreeTrial,
  isPaidIntro,
  moneyStats,
  publicLiveGyms,
  publishedTrialCents,
  stateGuideHref,
  type MoneyStats,
  type PricingFaq,
} from "./pricing-stats";
import { cityListingIndexable, cityPath } from "./site";
import { STYLE_LABEL, TAG_LABEL, type GymCard, type Place, type Style, type Tag } from "./types";

export type { MoneyStats };

export const GUIDE_PATH = "/guides/mma-gyms" as const;
export const GUIDE_TITLE = "MMA Gyms in DC, MD, VA, NY, NJ & PA (2027 Guide)";

export type MmaGymRow = {
  gym: GymCard;
  place: Place | null;
  trialCents: number | null;
  monthlyCents: number | null;
  dropInCents: number | null;
  cityHref: string | null;
  disciplines: string;
  extraTags: string[];
};

export type CityMmaRow = {
  slug: string;
  city: string;
  state: string;
  href: string | null;
  jumpId: string;
  gyms: MmaGymRow[];
};

export type StateMmaRow = {
  state: string;
  name: string;
  href: string;
  jumpId: string;
  gyms: number;
  mmaCount: number;
  mmaFreeCount: number;
  cities: CityMmaRow[];
  mmaGyms: MmaGymRow[];
};

export type MmaGuide = {
  gyms: number;
  mmaCount: number;
  mmaTrialCount: number;
  mmaFreeCount: number;
  mmaPaidCount: number;
  beginnerCount: number;
  kidsCount: number;
  womensCount: number;
  fightTeamCount: number;
  monthly: MoneyStats;
  dropIn: MoneyStats;
  states: StateMmaRow[];
  mmaGyms: MmaGymRow[];
  affordableGyms: MmaGymRow[];
};

const EXTRA_TAGS: Tag[] = ["beginner_friendly", "fighter_gym", "kids", "womens"];

export const SELECTION_RULE =
  "A gym is listed here only when its directory styles include MMA. Muay Thai, kickboxing, BJJ, and wrestling are stored as their own disciplines, so a listing without MMA is not treated as an MMA gym. Gyms that list MMA alongside other styles are included. MMA-only rows stay unpublished until MMA is a live directory discipline.";

function finite(n: number | null | undefined): n is number {
  return n != null && Number.isFinite(n);
}

function monthlyPrice(g: Pick<GymCard, "monthly_cents">): number | null {
  return finite(g.monthly_cents) && g.monthly_cents > 0 ? g.monthly_cents : null;
}

function dropInPrice(g: Pick<GymCard, "drop_in_cents">): number | null {
  return finite(g.drop_in_cents) && g.drop_in_cents > 0 ? g.drop_in_cents : null;
}

function stylesOf(g: Pick<GymCard, "styles">): Style[] {
  return Array.isArray(g.styles) ? g.styles : [];
}

function tagsOf(g: Pick<GymCard, "tags">): Tag[] {
  return Array.isArray(g.tags) ? g.tags : [];
}

/** MMA is stored as its own style. BJJ, wrestling, or striking alone does not qualify. */
export function isMma(g: Pick<GymCard, "styles">): boolean {
  return stylesOf(g).includes("mma");
}

function hasTag(g: Pick<GymCard, "tags">, tag: Tag): boolean {
  return tagsOf(g).includes(tag);
}

function byNameSlug(a: Pick<GymCard, "name" | "slug">, b: Pick<GymCard, "name" | "slug">): number {
  return a.name.localeCompare(b.name) || a.slug.localeCompare(b.slug);
}

function gymState(g: GymCard, placesBySlug: Map<string, Place>): string | null {
  if (g.state) return g.state;
  return g.place_slug ? placesBySlug.get(g.place_slug)?.state ?? null : null;
}

function listingDisciplines(styles: Style[] | null | undefined): string {
  return (styles ?? []).filter((s) => STYLE_LABEL[s]).map((s) => STYLE_LABEL[s]).join(", ");
}

function extraTags(g: GymCard): string[] {
  return EXTRA_TAGS.filter((tag) => hasTag(g, tag)).map((tag) => TAG_LABEL[tag]);
}

function gymsInPlace(live: GymCard[], placeSlug: string | null): GymCard[] {
  if (!placeSlug) return [];
  return live.filter((g) => g.place_slug === placeSlug);
}

function cityHref(place: Place | null, live: GymCard[]): string | null {
  if (!place) return null;
  const path = cityPath(place);
  return cityListingIndexable(path, gymsInPlace(live, place.slug)) ? path : null;
}

function mmaRow(g: GymCard, placesBySlug: Map<string, Place>, live: GymCard[]): MmaGymRow {
  const place = g.place_slug ? placesBySlug.get(g.place_slug) ?? null : null;
  return {
    gym: g,
    place,
    trialCents: publishedTrialCents(g),
    monthlyCents: monthlyPrice(g),
    dropInCents: dropInPrice(g),
    cityHref: cityHref(place, live),
    disciplines: listingDisciplines(g.styles),
    extraTags: extraTags(g),
  };
}

function sortRows(rows: MmaGymRow[]): MmaGymRow[] {
  return [...rows].sort((a, b) => byNameSlug(a.gym, b.gym));
}

function priceStats(gyms: GymCard[], pick: (g: GymCard) => number | null): MoneyStats {
  return moneyStats(gyms.flatMap((g) => {
    const cents = pick(g);
    return cents == null ? [] : [cents];
  }));
}

function cityKey(row: MmaGymRow): string {
  return row.place?.slug ?? `unplaced-${row.gym.state ?? "unknown"}-${row.gym.city ?? "unknown"}`;
}

function cityRows(rows: MmaGymRow[]): CityMmaRow[] {
  const byCity = new Map<string, MmaGymRow[]>();
  for (const row of rows) {
    const key = cityKey(row);
    byCity.set(key, [...(byCity.get(key) ?? []), row]);
  }
  return [...byCity.entries()]
    .map(([slug, gyms]) => {
      const first = gyms[0];
      const city = first.place?.city ?? first.gym.city ?? "Other listings";
      const state = first.place?.state ?? first.gym.state ?? "";
      return {
        slug,
        city,
        state,
        href: first.cityHref,
        jumpId: `city-${slug.toLowerCase().replace(/[^a-z0-9-]+/g, "-")}`,
        gyms: sortRows(gyms),
      };
    })
    .sort((a, b) => a.city.localeCompare(b.city) || a.slug.localeCompare(b.slug));
}

function byMonthlyThenName(a: MmaGymRow, b: MmaGymRow): number {
  return (a.monthlyCents ?? Infinity) - (b.monthlyCents ?? Infinity) || byNameSlug(a.gym, b.gym);
}

/** MMA gyms with a published monthly price, cheapest first. Empty when none publish one. */
export function affordableMmaGyms(guide: MmaGuide): MmaGymRow[] {
  return guide.affordableGyms;
}

/** Overall and state-then-city MMA gyms from public live listings. */
export function mmaGuide(gyms: GymCard[], places: Place[]): MmaGuide {
  const live = publicLiveGyms(gyms);
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  const populated = places.filter((p) => live.some((g) => g.place_slug === p.slug));
  const mma = live.filter(isMma);

  const byState = new Map<string, GymCard[]>();
  for (const g of live) {
    const state = gymState(g, placesBySlug);
    if (!state) continue;
    byState.set(state, [...(byState.get(state) ?? []), g]);
  }

  const states = [...byState.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([state, rows]) => {
      const mmaGyms = sortRows(rows.filter(isMma).map((g) => mmaRow(g, placesBySlug, live)));
      return {
        state,
        name: stateName(state),
        href: stateGuideHref(state, populated),
        jumpId: `state-${state.toLowerCase()}`,
        gyms: rows.length,
        mmaCount: mmaGyms.length,
        mmaFreeCount: mmaGyms.filter((r) => isFreeTrial(r.gym)).length,
        cities: cityRows(mmaGyms),
        mmaGyms,
      };
    });

  const mmaGyms = sortRows(mma.map((g) => mmaRow(g, placesBySlug, live)));
  const affordableGyms = mmaGyms.filter((row) => row.monthlyCents != null).sort(byMonthlyThenName);

  return {
    gyms: live.length,
    mmaCount: mma.length,
    mmaTrialCount: mma.filter((g) => publishedTrialCents(g) != null).length,
    mmaFreeCount: mma.filter(isFreeTrial).length,
    mmaPaidCount: mma.filter(isPaidIntro).length,
    beginnerCount: mma.filter((g) => hasTag(g, "beginner_friendly")).length,
    kidsCount: mma.filter((g) => hasTag(g, "kids")).length,
    womensCount: mma.filter((g) => hasTag(g, "womens")).length,
    fightTeamCount: mma.filter((g) => hasTag(g, "fighter_gym")).length,
    monthly: priceStats(mma, monthlyPrice),
    dropIn: priceStats(mma, dropInPrice),
    states,
    mmaGyms,
    affordableGyms,
  };
}

function span(stats: MoneyStats): string {
  if (!stats.count || stats.min == null || stats.max == null) return "";
  return stats.min === stats.max ? money(stats.min) : `${money(stats.min)} to ${money(stats.max)}`;
}

function countPhrase(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** Meta description built from the live MMA counts. */
export function mmaGuideDescription(guide: MmaGuide): string {
  if (!guide.gyms) {
    return "MMA gyms in DC, Maryland, Virginia, New York, New Jersey, and Pennsylvania, from listings whose styles include MMA on FightGyms.";
  }
  const tagged = `${guide.mmaCount} of ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"} in DC, Maryland, Virginia, New York, New Jersey, and Pennsylvania ${guide.mmaCount === 1 ? "lists" : "list"} MMA.`;
  const price = guide.monthly.count && guide.monthly.median != null
    ? ` Median published monthly membership is ${money(guide.monthly.median)}.`
    : "";
  const trial = guide.mmaTrialCount
    ? ` ${guide.mmaTrialCount} of those publish a free trial or paid intro.`
    : "";
  return `${tagged}${price}${trial} Confirm classes and trial offers with the gym.`;
}

/** Six answers built from the live MMA figures, published prices, and general class structure. */
export function mmaFaqs(guide: MmaGuide): PricingFaq[] {
  const priceBits: string[] = [];
  if (guide.monthly.count && guide.monthly.median != null) {
    priceBits.push(`median monthly membership ${money(guide.monthly.median)} from ${countPhrase(guide.monthly.count, "published price", "published prices")}`);
    const range = span(guide.monthly);
    if (range && guide.monthly.min !== guide.monthly.max) priceBits.push(`range ${range}`);
  }
  if (guide.dropIn.count && guide.dropIn.median != null) {
    priceBits.push(`median drop-in ${money(guide.dropIn.median)}`);
  }
  const countAnswer = guide.gyms
    ? `Among ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"}, ${guide.mmaCount} ${guide.mmaCount === 1 ? "lists" : "list"} MMA. ${SELECTION_RULE} Confirm current MMA classes with the gym.`
    : `No public gym listings are available to count yet. Check back after the directory is connected. ${SELECTION_RULE}`;
  const costAnswer = guide.mmaCount
    ? priceBits.length
      ? `Among gyms that list MMA, ${priceBits.join(", ")}. These figures use only prices those gyms publish. Gyms that do not publish a monthly amount are left out of the median. Confirm the current membership, drop-in, and trial price with the gym.`
      : `None of the ${guide.mmaCount} gym${guide.mmaCount === 1 ? "" : "s"} that list MMA currently publish a monthly or drop-in price. Ask the gym for the current membership, drop-in, and trial amounts.`
    : guide.gyms
      ? "No listed gym currently includes MMA, so this page cannot quote an MMA membership median. Ask any gym whether membership is unlimited or a class pack."
      : "No public gym listings are available to quote MMA prices yet. Ask the gym for current rates.";
  const expectAnswer =
    "A first MMA visit is usually a coached class on mats, with striking, grappling, or a mix depending on the timetable. Wear athletic clothes, bring water, and ask whether gloves, shin guards, or a mouthguard are required or loaned. Confirm the class level and what a trial includes before you go.";
  const structureAnswer =
    "MMA classes usually split into striking (boxing, kickboxing, or Muay Thai), wrestling or takedowns, and Brazilian jiu-jitsu on the ground, plus sessions that combine those skills. Some gyms run separate beginner classes; others mix levels. Ask which sessions are fundamentals and which assume prior grappling or striking.";
  const pickAnswer = guide.mmaCount
    ? `Among ${guide.mmaCount} gym${guide.mmaCount === 1 ? "" : "s"} that list MMA, ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly, ${guide.kidsCount} ${guide.kidsCount === 1 ? "lists" : "list"} kids classes, ${guide.womensCount} ${guide.womensCount === 1 ? "lists" : "list"} women's classes, and ${guide.fightTeamCount} ${guide.fightTeamCount === 1 ? "lists" : "list"} a fight team. Tags come from the directory listing. Visit a trial class, check the timetable for striking, wrestling, and BJJ, and confirm coaching and contract terms with the gym.`
    : "Beginner-friendly, kids, women's, and fight-team tags are counted only among gyms whose listing includes MMA. Visit a trial class and confirm the timetable with the gym.";
  const findAnswer = guide.states.some((row) => row.mmaCount)
    ? "This page groups gyms that list MMA by state, then by city. Open a state list, then the gym listing. City pages are linked only when that city page is indexable. Confirm MMA class times with the gym. Directory pages refresh about once an hour."
    : "State and city lists appear here once listed gyms include MMA. Open a city or gym page and confirm MMA class times with the gym.";
  return [
    { question: "How many listed gyms include MMA?", answer: countAnswer },
    { question: "How much does an MMA gym cost?", answer: costAnswer },
    { question: "What should I expect at an MMA gym?", answer: expectAnswer },
    { question: "How are MMA classes usually structured?", answer: structureAnswer },
    { question: "How do I pick an MMA gym as a beginner?", answer: pickAnswer },
    { question: "How do I find MMA gyms in my state or city?", answer: findAnswer },
  ].filter((faq) => faq.question && faq.answer && !/NaN|undefined|Infinity/.test(`${faq.question} ${faq.answer}`));
}
