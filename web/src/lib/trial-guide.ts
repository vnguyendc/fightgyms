/** Live free-trial and paid-intro lists. Classification matches pricing-stats so guide counts stay aligned. */
import { money, stateName } from "./format";
import {
  isFreeTrial,
  isPaidIntro,
  moneyStats,
  pricingGuide,
  publicLiveGyms,
  publishedTrialCents,
  stateGuideHref,
  type MoneyStats,
  type PricingFaq,
} from "./pricing-stats";
import { cityPath } from "./site";
import { LIVE_STYLES, STYLE_LABEL, type GymCard, type Place, type Style } from "./types";

export type { MoneyStats };

export type TrialGymRow = {
  gym: GymCard;
  place: Place | null;
  trialCents: number;
  cityHref: string | null;
  disciplines: string;
};

export type StateTrialRow = {
  state: string;
  name: string;
  href: string;
  jumpId: string;
  gyms: number;
  freeCount: number;
  paidCount: number;
  paid: MoneyStats;
  freeGyms: TrialGymRow[];
  paidGyms: TrialGymRow[];
};

export type TrialGuide = {
  gyms: number;
  freeCount: number;
  paid: MoneyStats;
  states: StateTrialRow[];
  freeGyms: TrialGymRow[];
  paidGyms: TrialGymRow[];
};

function byNameSlug(a: Pick<GymCard, "name" | "slug">, b: Pick<GymCard, "name" | "slug">): number {
  return a.name.localeCompare(b.name) || a.slug.localeCompare(b.slug);
}

function gymState(g: GymCard, placesBySlug: Map<string, Place>): string | null {
  if (g.state) return g.state;
  return g.place_slug ? placesBySlug.get(g.place_slug)?.state ?? null : null;
}

function liveDisciplines(styles: Style[]): string {
  return styles.filter((s) => LIVE_STYLES.includes(s)).map((s) => STYLE_LABEL[s]).join(", ");
}

function trialRow(g: GymCard, placesBySlug: Map<string, Place>): TrialGymRow | null {
  const trialCents = publishedTrialCents(g);
  if (trialCents == null) return null;
  const place = g.place_slug ? placesBySlug.get(g.place_slug) ?? null : null;
  return {
    gym: g,
    place,
    trialCents,
    cityHref: place ? cityPath(place) : null,
    disciplines: liveDisciplines(g.styles),
  };
}

function sortRows(rows: TrialGymRow[]): TrialGymRow[] {
  return [...rows].sort((a, b) => byNameSlug(a.gym, b.gym));
}

/** Overall and state-grouped free-trial and paid-intro gyms from public live listings. */
export function trialGuide(gyms: GymCard[], places: Place[]): TrialGuide {
  const live = publicLiveGyms(gyms);
  const pricing = pricingGuide(gyms, places);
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
    .map(([state, rows]) => {
      const freeGyms = sortRows(rows.flatMap((g) => (isFreeTrial(g) ? [trialRow(g, placesBySlug)].filter((r): r is TrialGymRow => r != null) : [])));
      const paidGyms = sortRows(rows.flatMap((g) => (isPaidIntro(g) ? [trialRow(g, placesBySlug)].filter((r): r is TrialGymRow => r != null) : [])));
      return {
        state,
        name: stateName(state),
        href: stateGuideHref(state, populated),
        jumpId: `state-${state.toLowerCase()}`,
        gyms: rows.length,
        freeCount: freeGyms.length,
        paidCount: paidGyms.length,
        paid: moneyStats(paidGyms.map((r) => r.trialCents)),
        freeGyms,
        paidGyms,
      };
    });

  const freeGyms = sortRows(live.flatMap((g) => (isFreeTrial(g) ? [trialRow(g, placesBySlug)].filter((r): r is TrialGymRow => r != null) : [])));
  const paidGyms = sortRows(live.flatMap((g) => (isPaidIntro(g) ? [trialRow(g, placesBySlug)].filter((r): r is TrialGymRow => r != null) : [])));

  return {
    gyms: pricing.overall.gyms,
    freeCount: pricing.overall.trial.freeCount,
    paid: pricing.overall.trial.paid,
    states,
    freeGyms,
    paidGyms,
  };
}

function span(stats: MoneyStats): string {
  if (!stats.count || stats.min == null || stats.max == null) return "";
  return stats.min === stats.max ? money(stats.min) : `${money(stats.min)} to ${money(stats.max)}`;
}

/** Four answers built from the live trial figures and practical first-class facts. */
export function trialFaqs(guide: TrialGuide): PricingFaq[] {
  const paidBits: string[] = [];
  if (guide.paid.count && guide.paid.median != null) {
    paidBits.push(`median ${money(guide.paid.median)}`);
    const range = span(guide.paid);
    if (range && guide.paid.min !== guide.paid.max) paidBits.push(`range ${range}`);
  }
  const countAnswer = guide.gyms
    ? `Among ${guide.gyms} listed Muay Thai and kickboxing gym${guide.gyms === 1 ? "" : "s"}, ${guide.freeCount} ${guide.freeCount === 1 ? "lists" : "list"} a free trial and ${guide.paid.count} ${guide.paid.count === 1 ? "lists" : "list"} a paid intro${paidBits.length ? ` (${paidBits.join(", ")})` : ""}. These counts use only trial prices the gyms publish. Confirm the current offer with the gym.`
    : "No public gym listings are available to count yet. Check back after the directory is connected, then confirm trial offers with each gym.";
  return [
    {
      question: "How many listed gyms offer a free trial or a paid intro?",
      answer: countAnswer,
    },
    {
      question: "What should I bring to a first Muay Thai or kickboxing class?",
      answer: "Wear athletic clothes you can move in and bring water. Ask the gym whether hand wraps and gloves are required or loaned for a first visit. Shin guards are often used once partner drills or sparring start; many first classes focus on stance, footwork, and pads. Confirm the gym’s gear rules before you go.",
    },
    {
      question: "How do free trials and paid intro packs work?",
      answer: "A free trial is a published $0 intro or first class. A paid intro is a published trial price above $0, which may be one class or a short starter pack. Neither is a membership. Ask what the offer includes, whether gear is provided, and whether the trial price is credited toward a later membership.",
    },
    {
      question: "How do I confirm a gym’s current trial offer?",
      answer: "Trial offers change. Open the gym’s listing on this directory, then confirm availability, price, and what a first class includes directly with the gym before you visit. Directory pages refresh about once an hour.",
    },
  ];
}
