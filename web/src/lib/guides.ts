/** Live editorial guides. Homepage and /guides share this list so a new guide is linked from both. */
import { beginnerGuide } from "./beginner-guide";
import { delawareCountyGuide } from "./delaware-county-guide";
import { stateName } from "./format";
import { placeCounts } from "./geo";
import { kickboxingGuide } from "./kickboxing-guide";
import { mmaGuide } from "./mma-guide";
import { pricingGuide, publicLiveGyms, publishedPrice } from "./pricing-stats";
import { SITE } from "./site";
import { stateNav } from "./states";
import { trialGuide } from "./trial-guide";
import type { GymCard, Place } from "./types";
import { womensGuide } from "./womens-guide";

export type GuideLink = {
  href: `/guides/${string}`;
  title: string;
  blurb: string;
};

export const GUIDES: readonly GuideLink[] = [
  {
    href: "/guides/kickboxing-gyms",
    title: "Kickboxing gyms",
    blurb: "Listed gyms whose styles include Kickboxing, grouped by state and city, with trial offers, prices, and links to each gym and city page. Muay Thai-only listings are left off.",
  },
  {
    href: "/guides/mma-gyms",
    title: "MMA gyms",
    blurb: "Listed gyms whose styles include MMA, grouped by state and city, with published monthly prices, trial offers, and links to each gym. City pages are linked only when they are indexable.",
  },
  {
    href: "/guides/muay-thai-cost",
    title: "Muay Thai & kickboxing pricing",
    blurb: "Median monthly membership, drop-in, and trial prices from gyms that publish them, by state and city.",
  },
  {
    href: "/guides/free-trial-gyms",
    title: "Free trial classes",
    blurb: "Listed gyms that publish a free trial or a paid intro, grouped by state, with links to each gym and city page.",
  },
  {
    href: "/guides/beginner-muay-thai-gyms",
    title: "Beginner-friendly gyms",
    blurb: "Listed gyms tagged beginner-friendly, grouped by state, with trial offers, prices, and links to each gym and city page.",
  },
  {
    href: "/guides/womens-muay-thai-gyms",
    title: "Women's classes",
    blurb: "Listed gyms tagged for women's classes, grouped by state, with trial offers, prices, and links to each gym and city page.",
  },
  {
    href: "/guides/delaware-county-pa-gyms",
    title: "Delaware County, PA gyms",
    blurb: "Listed Muay Thai, kickboxing, BJJ, and MMA gyms in Delaware County towns, grouped by town, with nearby notes for Drexel Hill, Clifton Heights, Prospect Park, and Morton.",
  },
];

export type GuideCard = GuideLink & { countLabel: string | null };

export type HomeFaq = { question: string; answer: string };

function finiteCount(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function gymWord(n: number): string {
  return n === 1 ? "gym" : "gyms";
}

function cityWord(n: number): string {
  return n === 1 ? "city" : "cities";
}

function stateWord(n: number): string {
  return n === 1 ? "state" : "states";
}

function series(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}

function latestVerified(gyms: GymCard[]): string | null {
  return gyms.map((g) => g.last_verified_at).filter((date): date is string =>
    !!date && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date)))
    .sort().at(-1) ?? null;
}

/**
 * Live pages count public rows. Demo pages only have fictional samples, so count the rows
 * the homepage is already showing rather than reporting an empty live directory.
 */
function countableGyms(gyms: GymCard[]): GymCard[] {
  if (publicLiveGyms(gyms).length) return gyms;
  return gyms.map((g) => ({
    ...g,
    is_sample: false,
    slug: g.slug.startsWith("sample-") ? g.slug.slice("sample-".length) : g.slug,
  }));
}

function countLabel(href: GuideLink["href"], gyms: GymCard[], places: Place[]): string | null {
  const rows = countableGyms(gyms);
  if (!publicLiveGyms(rows).length) return null;
  if (href === "/guides/kickboxing-gyms") {
    const guide = kickboxingGuide(rows, places);
    if (!finiteCount(guide.gyms)) return null;
    const listed = finiteCount(guide.kickboxingCount);
    return listed
      ? `${listed} listed ${gymWord(listed)} ${listed === 1 ? "lists" : "list"} kickboxing.`
      : "No listed gym currently lists kickboxing.";
  }
  if (href === "/guides/mma-gyms") {
    const guide = mmaGuide(rows, places);
    if (!finiteCount(guide.gyms)) return null;
    const listed = finiteCount(guide.mmaCount);
    return listed
      ? `${listed} listed ${gymWord(listed)} ${listed === 1 ? "lists" : "list"} MMA.`
      : "No listed gym currently lists MMA.";
  }
  if (href === "/guides/muay-thai-cost") {
    const analyzed = finiteCount(pricingGuide(rows, places).overall.gyms);
    if (!analyzed) return null;
    const priced = finiteCount(publicLiveGyms(rows).filter(publishedPrice).length);
    return priced
      ? `${priced} listed ${gymWord(priced)} ${priced === 1 ? "publishes" : "publish"} a monthly, drop-in, or trial price.`
      : "No listed gym currently publishes a monthly, drop-in, or trial price.";
  }
  if (href === "/guides/free-trial-gyms") {
    const guide = trialGuide(rows, places);
    if (!finiteCount(guide.gyms)) return null;
    const free = finiteCount(guide.freeCount);
    return free
      ? `${free} listed ${gymWord(free)} ${free === 1 ? "publishes" : "publish"} a free trial.`
      : "No listed gym currently publishes a free trial.";
  }
  if (href === "/guides/beginner-muay-thai-gyms") {
    const guide = beginnerGuide(rows, places);
    if (!finiteCount(guide.gyms)) return null;
    const tagged = finiteCount(guide.beginnerCount);
    return tagged
      ? `${tagged} listed ${gymWord(tagged)} ${tagged === 1 ? "is" : "are"} tagged beginner friendly.`
      : "No listed gym is currently tagged beginner friendly.";
  }
  if (href === "/guides/womens-muay-thai-gyms") {
    const guide = womensGuide(rows, places);
    if (!finiteCount(guide.gyms)) return null;
    const tagged = finiteCount(guide.womensCount);
    return tagged
      ? `${tagged} listed ${gymWord(tagged)} ${tagged === 1 ? "is" : "are"} tagged for women's classes.`
      : "No listed gym is currently tagged for women's classes.";
  }
  if (href === "/guides/delaware-county-pa-gyms") {
    const listed = finiteCount(delawareCountyGuide(rows, places).gyms);
    if (!publicLiveGyms(rows).length) return null;
    return listed
      ? `${listed} listed ${gymWord(listed)} in Delaware County, PA.`
      : "No listed gym currently matches a Delaware County, PA town.";
  }
  return null;
}

/** Guide cards for the homepage and /guides, with a live count when the directory has listings. */
export function guideCards(gyms: GymCard[], places: Place[]): GuideCard[] {
  return GUIDES.map((guide) => ({ ...guide, countLabel: countLabel(guide.href, gyms, places) }));
}

/**
 * Homepage questions. Counts come from the listed rows. Process answers match how the directory works.
 * Empty input yields process answers only, never NaN or invented listings.
 */
export function homeFaqs(gyms: GymCard[], places: Place[]): HomeFaq[] {
  const live = publicLiveGyms(countableGyms(gyms));
  const counts = placeCounts(live);
  const populated = places.filter((p) => counts.get(p.slug));
  const states = [...new Set(populated.map((p) => p.state))];
  const ranked = [...stateNav(places, live)].sort((a, b) => b.gyms - a.gyms || a.name.localeCompare(b.name));
  const priced = finiteCount(live.filter(publishedPrice).length);
  const dated = latestVerified(live);
  const faqs: HomeFaq[] = [];

  if (live.length) {
    faqs.push({
      question: `How many Muay Thai and kickboxing gyms are listed on ${SITE.name}?`,
      answer: `${live.length} ${gymWord(live.length)} ${live.length === 1 ? "is" : "are"} listed in ${populated.length} ${cityWord(populated.length)} across ${states.length} ${stateWord(states.length)}${states.length ? ` (${series(states.map(stateName))})` : ""}. A city page exists only where at least one gym is listed.`,
    });
    if (ranked.length) {
      const topCount = ranked[0].gyms;
      const leaders = ranked.filter((row) => row.gyms === topCount);
      const rest = ranked.filter((row) => row.gyms < topCount).slice(0, 2);
      const leaderText = leaders.length === 1
        ? `${leaders[0].name} currently has the most listed gyms (${leaders[0].gyms}).`
        : `${series(leaders.map((row) => row.name))} currently have the most listed gyms (${topCount} each).`;
      const restText = rest.length
        ? ` Next: ${series(rest.map((row) => `${row.name} (${row.gyms})`))}.`
        : "";
      faqs.push({
        question: "Which states have the most listed gyms?",
        answer: `${leaderText}${restText} Counts use the gyms listed in each state right now.`,
      });
    }
    faqs.push({
      question: "How are prices sourced and dated?",
      answer: priced
        ? `Prices appear only where a gym publishes them. ${priced} of ${live.length} listed ${gymWord(live.length)} currently publish a monthly, drop-in, or trial price. Each amount shows how it was verified and the date it was checked${dated ? `; the latest listing check date is ${dated}` : ""}. Gyms that do not publish a price are listed without one. Confirm the current amount with the gym before you visit.`
        : `Prices appear only where a gym publishes them. None of the ${live.length} listed ${gymWord(live.length)} currently publish a monthly, drop-in, or trial price. When a price is listed, it shows how it was verified and the date it was checked. Confirm current amounts with the gym before you visit.`,
    });
  } else {
    faqs.push({
      question: `How many Muay Thai and kickboxing gyms are listed on ${SITE.name}?`,
      answer: "No public gym listings are available to count yet. Check back after the directory is connected.",
    });
    faqs.push({
      question: "How are prices sourced and dated?",
      answer: "Prices appear only where a gym publishes them. Each listed amount shows how it was verified and the date it was checked. Gyms that do not publish a price are listed without one. Confirm the current amount with the gym before you visit.",
    });
  }

  faqs.push({
    question: "How can a gym claim or update a listing?",
    answer: "Gym representatives can sign in at /claim to claim a listing or submit a gym that is not listed yet. Claims are checked by hand. After verification, they can update listing details and prices; those owner-supplied facts are not independently checked. Featured listings are a separate paid option described on /for-gyms. Paying does not verify ownership.",
  });
  faqs.push({
    question: "Which disciplines does the directory list?",
    answer: "Muay Thai and kickboxing listings are live. Other disciplines are stored but not published on the site yet.",
  });

  return faqs.filter((faq) => faq.question && faq.answer && !/NaN|undefined|Infinity/.test(`${faq.question} ${faq.answer}`));
}
