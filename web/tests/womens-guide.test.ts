import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../src/lib/format";
import { pricingGuide } from "../src/lib/pricing-stats";
import { cityPath, statePath } from "../src/lib/site";
import type { GymCard, Place } from "../src/lib/types";
import { womensFaqs, womensGuide, womensGuideDescription } from "../src/lib/womens-guide";
import { gym, place } from "./fixtures";

const emptyMoney = { count: 0, median: null, min: null, max: null };

function card(over: Partial<GymCard> & Pick<GymCard, "slug" | "name">): GymCard {
  return { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, tags: [], ...over, id: over.id ?? over.slug };
}

function loc(over: Partial<Place> & Pick<Place, "slug" | "city" | "state">): Place {
  return { ...place, id: over.id ?? over.slug, lat: null, lng: null, population: null, ...over };
}

test("empty input and zero-count buckets stay at zero with null amounts, never NaN or Infinity", () => {
  const guide = womensGuide([], []);
  assert.equal(guide.gyms, 0);
  assert.equal(guide.womensCount, 0);
  assert.equal(guide.womensTrialCount, 0);
  assert.equal(guide.beginnerCount, 0);
  assert.equal(guide.kidsCount, 0);
  assert.equal(guide.fightTeamCount, 0);
  assert.deepEqual(guide.monthly, emptyMoney);
  assert.deepEqual(guide.dropIn, emptyMoney);
  assert.deepEqual(guide.states, []);
  assert.deepEqual(guide.womensGyms, []);
  const faqs = womensFaqs(guide);
  assert.equal(faqs.length, 5);
  for (const faq of faqs) {
    assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
    assert.ok(faq.answer.length > 0);
  }
  assert.doesNotMatch(womensGuideDescription(guide), /NaN|Infinity|undefined/);
  const untagged = womensGuide([card({ slug: "bare", name: "Bare" })], [place]);
  assert.equal(untagged.gyms, 1);
  assert.equal(untagged.womensCount, 0);
  assert.deepEqual(untagged.monthly, emptyMoney);
  assert.equal(untagged.states[0]?.womensCount, 0);
  assert.doesNotMatch(JSON.stringify(untagged), /NaN|Infinity/);
  const twoPrices = womensGuide([
    card({ slug: "a", name: "A", tags: ["womens"], monthly_cents: 10000, drop_in_cents: 2000 }),
    card({ slug: "b", name: "B", tags: ["womens"], monthly_cents: 20000, drop_in_cents: 3000 }),
  ], [place]);
  assert.equal(twoPrices.monthly.count, 2);
  assert.equal(twoPrices.dropIn.count, 2);
  assert.ok(twoPrices.monthly.median != null && Number.isFinite(twoPrices.monthly.median));
  assert.ok(twoPrices.dropIn.median != null && Number.isFinite(twoPrices.dropIn.median));
  assert.doesNotMatch(JSON.stringify(twoPrices), /NaN|Infinity/);
});

test("women's counts use public live gyms and stay aligned with the pricing guide total", () => {
  const rows = [
    card({ slug: "a", name: "A", tags: ["womens"], trial_cents: 0, monthly_cents: 10000, drop_in_cents: 2000 }),
    card({ slug: "b", name: "B", tags: ["womens", "beginner_friendly", "kids"], trial_cents: 2500, monthly_cents: 20000 }),
    card({ slug: "c", name: "C", tags: ["womens", "fighter_gym"], trial_cents: null, drop_in_cents: 3000 }),
    card({ slug: "d", name: "D", tags: ["fighter_gym"], trial_cents: 0 }),
    card({ slug: "e", name: "E", tags: ["womens"], trial_cents: -1, monthly_cents: 0, drop_in_cents: 0 }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, tags: ["womens"], trial_cents: 0 }),
    card({ slug: "bjj-only", name: "BJJ", styles: ["bjj"], tags: ["womens"], trial_cents: 0 }),
  ];
  const guide = womensGuide(rows, [place]);
  const pricing = pricingGuide(rows, [place]);
  assert.equal(guide.gyms, pricing.overall.gyms);
  assert.equal(guide.gyms, 5);
  assert.equal(guide.womensCount, 4);
  assert.equal(guide.womensTrialCount, 2);
  assert.equal(guide.womensFreeCount, 1);
  assert.equal(guide.womensPaidCount, 1);
  assert.equal(guide.beginnerCount, 1);
  assert.equal(guide.kidsCount, 1);
  assert.equal(guide.fightTeamCount, 1);
  assert.deepEqual(guide.monthly, { count: 2, median: 15000, min: 10000, max: 20000 });
  assert.deepEqual(guide.dropIn, { count: 2, median: 2500, min: 2000, max: 3000 });
  assert.deepEqual(guide.womensGyms.map((r) => r.gym.slug), ["a", "b", "c", "e"]);
  assert.ok(!guide.womensGyms.some((r) => r.gym.slug === "d"));
});

test("state rows link hubs for multi-city states and DC to its city page; lists every women's-class gym", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const gyms = [
    card({ slug: "arl", name: "Arl", tags: ["womens"], trial_cents: 0, place_slug: arlington.slug, city: "Arlington", state: "VA", styles: ["muay_thai"] }),
    card({ slug: "alex", name: "Alex", tags: ["womens", "fighter_gym"], trial_cents: 2000, monthly_cents: 14000, place_slug: alexandria.slug, city: "Alexandria", state: "VA", styles: ["kickboxing"] }),
    card({ slug: "dc1", name: "DC gym", tags: ["womens", "beginner_friendly"], trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC" }),
    card({ slug: "nyc1", name: "NYC gym", tags: ["womens", "kids"], trial_cents: 3500, drop_in_cents: 2500, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai", "kickboxing"] }),
    card({ slug: "nyc2", name: "NYC bare", tags: ["fighter_gym"], trial_cents: null, place_slug: nyc.slug, city: "New York", state: "NY" }),
  ];
  const guide = womensGuide(gyms, [arlington, alexandria, dc, nyc]);
  assert.deepEqual(guide.states.map((s) => s.state), ["DC", "NY", "VA"]);
  const va = guide.states.find((s) => s.state === "VA")!;
  const dcRow = guide.states.find((s) => s.state === "DC")!;
  const ny = guide.states.find((s) => s.state === "NY")!;
  assert.equal(va.href, statePath("VA"));
  assert.equal(va.gyms, 2);
  assert.equal(va.womensCount, 2);
  assert.equal(va.womensFreeCount, 1);
  assert.equal(va.jumpId, "state-va");
  assert.equal(dcRow.href, cityPath(dc));
  assert.equal(dcRow.href, "/gyms/dc/washington");
  assert.equal(ny.href, cityPath(nyc));
  assert.equal(ny.gyms, 2);
  assert.equal(ny.womensCount, 1);
  assert.equal(guide.womensGyms.length, 4);
  assert.deepEqual(va.womensGyms.map((r) => r.gym.slug), ["alex", "arl"]);
  assert.equal(va.womensGyms.find((r) => r.gym.slug === "arl")?.cityHref, "/gyms/va/arlington");
  assert.equal(va.womensGyms[0].disciplines, "Kickboxing");
  assert.deepEqual(va.womensGyms[0].extraTags, ["Fight team"]);
  assert.equal(va.womensGyms[0].monthlyCents, 14000);
  assert.equal(ny.womensGyms[0].disciplines, "Muay Thai, Kickboxing");
  assert.equal(ny.womensGyms[0].dropInCents, 2500);
  assert.deepEqual(dcRow.womensGyms[0].extraTags, ["Beginner friendly"]);
  assert.ok(!guide.womensGyms.some((r) => r.gym.slug === "nyc2"));
});

test("women's lists include every matching gym, not a capped sample", () => {
  const rows = Array.from({ length: 18 }, (_, i) => card({
    slug: `wom-${String(i).padStart(2, "0")}`,
    name: `Womens ${String(17 - i).padStart(2, "0")}`,
    tags: ["womens"],
  }));
  const guide = womensGuide(rows, [place]);
  assert.equal(guide.womensGyms.length, 18);
  assert.equal(guide.womensCount, 18);
  assert.deepEqual(guide.womensGyms.map((r) => r.gym.name), [...guide.womensGyms.map((r) => r.gym.name)].sort((a, b) => a.localeCompare(b)));
});

test("FAQs quote live women's-class counts, note the tag, and never emit NaN", () => {
  const gyms = [
    card({ slug: "a", name: "A", tags: ["womens"], trial_cents: 0, monthly_cents: 12000 }),
    card({ slug: "b", name: "B", tags: ["womens", "beginner_friendly"], trial_cents: 0 }),
    card({ slug: "c", name: "C", tags: ["womens"], trial_cents: 2500, monthly_cents: 18000 }),
    card({ slug: "d", name: "D", tags: ["fighter_gym"], trial_cents: 4000 }),
  ];
  const guide = womensGuide(gyms, [place]);
  const faqs = womensFaqs(guide);
  assert.equal(faqs.length, 5);
  assert.match(faqs[0].answer, /3 are tagged for women's classes/);
  assert.ok(guide.monthly.median != null && faqs[0].answer.includes(money(guide.monthly.median)));
  assert.match(faqs[0].answer, /Women's classes/);
  assert.match(faqs[0].answer, /confirm current women-only class days and times/i);
  assert.match(faqs[1].answer, /3 publish a free trial or paid intro/);
  assert.match(faqs[1].answer, /2 free, 1 paid intro/);
  assert.match(faqs[2].answer, /Women's classes/);
  assert.match(faqs[2].answer, /confirm current women-only class days and times/i);
  assert.match(faqs[3].answer, /1 is also tagged beginner-friendly/);
  assert.match(faqs[4].answer, /state/i);
  assert.match(womensGuideDescription(guide), /3 of 4 listed/);
  for (const faq of faqs) assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
});
