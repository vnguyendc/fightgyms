import { guidedPlaces } from "./city-guides";
import { stateName } from "./format";
import { placeCounts } from "./geo";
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
