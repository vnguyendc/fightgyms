/** Live beginner-friendly gym lists. Public-live filtering and trial classification match pricing-stats. */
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

export type BeginnerGymRow = {
  gym: GymCard;
  place: Place | null;
  trialCents: number | null;
  monthlyCents: number | null;
  dropInCents: number | null;
  cityHref: string | null;
  disciplines: string;
  extraTags: string[];
};

export type StateBeginnerRow = {
  state: string;
  name: string;
  href: string;
  jumpId: string;
  gyms: number;
  beginnerCount: number;
  beginnerFreeCount: number;
  beginnerGyms: BeginnerGymRow[];
};

export type BeginnerGuide = {
  gyms: number;
  beginnerCount: number;
  beginnerTrialCount: number;
  beginnerFreeCount: number;
  beginnerPaidCount: number;
  fightTeamCount: number;
  kidsCount: number;
  womensCount: number;
  monthly: MoneyStats;
  dropIn: MoneyStats;
  states: StateBeginnerRow[];
  beginnerGyms: BeginnerGymRow[];
};

const EXTRA_TAGS: Tag[] = ["fighter_gym", "womens", "kids"];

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

export function isBeginnerFriendly(g: Pick<GymCard, "tags">): boolean {
  return tagsOf(g).includes("beginner_friendly");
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

function beginnerRow(g: GymCard, placesBySlug: Map<string, Place>): BeginnerGymRow {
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

function sortRows(rows: BeginnerGymRow[]): BeginnerGymRow[] {
  return [...rows].sort((a, b) => byNameSlug(a.gym, b.gym));
}

function priceStats(gyms: GymCard[], pick: (g: GymCard) => number | null): MoneyStats {
  return moneyStats(gyms.flatMap((g) => {
    const cents = pick(g);
    return cents == null ? [] : [cents];
  }));
}

/** Overall and state-grouped beginner-friendly gyms from public live listings. */
export function beginnerGuide(gyms: GymCard[], places: Place[]): BeginnerGuide {
  const live = publicLiveGyms(gyms);
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  const populated = places.filter((p) => live.some((g) => g.place_slug === p.slug));
  const beginner = live.filter(isBeginnerFriendly);

  const byState = new Map<string, GymCard[]>();
  for (const g of live) {
    const state = gymState(g, placesBySlug);
    if (!state) continue;
    byState.set(state, [...(byState.get(state) ?? []), g]);
  }

  const states = [...byState.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([state, rows]) => {
      const beginnerGyms = sortRows(rows.filter(isBeginnerFriendly).map((g) => beginnerRow(g, placesBySlug)));
      return {
        state,
        name: stateName(state),
        href: stateGuideHref(state, populated),
        jumpId: `state-${state.toLowerCase()}`,
        gyms: rows.length,
        beginnerCount: beginnerGyms.length,
        beginnerFreeCount: beginnerGyms.filter((r) => isFreeTrial(r.gym)).length,
        beginnerGyms,
      };
    });

  const beginnerGyms = sortRows(beginner.map((g) => beginnerRow(g, placesBySlug)));

  return {
    gyms: live.length,
    beginnerCount: beginner.length,
    beginnerTrialCount: beginner.filter((g) => publishedTrialCents(g) != null).length,
    beginnerFreeCount: beginner.filter(isFreeTrial).length,
    beginnerPaidCount: beginner.filter(isPaidIntro).length,
    fightTeamCount: beginner.filter((g) => hasTag(g, "fighter_gym")).length,
    kidsCount: beginner.filter((g) => hasTag(g, "kids")).length,
    womensCount: beginner.filter((g) => hasTag(g, "womens")).length,
    monthly: priceStats(beginner, monthlyPrice),
    dropIn: priceStats(beginner, dropInPrice),
    states,
    beginnerGyms,
  };
}

function span(stats: MoneyStats): string {
  if (!stats.count || stats.min == null || stats.max == null) return "";
  return stats.min === stats.max ? money(stats.min) : `${money(stats.min)} to ${money(stats.max)}`;
}

function countPhrase(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** Meta description built from the live beginner-friendly counts. */
export function beginnerGuideDescription(guide: BeginnerGuide): string {
  if (!guide.gyms) {
    return "Beginner-friendly Muay Thai and kickboxing gyms in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC, from listings tagged on FightGyms.";
  }
  const tagged = `${guide.beginnerCount} of ${guide.gyms} listed Muay Thai and kickboxing gym${guide.gyms === 1 ? "" : "s"} in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly.`;
  const trial = guide.beginnerTrialCount
    ? ` ${guide.beginnerTrialCount} of those publish a free trial or paid intro.`
    : "";
  return `${tagged}${trial} Confirm classes and trial offers with the gym.`;
}

/** Five answers built from the live beginner-friendly figures and practical first-class facts. */
export function beginnerFaqs(guide: BeginnerGuide): PricingFaq[] {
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
    ? `Among ${guide.gyms} listed Muay Thai and kickboxing gym${guide.gyms === 1 ? "" : "s"}, ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly${priceBits.length ? `. Among those gyms, ${priceBits.join(", ")}` : ""}. Tags come from the directory listing. Confirm current beginner classes with the gym.`
    : "No public gym listings are available to count yet. Check back after the directory is connected, then confirm beginner classes with each gym.";
  const trialAnswer = guide.beginnerCount
    ? `Of ${guide.beginnerCount} beginner-friendly gym${guide.beginnerCount === 1 ? "" : "s"}, ${guide.beginnerTrialCount} ${guide.beginnerTrialCount === 1 ? "publishes" : "publish"} a free trial or paid intro${guide.beginnerFreeCount || guide.beginnerPaidCount ? ` (${guide.beginnerFreeCount} free, ${guide.beginnerPaidCount} paid intro)` : ""}. A trial is a chance to check the class before you sign a membership. Confirm the current offer with the gym.`
    : guide.gyms
      ? "No listed gym is currently tagged beginner-friendly, so this page cannot count beginner trial offers. Ask any gym whether a first class is free, paid, or included with membership."
      : "No public gym listings are available to count trial offers yet. Ask the gym whether a first class is free, paid, or included with membership.";
  const fightAnswer = guide.beginnerCount
    ? `A beginner-friendly tag means the listing is marked as welcoming new students. A fight-team tag means the gym lists a fight team. A gym can have both, one, or neither. Among ${guide.beginnerCount} beginner-friendly gym${guide.beginnerCount === 1 ? "" : "s"}, ${guide.fightTeamCount} also ${guide.fightTeamCount === 1 ? "lists" : "list"} a fight team. Ask which classes are for beginners and whether sparring is part of a first visit.`
    : "A beginner-friendly tag means the listing is marked as welcoming new students. A fight-team tag means the gym lists a fight team. A gym can have both. Ask which classes are for beginners and whether sparring is part of a first visit.";
  return [
    {
      question: "How many listed gyms are tagged beginner-friendly?",
      answer: countAnswer,
    },
    {
      question: "How many beginner-friendly gyms offer a free trial or paid intro?",
      answer: trialAnswer,
    },
    {
      question: "What gear do I need for a first Muay Thai or kickboxing class?",
      answer: "Wear athletic clothes you can move in and bring water. Ask the gym whether hand wraps and gloves are required or loaned for a first visit. Shin guards are often used once partner drills or sparring start; many first classes focus on stance, footwork, and pads. Confirm the gym’s gear rules before you go.",
    },
    {
      question: "How do beginner-friendly gyms differ from fight-team gyms?",
      answer: fightAnswer,
    },
    {
      question: "How do I find a beginner-friendly gym in my state?",
      answer: guide.states.some((row) => row.beginnerCount)
        ? `This page groups beginner-friendly gyms by state. Open a state list, then the gym listing and city page, and confirm beginner class times with the gym. Directory pages refresh about once an hour.`
        : "State lists appear here once listed gyms are tagged beginner-friendly. Open a city or gym page and confirm beginner class times with the gym.",
    },
  ];
}
