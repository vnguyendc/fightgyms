/** Live women's-class gym lists. Public-live filtering and trial classification match pricing-stats. */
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

export type WomensGymRow = {
  gym: GymCard;
  place: Place | null;
  trialCents: number | null;
  monthlyCents: number | null;
  dropInCents: number | null;
  cityHref: string | null;
  disciplines: string;
  extraTags: string[];
};

export type StateWomensRow = {
  state: string;
  name: string;
  href: string;
  jumpId: string;
  gyms: number;
  womensCount: number;
  womensFreeCount: number;
  womensGyms: WomensGymRow[];
};

export type WomensGuide = {
  gyms: number;
  womensCount: number;
  womensTrialCount: number;
  womensFreeCount: number;
  womensPaidCount: number;
  beginnerCount: number;
  kidsCount: number;
  fightTeamCount: number;
  monthly: MoneyStats;
  dropIn: MoneyStats;
  states: StateWomensRow[];
  womensGyms: WomensGymRow[];
};

const EXTRA_TAGS: Tag[] = ["beginner_friendly", "fighter_gym", "kids"];

function finite(n: number | null | undefined): n is number {
  return n != null && Number.isFinite(n);
}

function monthlyPrice(g: Pick<GymCard, "monthly_cents">): number | null {
  return finite(g.monthly_cents) && g.monthly_cents > 0 ? g.monthly_cents : null;
}

function dropInPrice(g: Pick<GymCard, "drop_in_cents">): number | null {
  return finite(g.drop_in_cents) && g.drop_in_cents > 0 ? g.drop_in_cents : null;
}

function tagsOf(g: Pick<GymCard, "tags">): Tag[] {
  return Array.isArray(g.tags) ? g.tags : [];
}

export function isWomens(g: Pick<GymCard, "tags">): boolean {
  return tagsOf(g).includes("womens");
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

function womensRow(g: GymCard, placesBySlug: Map<string, Place>): WomensGymRow {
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

function sortRows(rows: WomensGymRow[]): WomensGymRow[] {
  return [...rows].sort((a, b) => byNameSlug(a.gym, b.gym));
}

function priceStats(gyms: GymCard[], pick: (g: GymCard) => number | null): MoneyStats {
  return moneyStats(gyms.flatMap((g) => {
    const cents = pick(g);
    return cents == null ? [] : [cents];
  }));
}

/** Overall and state-grouped women's-class gyms from public live listings. */
export function womensGuide(gyms: GymCard[], places: Place[]): WomensGuide {
  const live = publicLiveGyms(gyms);
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  const populated = places.filter((p) => live.some((g) => g.place_slug === p.slug));
  const womens = live.filter(isWomens);

  const byState = new Map<string, GymCard[]>();
  for (const g of live) {
    const state = gymState(g, placesBySlug);
    if (!state) continue;
    byState.set(state, [...(byState.get(state) ?? []), g]);
  }

  const states = [...byState.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([state, rows]) => {
      const womensGyms = sortRows(rows.filter(isWomens).map((g) => womensRow(g, placesBySlug)));
      return {
        state,
        name: stateName(state),
        href: stateGuideHref(state, populated),
        jumpId: `state-${state.toLowerCase()}`,
        gyms: rows.length,
        womensCount: womensGyms.length,
        womensFreeCount: womensGyms.filter((r) => isFreeTrial(r.gym)).length,
        womensGyms,
      };
    });

  const womensGyms = sortRows(womens.map((g) => womensRow(g, placesBySlug)));

  return {
    gyms: live.length,
    womensCount: womens.length,
    womensTrialCount: womens.filter((g) => publishedTrialCents(g) != null).length,
    womensFreeCount: womens.filter(isFreeTrial).length,
    womensPaidCount: womens.filter(isPaidIntro).length,
    beginnerCount: womens.filter((g) => hasTag(g, "beginner_friendly")).length,
    kidsCount: womens.filter((g) => hasTag(g, "kids")).length,
    fightTeamCount: womens.filter((g) => hasTag(g, "fighter_gym")).length,
    monthly: priceStats(womens, monthlyPrice),
    dropIn: priceStats(womens, dropInPrice),
    states,
    womensGyms,
  };
}

function span(stats: MoneyStats): string {
  if (!stats.count || stats.min == null || stats.max == null) return "";
  return stats.min === stats.max ? money(stats.min) : `${money(stats.min)} to ${money(stats.max)}`;
}

function countPhrase(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

const TAG_NOTE =
  "The \"Women's classes\" tag reflects gyms listing women's programs. Confirm current women-only class days and times with the gym.";

/** Meta description built from the live women's-class counts. */
export function womensGuideDescription(guide: WomensGuide): string {
  if (!guide.gyms) {
    return "Women's Muay Thai and kickboxing classes in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC, from listings tagged on FightGyms.";
  }
  const tagged = `${guide.womensCount} of ${guide.gyms} listed Muay Thai and kickboxing gym${guide.gyms === 1 ? "" : "s"} in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC ${guide.womensCount === 1 ? "is" : "are"} tagged for women's classes.`;
  const trial = guide.womensTrialCount
    ? ` ${guide.womensTrialCount} of those publish a free trial or paid intro.`
    : "";
  return `${tagged}${trial} Confirm current women-only class days and times with the gym.`;
}

/** Five answers built from the live women's-class figures. */
export function womensFaqs(guide: WomensGuide): PricingFaq[] {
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
    ? `Among ${guide.gyms} listed Muay Thai and kickboxing gym${guide.gyms === 1 ? "" : "s"}, ${guide.womensCount} ${guide.womensCount === 1 ? "is" : "are"} tagged for women's classes${priceBits.length ? `. Among those gyms, ${priceBits.join(", ")}` : ""}. ${TAG_NOTE}`
    : `No public gym listings are available to count yet. Check back after the directory is connected. ${TAG_NOTE}`;
  const trialAnswer = guide.womensCount
    ? `Of ${guide.womensCount} gym${guide.womensCount === 1 ? "" : "s"} tagged for women's classes, ${guide.womensTrialCount} ${guide.womensTrialCount === 1 ? "publishes" : "publish"} a free trial or paid intro${guide.womensFreeCount || guide.womensPaidCount ? ` (${guide.womensFreeCount} free, ${guide.womensPaidCount} paid intro)` : ""}. A trial is a chance to check the class before you sign a membership. Confirm the current offer with the gym.`
    : guide.gyms
      ? "No listed gym is currently tagged for women's classes, so this page cannot count those trial offers. Ask any gym whether a first class is free, paid, or included with membership."
      : "No public gym listings are available to count trial offers yet. Ask the gym whether a first class is free, paid, or included with membership.";
  const overlapAnswer = guide.womensCount
    ? `A women's-classes tag means the listing mentions women's programs. Among ${guide.womensCount} gym${guide.womensCount === 1 ? "" : "s"} with that tag, ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} also tagged beginner-friendly, ${guide.kidsCount} ${guide.kidsCount === 1 ? "lists" : "list"} kids classes, and ${guide.fightTeamCount} ${guide.fightTeamCount === 1 ? "lists" : "list"} a fight team. A gym can have any combination of those tags. ${TAG_NOTE}`
    : `A women's-classes tag means the listing mentions women's programs. Beginner-friendly, kids, and fight-team tags are counted separately. ${TAG_NOTE}`;
  return [
    {
      question: "How many listed gyms are tagged for women's classes?",
      answer: countAnswer,
    },
    {
      question: "How many gyms with women's classes offer a free trial or paid intro?",
      answer: trialAnswer,
    },
    {
      question: "What does the Women's classes tag mean?",
      answer: TAG_NOTE + " The tag is a directory label from the listing, not a published women-only schedule.",
    },
    {
      question: "How many gyms with women's classes are also beginner-friendly, kids, or fight-team gyms?",
      answer: overlapAnswer,
    },
    {
      question: "How do I find a gym with women's classes in my state?",
      answer: guide.states.some((row) => row.womensCount)
        ? `This page groups gyms tagged for women's classes by state. Open a state list, then the gym listing and city page, and confirm current women-only class days and times with the gym. Directory pages refresh about once an hour.`
        : "State lists appear here once listed gyms are tagged for women's classes. Open a city or gym page and confirm current women-only class days and times with the gym.",
    },
  ];
}
