import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDES, guideCards, homeFaqs } from "../src/lib/guides";
import type { GymCard, Place } from "../src/lib/types";
import { gym, place } from "./fixtures";

function card(over: Partial<GymCard> & Pick<GymCard, "slug" | "name">): GymCard {
  return { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, tags: [], ...over, id: over.id ?? over.slug };
}

function loc(over: Partial<Place> & Pick<Place, "slug" | "city" | "state">): Place {
  return { ...place, id: over.id ?? over.slug, lat: null, lng: null, population: null, ...over };
}

test("guide registry lists every live editorial guide", () => {
  assert.deepEqual(GUIDES.map((g) => g.href), [
    "/guides/kickboxing-gyms",
    "/guides/mma-gyms",
    "/guides/muay-thai-cost",
    "/guides/free-trial-gyms",
    "/guides/beginner-muay-thai-gyms",
    "/guides/womens-muay-thai-gyms",
    "/guides/delaware-county-pa-gyms",
  ]);
  for (const guide of GUIDES) {
    assert.ok(guide.title);
    assert.ok(guide.blurb);
  }
});

test("guide card counts reuse the same live helpers as the guide pages", () => {
  const priced = card({
    slug: "priced", name: "Priced", monthly_cents: 15000, trial_cents: 0,
    tags: ["beginner_friendly", "womens"], last_verified_at: "2026-12-01", styles: ["muay_thai", "kickboxing"],
  });
  const bare = card({ slug: "bare", name: "Bare", place_slug: "arlington-va" });
  const sample = card({ slug: "sample-hidden", name: "Sample", is_sample: true, monthly_cents: 9900, trial_cents: 0, tags: ["beginner_friendly"] });
  const cards = guideCards([priced, bare, sample], [place]);
  assert.equal(cards.length, 7);
  assert.match(cards[0].countLabel ?? "", /1 listed gym lists kickboxing/);
  assert.match(cards[1].countLabel ?? "", /No listed gym currently lists MMA/);
  assert.match(cards[2].countLabel ?? "", /1 listed gym publishes a monthly, drop-in, or trial price/);
  assert.match(cards[3].countLabel ?? "", /1 listed gym publishes a free trial/);
  assert.match(cards[4].countLabel ?? "", /1 listed gym is tagged beginner friendly/);
  assert.match(cards[5].countLabel ?? "", /1 listed gym is tagged for women's classes/);
  assert.match(cards[6].countLabel ?? "", /No listed gym currently matches a Delaware County, PA town/);
  for (const cardRow of cards) assert.doesNotMatch(cardRow.countLabel ?? "", /NaN|undefined|Infinity/);
});

test("empty input omits counts and never emit NaN; demo samples still count the rows on the page", () => {
  const emptyCards = guideCards([], []);
  assert.equal(emptyCards.length, GUIDES.length);
  for (const row of emptyCards) assert.equal(row.countLabel, null);
  const faqs = homeFaqs([], []);
  assert.ok(faqs.length >= 4 && faqs.length <= 5);
  for (const faq of faqs) {
    assert.ok(faq.question && faq.answer);
    assert.doesNotMatch(`${faq.question} ${faq.answer}`, /NaN|undefined|Infinity/);
  }
  const demo = guideCards([card({ slug: "sample-x", name: "Sample", is_sample: true, monthly_cents: 12000, styles: ["kickboxing"] })], [place]);
  assert.match(demo[0].countLabel ?? "", /1 listed gym lists kickboxing/);
  assert.match(demo[1].countLabel ?? "", /No listed gym currently lists MMA/);
  assert.match(demo[2].countLabel ?? "", /1 listed gym publishes a monthly, drop-in, or trial price/);
  assert.match(homeFaqs([card({ slug: "sample-x", name: "Sample", is_sample: true })], [place])[0].answer, /1 gym is listed/);
});

test("homepage FAQs count listed gyms, name the largest states, and stay within 4-5 questions", () => {
  const ny = loc({ slug: "brooklyn-ny", city: "Brooklyn", state: "NY" });
  const va = loc({ slug: "arlington-va", city: "Arlington", state: "VA" });
  const gyms = [
    card({ slug: "ny-a", name: "NY A", place_slug: ny.slug, state: "NY", city: "Brooklyn", monthly_cents: 16000, last_verified_at: "2026-11-02" }),
    card({ slug: "ny-b", name: "NY B", place_slug: ny.slug, state: "NY", city: "Brooklyn", trial_cents: 0 }),
    card({ slug: "va-a", name: "VA A", place_slug: va.slug, state: "VA", city: "Arlington" }),
  ];
  const faqs = homeFaqs(gyms, [ny, va]);
  assert.equal(faqs.length, 5);
  assert.match(faqs[0].answer, /3 gyms are listed in 2 cities across 2 states/);
  assert.match(faqs[0].answer, /New York and Virginia/);
  assert.match(faqs[1].answer, /New York currently has the most listed gyms \(2\)/);
  assert.match(faqs[1].answer, /Virginia \(1\)/);
  assert.match(faqs[2].answer, /2 of 3 listed gyms currently publish a monthly, drop-in, or trial price/);
  assert.match(faqs[2].answer, /latest listing check date is 2026-11-02/);
  assert.match(faqs[3].answer, /\/claim/);
  assert.match(faqs[3].answer, /\/for-gyms/);
  assert.match(faqs[4].answer, /Muay Thai and kickboxing/);
  for (const faq of faqs) assert.doesNotMatch(`${faq.question} ${faq.answer}`, /NaN|undefined|Infinity/);
});
