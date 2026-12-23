/** Public directory counts for owner-facing pages. Empty input yields zeros, never NaN. */
import { publishedTrialCents } from "./pricing-stats";
import type { GymCard } from "./types";

export type DirectoryCoverage = {
  gyms: number;
  cities: number;
  states: number;
  trials: number;
};

/** Gyms, populated cities, states/DC, and gyms that publish a free trial or paid intro. */
export function directoryCoverage(gyms: Pick<GymCard, "place_slug" | "state" | "trial_cents">[]): DirectoryCoverage {
  return {
    gyms: gyms.length,
    cities: new Set(gyms.map((g) => g.place_slug).filter((s): s is string => !!s)).size,
    states: new Set(gyms.map((g) => g.state).filter((s): s is string => !!s)).size,
    trials: gyms.filter((g) => publishedTrialCents(g) != null).length,
  };
}
