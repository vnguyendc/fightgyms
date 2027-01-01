/** Live Delaware County, PA gym list. A gym is included only when its PA city is a Delco municipality or postal town. */
import { miles } from "./format";
import { distanceMi } from "./geo";
import {
  isFreeTrial,
  isPaidIntro,
  moneyStats,
  publicLiveGyms,
  publishedTrialCents,
  type MoneyStats,
  type PricingFaq,
} from "./pricing-stats";
import { cityListingIndexable, cityPath } from "./site";
import { STYLE_LABEL, TAG_LABEL, type GymCard, type Place, type Style, type Tag } from "./types";

export type { MoneyStats };

export const GUIDE_PATH = "/guides/delaware-county-pa-gyms" as const;
export const GUIDE_TITLE = "Muay Thai, Kickboxing, BJJ & MMA Gyms in Delaware County, PA (Delco)";

/**
 * Postal cities and municipality names used to match listings. Includes every town named in the
 * Delco coverage request, plus other Delaware County boroughs and townships that gyms print.
 * Wayne, Villanova, and Bryn Mawr sit on the county line; a PA listing in those cities is included.
 */
export const DELAWARE_COUNTY_CITIES = [
  "Aldan",
  "Aston",
  "Boothwyn",
  "Brookhaven",
  "Broomall",
  "Bryn Mawr",
  "Chester",
  "Chester Heights",
  "Clifton Heights",
  "Collingdale",
  "Colwyn",
  "Crum Lynne",
  "Darby",
  "Drexel Hill",
  "Eddystone",
  "Essington",
  "Folcroft",
  "Folsom",
  "Garnet Valley",
  "Glen Mills",
  "Glenolden",
  "Havertown",
  "Holmes",
  "Lansdowne",
  "Lenni",
  "Marcus Hook",
  "Media",
  "Millbourne",
  "Morton",
  "Newtown Square",
  "Norwood",
  "Parkside",
  "Prospect Park",
  "Radnor",
  "Ridley Park",
  "Rose Valley",
  "Rutledge",
  "Secane",
  "Sharon Hill",
  "Springfield",
  "Swarthmore",
  "Trainer",
  "Upland",
  "Upper Darby",
  "Villanova",
  "Wallingford",
  "Wayne",
  "Woodlyn",
  "Yeadon",
] as const;

/** Towns Search Console already queries. Nearby copy always names these four. */
export const QUERY_TOWNS = ["Drexel Hill", "Clifton Heights", "Prospect Park", "Morton"] as const;

/**
 * Approximate town centers, used only when the directory has no coordinates for that town.
 * Distances from these points are labeled approximate.
 */
const QUERY_TOWN_CENTERS: Record<(typeof QUERY_TOWNS)[number], { lat: number; lng: number }> = {
  "Drexel Hill": { lat: 39.9471, lng: -75.2921 },
  "Clifton Heights": { lat: 39.9293, lng: -75.2963 },
  "Prospect Park": { lat: 39.8879, lng: -75.3074 },
  Morton: { lat: 39.9087, lng: -75.3274 },
};

const CITY_KEYS = new Set(DELAWARE_COUNTY_CITIES.map((city) => cityKey(city)));
const EXTRA_TAGS: Tag[] = ["beginner_friendly", "fighter_gym", "kids", "womens"];

export const SELECTION_RULE =
  "A gym is listed here only when it is a public Pennsylvania listing whose city is a Delaware County municipality or postal town. Philadelphia, Chester County, and Montgomery County listings stay off this page. Muay Thai and kickboxing are the live directory disciplines; BJJ, MMA, and other stored styles are shown when the listing includes them.";

export type DelcoGymRow = {
  gym: GymCard;
  place: Place | null;
  trialCents: number | null;
  monthlyCents: number | null;
  dropInCents: number | null;
  cityHref: string | null;
  cityName: string;
  disciplines: string;
  extraTags: string[];
};

export type DelcoTownRow = {
  city: string;
  slug: string;
  href: string | null;
  jumpId: string;
  gyms: DelcoGymRow[];
};

export type NearbyGymRef = {
  name: string;
  slug: string;
  city: string;
  distanceMi: number | null;
};

export type NearbyTownRow = {
  city: string;
  listedHere: boolean;
  townGyms: DelcoGymRow[];
  nearest: NearbyGymRef[];
};

export type DelawareCountyGuide = {
  gyms: number;
  townCount: number;
  muayThaiCount: number;
  kickboxingCount: number;
  bjjCount: number;
  mmaCount: number;
  trialCount: number;
  freeCount: number;
  paidCount: number;
  beginnerCount: number;
  fightTeamCount: number;
  pricedCount: number;
  monthly: MoneyStats;
  dropIn: MoneyStats;
  bjjOrMmaCount: number;
  towns: DelcoTownRow[];
  delcoGyms: DelcoGymRow[];
  nearbyTowns: NearbyTownRow[];
};

function cityKey(city: string): string {
  return city.trim().toLowerCase().replace(/\s+/g, " ");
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

function stylesOf(g: Pick<GymCard, "styles">): Style[] {
  return Array.isArray(g.styles) ? g.styles : [];
}

function tagsOf(g: Pick<GymCard, "tags">): Tag[] {
  return Array.isArray(g.tags) ? g.tags : [];
}

function hasStyle(g: Pick<GymCard, "styles">, style: Style): boolean {
  return stylesOf(g).includes(style);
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

function gymCity(g: GymCard, placesBySlug: Map<string, Place>): string | null {
  if (g.city) return g.city;
  return g.place_slug ? placesBySlug.get(g.place_slug)?.city ?? null : null;
}

function listingDisciplines(styles: Style[] | null | undefined): string {
  return (styles ?? []).filter((s) => STYLE_LABEL[s]).map((s) => STYLE_LABEL[s]).join(", ");
}

function extraTags(g: GymCard): string[] {
  return EXTRA_TAGS.filter((tag) => hasTag(g, tag)).map((tag) => TAG_LABEL[tag]);
}

function priceStats(gyms: GymCard[], pick: (g: GymCard) => number | null): MoneyStats {
  return moneyStats(gyms.flatMap((g) => {
    const cents = pick(g);
    return cents == null ? [] : [cents];
  }));
}

function sortRows(rows: DelcoGymRow[]): DelcoGymRow[] {
  return [...rows].sort((a, b) => byNameSlug(a.gym, b.gym));
}

function gymsInPlace(live: GymCard[], placeSlug: string | null): GymCard[] {
  if (!placeSlug) return [];
  return live.filter((g) => g.place_slug === placeSlug);
}

/** True when the listing is a public PA gym in a Delaware County city. */
export function isDelawareCountyGym(g: GymCard, places: Place[] = []): boolean {
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  if (gymState(g, placesBySlug) !== "PA") return false;
  const city = gymCity(g, placesBySlug);
  return !!city && CITY_KEYS.has(cityKey(city));
}

function townHref(place: Place | null, live: GymCard[]): string | null {
  if (!place) return null;
  const path = cityPath(place);
  return cityListingIndexable(path, gymsInPlace(live, place.slug)) ? path : null;
}

function delcoRow(g: GymCard, placesBySlug: Map<string, Place>, live: GymCard[]): DelcoGymRow {
  const place = g.place_slug ? placesBySlug.get(g.place_slug) ?? null : null;
  const cityName = place?.city ?? g.city ?? "Delaware County";
  return {
    gym: g,
    place,
    trialCents: publishedTrialCents(g),
    monthlyCents: monthlyPrice(g),
    dropInCents: dropInPrice(g),
    cityHref: townHref(place, live),
    cityName,
    disciplines: listingDisciplines(g.styles),
    extraTags: extraTags(g),
  };
}

function townRows(rows: DelcoGymRow[]): DelcoTownRow[] {
  const byCity = new Map<string, DelcoGymRow[]>();
  for (const row of rows) {
    const key = cityKey(row.cityName);
    byCity.set(key, [...(byCity.get(key) ?? []), row]);
  }
  return [...byCity.entries()]
    .map(([slug, gyms]) => {
      const first = gyms[0];
      return {
        city: first.cityName,
        slug,
        href: first.cityHref,
        jumpId: `town-${slug.replace(/[^a-z0-9]+/g, "-")}`,
        gyms: sortRows(gyms),
      };
    })
    .sort((a, b) => a.city.localeCompare(b.city) || a.slug.localeCompare(b.slug));
}

function originForTown(city: string, places: Place[], rows: DelcoGymRow[]): { lat: number; lng: number } | null {
  const key = cityKey(city);
  const place = places.find((p) => p.state === "PA" && cityKey(p.city) === key);
  if (place && finite(place.lat) && finite(place.lng)) return { lat: place.lat, lng: place.lng };
  const located = rows.find((row) => cityKey(row.cityName) === key && finite(row.gym.lat) && finite(row.gym.lng));
  if (located && finite(located.gym.lat) && finite(located.gym.lng)) {
    return { lat: located.gym.lat, lng: located.gym.lng };
  }
  return QUERY_TOWN_CENTERS[city as (typeof QUERY_TOWNS)[number]] ?? null;
}

function nearestListed(origin: { lat: number; lng: number } | null, rows: DelcoGymRow[], skipCity: string): NearbyGymRef[] {
  const skip = cityKey(skipCity);
  const located = rows.flatMap((row) => {
    if (cityKey(row.cityName) === skip) return [];
    const milesAway = origin ? distanceMi(origin, row.gym) : null;
    return milesAway == null ? [] : [{ name: row.gym.name, slug: row.gym.slug, city: row.cityName, distanceMi: milesAway }];
  }).sort((a, b) => (a.distanceMi ?? Infinity) - (b.distanceMi ?? Infinity) || a.name.localeCompare(b.name));
  if (located.length) return located.slice(0, 2);
  return rows
    .filter((row) => cityKey(row.cityName) !== skip)
    .slice(0, 2)
    .map((row) => ({ name: row.gym.name, slug: row.gym.slug, city: row.cityName, distanceMi: null }));
}

function nearbyTownRows(towns: DelcoTownRow[], rows: DelcoGymRow[], places: Place[]): NearbyTownRow[] {
  return QUERY_TOWNS.map((city) => {
    const town = towns.find((row) => cityKey(row.city) === cityKey(city));
    const origin = originForTown(city, places, rows);
    return {
      city,
      listedHere: !!town?.gyms.length,
      townGyms: town?.gyms ?? [],
      nearest: town?.gyms.length ? [] : nearestListed(origin, rows, city),
    };
  });
}

/** Delaware County gyms from public live listings, grouped by town. */
export function delawareCountyGuide(gyms: GymCard[], places: Place[]): DelawareCountyGuide {
  const live = publicLiveGyms(gyms);
  const placesBySlug = new Map(places.map((p) => [p.slug, p]));
  const matched = live.filter((g) => isDelawareCountyGym(g, places));
  const delcoGyms = sortRows(matched.map((g) => delcoRow(g, placesBySlug, live)));
  const towns = townRows(delcoGyms);
  return {
    gyms: delcoGyms.length,
    townCount: towns.length,
    muayThaiCount: matched.filter((g) => hasStyle(g, "muay_thai")).length,
    kickboxingCount: matched.filter((g) => hasStyle(g, "kickboxing")).length,
    bjjCount: matched.filter((g) => hasStyle(g, "bjj")).length,
    mmaCount: matched.filter((g) => hasStyle(g, "mma")).length,
    bjjOrMmaCount: matched.filter((g) => hasStyle(g, "bjj") || hasStyle(g, "mma")).length,
    trialCount: matched.filter((g) => publishedTrialCents(g) != null).length,
    freeCount: matched.filter(isFreeTrial).length,
    paidCount: matched.filter(isPaidIntro).length,
    beginnerCount: matched.filter((g) => hasTag(g, "beginner_friendly")).length,
    fightTeamCount: matched.filter((g) => hasTag(g, "fighter_gym")).length,
    pricedCount: matched.filter((g) => monthlyPrice(g) != null || dropInPrice(g) != null || publishedTrialCents(g) != null).length,
    monthly: priceStats(matched, monthlyPrice),
    dropIn: priceStats(matched, dropInPrice),
    towns,
    delcoGyms,
    nearbyTowns: nearbyTownRows(towns, delcoGyms, places),
  };
}

function series(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}

function gymWord(n: number): string {
  return n === 1 ? "gym" : "gyms";
}

function townWord(n: number): string {
  return n === 1 ? "town" : "towns";
}

/** Unique intro built from the live Delco counts and towns. */
export function delawareCountyIntro(guide: DelawareCountyGuide): string {
  if (!guide.gyms) {
    return "This page lists public gyms whose Pennsylvania city is in Delaware County (Delco). No matching listing is available yet. Confirm classes with the gym before you visit.";
  }
  const towns = series(guide.towns.map((town) => town.city));
  const styles = [
    guide.muayThaiCount ? `${guide.muayThaiCount} ${guide.muayThaiCount === 1 ? "lists" : "list"} Muay Thai` : "",
    guide.kickboxingCount ? `${guide.kickboxingCount} ${guide.kickboxingCount === 1 ? "lists" : "list"} Kickboxing` : "",
    guide.bjjCount ? `${guide.bjjCount} ${guide.bjjCount === 1 ? "lists" : "list"} BJJ` : "",
    guide.mmaCount ? `${guide.mmaCount} ${guide.mmaCount === 1 ? "lists" : "list"} MMA` : "",
  ].filter(Boolean);
  const styleBit = styles.length ? ` Among those listings, ${series(styles)}.` : "";
  return `${guide.gyms} listed ${gymWord(guide.gyms)} ${guide.gyms === 1 ? "is" : "are"} in Delaware County, PA, across ${guide.townCount} ${townWord(guide.townCount)}${towns ? ` (${towns})` : ""}.${styleBit} Most one-gym Delco town pages stay reachable and are not indexable, so this county list is the place to compare them. Confirm current classes, gear, and trial offers with the gym before you visit.`;
}

/** Meta description built from the live Delco counts. */
export function delawareCountyGuideDescription(guide: DelawareCountyGuide): string {
  if (!guide.gyms) {
    return "Muay Thai, kickboxing, BJJ, and MMA gyms in Delaware County, PA (Delco), from FightGyms listings whose city is a Delco town.";
  }
  const towns = series(guide.towns.map((town) => town.city));
  return `${guide.gyms} listed ${gymWord(guide.gyms)} in Delaware County, PA${towns ? `, in ${towns}` : ""}. Compare Muay Thai, kickboxing, and other listed disciplines, then confirm classes with the gym.`;
}

function nearbySentence(row: NearbyTownRow): string {
  if (row.listedHere) {
    const names = series(row.townGyms.map((g) => g.gym.name));
    return `${row.city} has ${row.townGyms.length} listed ${gymWord(row.townGyms.length)}: ${names}.`;
  }
  if (!row.nearest.length) {
    return `No gym is listed in ${row.city}, and no other Delaware County listing is available to point to.`;
  }
  const nearest = row.nearest.map((gym) => {
    const dist = gym.distanceMi != null && Number.isFinite(gym.distanceMi) ? ` about ${miles(gym.distanceMi)}` : "";
    return `${gym.name} in ${gym.city}${dist}`;
  });
  return `No gym is listed in ${row.city}. Nearest listed Delaware County ${row.nearest.length === 1 ? "gym" : "gyms"}: ${series(nearest)}.`;
}

/** Nearby-town sentences for the query towns. Distances appear only when both points have coordinates. */
export function nearbyTownCopy(guide: DelawareCountyGuide): string[] {
  return guide.nearbyTowns.map(nearbySentence);
}

/** FAQ answers built from the live Delco figures. Price questions appear only when a price is listed. */
export function delawareCountyFaqs(guide: DelawareCountyGuide): PricingFaq[] {
  const towns = series(guide.towns.map((town) => town.city));
  const countAnswer = guide.gyms
    ? `${guide.gyms} listed ${gymWord(guide.gyms)} ${guide.gyms === 1 ? "is" : "are"} in Delaware County, PA, across ${guide.townCount} ${townWord(guide.townCount)}${towns ? ` (${towns})` : ""}. ${SELECTION_RULE}`
    : `No public Delaware County listing is available to count yet. ${SELECTION_RULE}`;
  const queryAnswer = nearbyTownCopy(guide).join(" ") || "Drexel Hill, Clifton Heights, Prospect Park, and Morton are named here once listings can be compared.";
  const styleAnswer = guide.gyms
    ? `Among ${guide.gyms} listed Delco ${gymWord(guide.gyms)}, ${guide.muayThaiCount} ${guide.muayThaiCount === 1 ? "lists" : "list"} Muay Thai, ${guide.kickboxingCount} ${guide.kickboxingCount === 1 ? "lists" : "list"} Kickboxing, ${guide.bjjCount} ${guide.bjjCount === 1 ? "lists" : "list"} BJJ, and ${guide.mmaCount} ${guide.mmaCount === 1 ? "lists" : "list"} MMA. A gym can list more than one discipline. Confirm the current class schedule with the gym.`
    : "Discipline counts appear here once a Delaware County gym is listed.";
  const beginnerAnswer = guide.gyms
    ? `Among ${guide.gyms} listed Delco ${gymWord(guide.gyms)}, ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly and ${guide.fightTeamCount} ${guide.fightTeamCount === 1 ? "lists" : "list"} a fight team. Tags come from the directory listing. Ask which classes are for beginners.`
    : "Beginner-friendly and fight-team tags are counted only among listed Delaware County gyms.";
  const faqs: PricingFaq[] = [
    { question: "How many listed gyms are in Delaware County, PA?", answer: countAnswer },
    { question: "Are there listed gyms in Drexel Hill, Clifton Heights, Prospect Park, or Morton?", answer: queryAnswer },
    { question: "Which disciplines do listed Delco gyms include?", answer: styleAnswer },
    { question: "How many listed Delco gyms are tagged beginner-friendly?", answer: beginnerAnswer },
  ];
  if (guide.pricedCount) {
    const bits: string[] = [];
    if (guide.monthly.count && guide.monthly.median != null) {
      bits.push(`median monthly membership from ${guide.monthly.count} published price${guide.monthly.count === 1 ? "" : "s"}`);
    }
    if (guide.dropIn.count) bits.push(`${guide.dropIn.count} published drop-in price${guide.dropIn.count === 1 ? "" : "s"}`);
    if (guide.trialCount) {
      bits.push(`${guide.trialCount} free trial or paid intro${guide.trialCount === 1 ? "" : "s"}${guide.freeCount || guide.paidCount ? ` (${guide.freeCount} free, ${guide.paidCount} paid intro)` : ""}`);
    }
    faqs.push({
      question: "Do listed Delco gyms publish prices or trial offers?",
      answer: `${guide.pricedCount} of ${guide.gyms} listed Delco ${gymWord(guide.gyms)} publish a monthly, drop-in, or trial price${bits.length ? `: ${series(bits)}` : ""}. Confirm the current amount with the gym.`,
    });
  } else if (guide.gyms) {
    faqs.push({
      question: "Do listed Delco gyms publish prices or trial offers?",
      answer: `None of the ${guide.gyms} listed Delco ${gymWord(guide.gyms)} currently publish a monthly, drop-in, or trial price. Ask the gym for current rates and whether a first class is free, paid, or included with membership.`,
    });
  }
  return faqs.filter((faq) => faq.question && faq.answer && !/NaN|undefined|Infinity/.test(`${faq.question} ${faq.answer}`));
}
