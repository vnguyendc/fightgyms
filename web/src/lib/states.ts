import { guidedPlaces } from "./city-guides";
import { money, stateName } from "./format";
import { cityFacts, hasPrice, placeCounts, type MoneyRange } from "./geo";
import { cityPath, isStateHub, statePath } from "./site";
import type { GymCard, Place } from "./types";

export type StateNav = {
  state: string;
  name: string;
  cities: number;
  gyms: number;
  href: string;
  hub: boolean;
};

/** Populated places in one state, A–Z by city name. */
export function placesInState(places: Place[], state: string): Place[] {
  return places.filter((p) => p.state === state).sort((a, b) => a.city.localeCompare(b.city) || a.slug.localeCompare(b.slug));
}

export function gymsInState(gyms: GymCard[], places: Pick<Place, "slug" | "state">[], state: string): GymCard[] {
  const slugs = new Set(places.filter((p) => p.state === state).map((p) => p.slug));
  return gyms.filter((g) => !!g.place_slug && slugs.has(g.place_slug));
}

/** Hub states link to /gyms/<state>; a single-city state links straight to that city page. */
export function stateNav(places: Place[], gyms: GymCard[]): StateNav[] {
  const counts = placeCounts(gyms);
  const populated = places.filter((p) => (counts.get(p.slug) ?? 0) > 0);
  const states = [...new Set(populated.map((p) => p.state))].sort();
  return states.map((state) => {
    const local = placesInState(populated, state);
    const gymCount = local.reduce((n, p) => n + (counts.get(p.slug) ?? 0), 0);
    const hub = isStateHub(local, state);
    return {
      state,
      name: stateName(state),
      cities: local.length,
      gyms: gymCount,
      href: hub ? statePath(state) : cityPath(local[0]),
      hub,
    };
  });
}

export function guidedPlacesInState(places: Place[], gyms: GymCard[], state: string): Place[] {
  return guidedPlaces(placesInState(places, state), placeCounts(gyms));
}

export function stateListingSummary(state: string, cityCount: number, gymCount: number): string {
  if (!gymCount) return "";
  const name = stateName(state);
  return `${gymCount} Muay Thai and kickboxing gym${gymCount === 1 ? " is" : "s are"} listed across ${cityCount} ${cityCount === 1 ? "city" : "cities"} in ${name}.`;
}

export function stateListingDescription(state: string, cities: Place[], gyms: GymCard[]): string {
  const summary = stateListingSummary(state, cities.length, gyms.length);
  const guides = guidedPlacesInState(cities, gyms, state);
  if (!guides.length) return summary;
  const names = guides.map((p) => p.city);
  const listed = names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names.slice(0, -1).join(", ")}, and ${names.at(-1)}`;
  return `${summary} Neighborhood guides cover ${listed}.`;
}

export type StateFaq = { question: string; answer: string };

function series(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}

function amount(range: MoneyRange): string {
  return range.min === range.max ? money(range.min) : `${money(range.min)} to ${money(range.max)}`;
}

function priceBit(label: string, range: MoneyRange, solo: boolean): string {
  const span = amount(range);
  const core = range.min === range.max ? `a ${label} of ${span}` : `a ${label} from ${span}`;
  if (solo) return core;
  return range.count === 1 ? `1 lists ${core}` : `${range.count} list ${core}`;
}

/** Questions whose answers are fully determined by the listed state rows. Missing prices and zero tag counts are omitted. */
export function stateFaqs(state: string, cities: Place[], gyms: GymCard[]): StateFaq[] {
  const facts = cityFacts(gyms);
  if (!facts.total) return [];
  const name = stateName(state);
  const cityCount = cities.length;
  const faqs: StateFaq[] = [{
    question: `How many Muay Thai and kickboxing gyms are listed in ${name}?`,
    answer: stateListingSummary(state, cityCount, facts.total),
  }];
  const solo = facts.total === 1;
  const priceParts: string[] = [];
  if (facts.monthly) priceParts.push(priceBit("monthly price", facts.monthly, solo));
  if (facts.dropIn) priceParts.push(priceBit("drop-in price", facts.dropIn, solo));
  if (facts.trial) priceParts.push(priceBit("trial price", facts.trial, solo));
  if (priceParts.length) {
    const unpriced = gyms.filter((g) => !hasPrice(g)).length;
    const lead = solo ? `That gym lists ${series(priceParts)}.` : `Among the ${facts.total} gyms, ${series(priceParts)}.`;
    const missing = unpriced ? ` ${unpriced} ${unpriced === 1 ? "has" : "have"} no price listed.` : "";
    faqs.push({ question: `What prices do listed gyms in ${name} publish?`, answer: `${lead}${missing}` });
  }
  if (facts.freeTrial) {
    faqs.push({
      question: `How many listed gyms in ${name} publish a free trial?`,
      answer: `${facts.freeTrial} of ${facts.total} ${facts.freeTrial === 1 ? "lists" : "list"} a free trial.`,
    });
  }
  if (facts.beginner) {
    faqs.push({
      question: `How many beginner-friendly gyms are listed in ${name}?`,
      answer: `${facts.beginner} of ${facts.total} ${facts.beginner === 1 ? "is" : "are"} tagged beginner friendly. The tag means the gym describes fundamentals or all-levels classes on its own site.`,
    });
  }
  if (facts.fightTeam) {
    faqs.push({
      question: `How many listed gyms in ${name} have a fight team?`,
      answer: `${facts.fightTeam} of ${facts.total} ${facts.fightTeam === 1 ? "is" : "are"} tagged as a fight team. The tag means the gym describes an active competition team on its site.`,
    });
  }
  return faqs;
}
