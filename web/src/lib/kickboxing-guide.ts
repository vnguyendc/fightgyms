/** Live kickboxing gym lists. A gym is included only when its listing styles include kickboxing. */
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
import { cityPath } from "./site";
import { LIVE_STYLES, STYLE_LABEL, TAG_LABEL, type GymCard, type Place, type Style, type Tag } from "./types";

export type { MoneyStats };

export type KickboxingGymRow = {
  gym: GymCard;
  place: Place | null;
  trialCents: number | null;
  monthlyCents: number | null;
  dropInCents: number | null;
  cityHref: string | null;
  disciplines: string;
  extraTags: string[];
};

export type CityKickboxingRow = {
  slug: string;
  city: string;
  state: string;
  href: string | null;
  jumpId: string;
  gyms: KickboxingGymRow[];
};

export type StateKickboxingRow = {
  state: string;
  name: string;
  href: string;
  jumpId: string;
  gyms: number;
  kickboxingCount: number;
  kickboxingFreeCount: number;
  cities: CityKickboxingRow[];
  kickboxingGyms: KickboxingGymRow[];
};

export type KickboxingGuide = {
  gyms: number;
  kickboxingCount: number;
  muayThaiOnlyCount: number;
  bothCount: number;
  kickboxingTrialCount: number;
  kickboxingFreeCount: number;
  kickboxingPaidCount: number;
  beginnerCount: number;
  kidsCount: number;
  womensCount: number;
  fightTeamCount: number;
  monthly: MoneyStats;
  dropIn: MoneyStats;
  states: StateKickboxingRow[];
  kickboxingGyms: KickboxingGymRow[];
};

const EXTRA_TAGS: Tag[] = ["beginner_friendly", "fighter_gym", "kids", "womens"];

export const SELECTION_RULE =
  "A gym is listed here only when its directory styles include Kickboxing. Muay Thai is stored as its own discipline, so a Muay Thai-only listing is not treated as kickboxing. Gyms that list both Kickboxing and Muay Thai are included. Dutch Kickboxing is stored separately and is not a live discipline on this site.";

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

/** Kickboxing is its own live style. Muay Thai alone does not qualify. */
export function isKickboxing(g: Pick<GymCard, "styles">): boolean {
  return stylesOf(g).includes("kickboxing");
}

function isMuayThaiOnly(g: Pick<GymCard, "styles">): boolean {
  const styles = stylesOf(g);
  return styles.includes("muay_thai") && !styles.includes("kickboxing");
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

function liveDisciplines(styles: Style[] | null | undefined): string {
  return (styles ?? []).filter((s) => LIVE_STYLES.includes(s)).map((s) => STYLE_LABEL[s]).join(", ");
}

function extraTags(g: GymCard): string[] {
  return EXTRA_TAGS.filter((tag) => hasTag(g, tag)).map((tag) => TAG_LABEL[tag]);
}

function kickboxingRow(g: GymCard, placesBySlug: Map<string, Place>): KickboxingGymRow {
  const place = g.place_slug ? placesBySlug.get(g.place_slug) ?? null : null;
  return {
    gym: g,
    place,
    trialCents: publishedTrialCents(g),
    monthlyCents: monthlyPrice(g),
    dropInCents: dropInPrice(g),
    cityHref: place ? cityPath(place) : null,
    disciplines: liveDisciplines(g.styles),
    extraTags: extraTags(g),
  };
}

function sortRows(rows: KickboxingGymRow[]): KickboxingGymRow[] {
  return [...rows].sort((a, b) => byNameSlug(a.gym, b.gym));
}

function priceStats(gyms: GymCard[], pick: (g: GymCard) => number | null): MoneyStats {
  return moneyStats(gyms.flatMap((g) => {
    const cents = pick(g);
    return cents == null ? [] : [cents];
  }));
}

function cityKey(row: KickboxingGymRow): string {
  return row.place?.slug ?? `unplaced-${row.gym.state ?? "unknown"}-${row.gym.city ?? "unknown"}`;
}

function cityRows(rows: KickboxingGymRow[]): CityKickboxingRow[] {
  const byCity = new Map<string, KickboxingGymRow[]>();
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

/** Overall and state-then-city kickboxing gyms from public live listings. */
export function kickboxingGuide(gyms: GymCard[], places: Place[]): KickboxingGuide {
  const live = publicLiveGyms(gyms);
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  const populated = places.filter((p) => live.some((g) => g.place_slug === p.slug));
  const kickboxing = live.filter(isKickboxing);

  const byState = new Map<string, GymCard[]>();
  for (const g of live) {
    const state = gymState(g, placesBySlug);
    if (!state) continue;
    byState.set(state, [...(byState.get(state) ?? []), g]);
  }

  const states = [...byState.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([state, rows]) => {
      const kickboxingGyms = sortRows(rows.filter(isKickboxing).map((g) => kickboxingRow(g, placesBySlug)));
      return {
        state,
        name: stateName(state),
        href: stateGuideHref(state, populated),
        jumpId: `state-${state.toLowerCase()}`,
        gyms: rows.length,
        kickboxingCount: kickboxingGyms.length,
        kickboxingFreeCount: kickboxingGyms.filter((r) => isFreeTrial(r.gym)).length,
        cities: cityRows(kickboxingGyms),
        kickboxingGyms,
      };
    });

  const kickboxingGyms = sortRows(kickboxing.map((g) => kickboxingRow(g, placesBySlug)));

  return {
    gyms: live.length,
    kickboxingCount: kickboxing.length,
    muayThaiOnlyCount: live.filter(isMuayThaiOnly).length,
    bothCount: kickboxing.filter((g) => stylesOf(g).includes("muay_thai")).length,
    kickboxingTrialCount: kickboxing.filter((g) => publishedTrialCents(g) != null).length,
    kickboxingFreeCount: kickboxing.filter(isFreeTrial).length,
    kickboxingPaidCount: kickboxing.filter(isPaidIntro).length,
    beginnerCount: kickboxing.filter((g) => hasTag(g, "beginner_friendly")).length,
    kidsCount: kickboxing.filter((g) => hasTag(g, "kids")).length,
    womensCount: kickboxing.filter((g) => hasTag(g, "womens")).length,
    fightTeamCount: kickboxing.filter((g) => hasTag(g, "fighter_gym")).length,
    monthly: priceStats(kickboxing, monthlyPrice),
    dropIn: priceStats(kickboxing, dropInPrice),
    states,
    kickboxingGyms,
  };
}

function span(stats: MoneyStats): string {
  if (!stats.count || stats.min == null || stats.max == null) return "";
  return stats.min === stats.max ? money(stats.min) : `${money(stats.min)} to ${money(stats.max)}`;
}

function countPhrase(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** Meta description built from the live kickboxing counts. */
export function kickboxingGuideDescription(guide: KickboxingGuide): string {
  if (!guide.gyms) {
    return "Kickboxing gyms in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC, from listings whose styles include Kickboxing on FightGyms.";
  }
  const tagged = `${guide.kickboxingCount} of ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"} in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC ${guide.kickboxingCount === 1 ? "lists" : "list"} Kickboxing.`;
  const trial = guide.kickboxingTrialCount
    ? ` ${guide.kickboxingTrialCount} of those publish a free trial or paid intro.`
    : "";
  return `${tagged}${trial} Muay Thai-only listings are not included. Confirm classes and trial offers with the gym.`;
}

/** Five answers built from the live kickboxing figures and the listing selection rule. */
export function kickboxingFaqs(guide: KickboxingGuide): PricingFaq[] {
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
    ? `Among ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"}, ${guide.kickboxingCount} ${guide.kickboxingCount === 1 ? "lists" : "list"} Kickboxing${priceBits.length ? `. Among those gyms, ${priceBits.join(", ")}` : ""}. ${SELECTION_RULE} Confirm current kickboxing classes with the gym.`
    : `No public gym listings are available to count yet. Check back after the directory is connected. ${SELECTION_RULE}`;
  const selectionAnswer = guide.gyms
    ? `${SELECTION_RULE} Among ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"}, ${guide.muayThaiOnlyCount} ${guide.muayThaiOnlyCount === 1 ? "lists" : "list"} Muay Thai without Kickboxing, and ${guide.bothCount} ${guide.bothCount === 1 ? "lists" : "list"} both.`
    : SELECTION_RULE;
  const trialAnswer = guide.kickboxingCount
    ? `Of ${guide.kickboxingCount} gym${guide.kickboxingCount === 1 ? "" : "s"} that list Kickboxing, ${guide.kickboxingTrialCount} ${guide.kickboxingTrialCount === 1 ? "publishes" : "publish"} a free trial or paid intro${guide.kickboxingFreeCount || guide.kickboxingPaidCount ? ` (${guide.kickboxingFreeCount} free, ${guide.kickboxingPaidCount} paid intro)` : ""}. A trial is a chance to check the class before you sign a membership. Confirm the current offer with the gym.`
    : guide.gyms
      ? "No listed gym currently includes Kickboxing, so this page cannot count kickboxing trial offers. Ask any gym whether a first class is free, paid, or included with membership."
      : "No public gym listings are available to count trial offers yet. Ask the gym whether a first class is free, paid, or included with membership.";
  const beginnerAnswer = guide.kickboxingCount
    ? `Among ${guide.kickboxingCount} gym${guide.kickboxingCount === 1 ? "" : "s"} that list Kickboxing, ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly, ${guide.kidsCount} ${guide.kidsCount === 1 ? "lists" : "list"} kids classes, ${guide.womensCount} ${guide.womensCount === 1 ? "lists" : "list"} women's classes, and ${guide.fightTeamCount} ${guide.fightTeamCount === 1 ? "lists" : "list"} a fight team. Tags come from the directory listing. Ask which classes are for beginners.`
    : "Beginner-friendly, kids, women's, and fight-team tags are counted only among gyms whose listing includes Kickboxing.";
  return [
    {
      question: "How many listed gyms include kickboxing?",
      answer: countAnswer,
    },
    {
      question: "Are Muay Thai-only gyms included on this kickboxing page?",
      answer: selectionAnswer,
    },
    {
      question: "How many kickboxing gyms offer a free trial or paid intro?",
      answer: trialAnswer,
    },
    {
      question: "How many kickboxing gyms are tagged beginner-friendly?",
      answer: beginnerAnswer,
    },
    {
      question: "How do I find kickboxing gyms in my state or city?",
      answer: guide.states.some((row) => row.kickboxingCount)
        ? "This page groups gyms that list Kickboxing by state, then by city. Open a state list, then the gym listing and city page, and confirm kickboxing class times with the gym. Directory pages refresh about once an hour."
        : "State and city lists appear here once listed gyms include Kickboxing. Open a city or gym page and confirm kickboxing class times with the gym.",
    },
  ];
}
