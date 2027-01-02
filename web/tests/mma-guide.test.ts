import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../src/lib/format";
import { affordableMmaGyms, isMma, mmaFaqs, mmaGuide, mmaGuideDescription } from "../src/lib/mma-guide";
import { pricingGuide } from "../src/lib/pricing-stats";
import { cityPath, statePath } from "../src/lib/site";
import type { GymCard, Place } from "../src/lib/types";
import { gym, place } from "./fixtures";

const emptyMoney = { count: 0, median: null, min: null, max: null };

function card(over: Partial<GymCard> & Pick<GymCard, "slug" | "name">): GymCard {
  return { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, tags: [], ...over, id: over.id ?? over.slug };
}

function loc(over: Partial<Place> & Pick<Place, "slug" | "city" | "state">): Place {
  return { ...place, id: over.id ?? over.slug, lat: null, lng: null, population: null, ...over };
}

test("MMA selection uses the mma style, not BJJ, wrestling, or Muay Thai alone", () => {
  assert.equal(isMma({ styles: ["mma"] }), true);
  assert.equal(isMma({ styles: ["muay_thai", "mma"] }), true);
  assert.equal(isMma({ styles: ["kickboxing", "bjj", "mma"] }), true);
  assert.equal(isMma({ styles: ["muay_thai"] }), false);
  assert.equal(isMma({ styles: ["bjj"] }), false);
  assert.equal(isMma({ styles: ["wrestling"] }), false);
  assert.equal(isMma({ styles: ["muay_thai", "bjj", "wrestling"] }), false);
});

test("empty input and zero-count buckets stay at zero with null amounts, never NaN or Infinity", () => {
  const guide = mmaGuide([], []);
  assert.equal(guide.gyms, 0);
  assert.equal(guide.mmaCount, 0);
  assert.equal(guide.mmaTrialCount, 0);
  assert.equal(guide.beginnerCount, 0);
  assert.deepEqual(guide.monthly, emptyMoney);
  assert.deepEqual(guide.dropIn, emptyMoney);
  assert.deepEqual(guide.states, []);
  assert.deepEqual(guide.mmaGyms, []);
  assert.deepEqual(guide.affordableGyms, []);
  const faqs = mmaFaqs(guide);
  assert.ok(faqs.length >= 5 && faqs.length <= 6);
  for (const faq of faqs) {
    assert.doesNotMatch(`${faq.question} ${faq.answer}`, /NaN|Infinity|undefined/);
    assert.ok(faq.answer.length > 0);
  }
  assert.doesNotMatch(mmaGuideDescription(guide), /NaN|Infinity|undefined/);
  const muayOnly = mmaGuide([card({ slug: "bare", name: "Bare", styles: ["muay_thai"] })], [place]);
  assert.equal(muayOnly.gyms, 1);
  assert.equal(muayOnly.mmaCount, 0);
  assert.deepEqual(muayOnly.monthly, emptyMoney);
  assert.equal(muayOnly.states[0]?.mmaCount, 0);
  assert.deepEqual(muayOnly.affordableGyms, []);
  assert.doesNotMatch(JSON.stringify(muayOnly), /NaN|Infinity/);
});

test("MMA counts use public live gyms and stay aligned with the pricing guide total", () => {
  const rows = [
    card({ slug: "a", name: "A", styles: ["mma", "muay_thai"], tags: ["beginner_friendly"], trial_cents: 0, monthly_cents: 10000, drop_in_cents: 2000 }),
    card({ slug: "b", name: "B", styles: ["kickboxing", "mma", "bjj"], tags: ["fighter_gym", "kids"], trial_cents: 2500, monthly_cents: 20000 }),
    card({ slug: "c", name: "C", styles: ["muay_thai", "mma"], tags: ["womens"], trial_cents: null, drop_in_cents: 3000 }),
    card({ slug: "d", name: "D", styles: ["muay_thai"], tags: ["fighter_gym"], trial_cents: 0 }),
    card({ slug: "e", name: "E", styles: ["kickboxing", "mma"], trial_cents: -1, monthly_cents: 0, drop_in_cents: 0 }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, styles: ["muay_thai", "mma"], trial_cents: 0 }),
    card({ slug: "bjj-only", name: "BJJ", styles: ["bjj"], trial_cents: 0 }),
    card({ slug: "mma-only", name: "MMA only", styles: ["mma"], trial_cents: 0 }),
  ];
  const guide = mmaGuide(rows, [place]);
  const pricing = pricingGuide(rows, [place]);
  assert.equal(guide.gyms, pricing.overall.gyms);
  assert.equal(guide.gyms, 5);
  assert.equal(guide.mmaCount, 4);
  assert.equal(guide.mmaTrialCount, 2);
  assert.equal(guide.mmaFreeCount, 1);
  assert.equal(guide.mmaPaidCount, 1);
  assert.equal(guide.beginnerCount, 1);
  assert.equal(guide.kidsCount, 1);
  assert.equal(guide.womensCount, 1);
  assert.equal(guide.fightTeamCount, 1);
  assert.deepEqual(guide.monthly, { count: 2, median: 15000, min: 10000, max: 20000 });
  assert.deepEqual(guide.dropIn, { count: 2, median: 2500, min: 2000, max: 3000 });
  assert.deepEqual(guide.mmaGyms.map((r) => r.gym.slug), ["a", "b", "c", "e"]);
  assert.ok(!guide.mmaGyms.some((r) => r.gym.slug === "d" || r.gym.slug === "bjj-only" || r.gym.slug === "mma-only" || r.gym.slug === "sample-x"));
  assert.deepEqual(guide.affordableGyms.map((r) => r.gym.slug), ["a", "b"]);
  assert.deepEqual(affordableMmaGyms(guide).map((r) => r.monthlyCents), [10000, 20000]);
});

test("state rows link hubs for multi-city states and DC to its city page; lists every MMA gym by city", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const vienna = loc({ slug: "vienna-va", city: "Vienna", state: "VA" });
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const gyms = [
    card({ slug: "arl", name: "Arl", trial_cents: 0, place_slug: arlington.slug, city: "Arlington", state: "VA", styles: ["muay_thai"] }),
    card({ slug: "alex", name: "Alex", tags: ["fighter_gym"], trial_cents: 2000, monthly_cents: 14000, place_slug: alexandria.slug, city: "Alexandria", state: "VA", styles: ["mma", "muay_thai"] }),
    card({ slug: "vienna", name: "Vienna MMA", trial_cents: 0, place_slug: vienna.slug, city: "Vienna", state: "VA", styles: ["kickboxing", "mma"] }),
    card({ slug: "dc1", name: "DC gym", tags: ["womens"], trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC", styles: ["mma", "muay_thai"] }),
    card({ slug: "nyc1", name: "NYC gym", tags: ["kids"], trial_cents: 3500, drop_in_cents: 2500, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai", "mma", "bjj"] }),
    card({ slug: "nyc2", name: "NYC bare", tags: ["fighter_gym"], trial_cents: null, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai"] }),
  ];
  const guide = mmaGuide(gyms, [arlington, alexandria, vienna, dc, nyc]);
  assert.deepEqual(guide.states.map((s) => s.state), ["DC", "NY", "VA"]);
  const va = guide.states.find((s) => s.state === "VA")!;
  const dcRow = guide.states.find((s) => s.state === "DC")!;
  const ny = guide.states.find((s) => s.state === "NY")!;
  assert.equal(va.href, statePath("VA"));
  assert.equal(va.gyms, 3);
  assert.equal(va.mmaCount, 2);
  assert.equal(va.mmaFreeCount, 1);
  assert.deepEqual(va.cities.map((c) => c.city), ["Alexandria", "Vienna"]);
  assert.equal(va.cities[0].href, "/gyms/va/alexandria");
  assert.equal(va.cities[1].href, null);
  assert.equal(dcRow.href, cityPath(dc));
  assert.equal(dcRow.href, "/gyms/dc/washington");
  assert.equal(ny.href, cityPath(nyc));
  assert.equal(ny.gyms, 2);
  assert.equal(ny.mmaCount, 1);
  assert.equal(guide.mmaGyms.length, 4);
  assert.deepEqual(va.mmaGyms.map((r) => r.gym.slug), ["alex", "vienna"]);
  assert.equal(va.mmaGyms[0].cityHref, "/gyms/va/alexandria");
  assert.equal(va.mmaGyms[0].disciplines, "MMA, Muay Thai");
  assert.deepEqual(va.mmaGyms[0].extraTags, ["Fight team"]);
  assert.equal(va.mmaGyms[0].monthlyCents, 14000);
  assert.equal(va.mmaGyms[1].cityHref, null);
  assert.equal(ny.mmaGyms[0].disciplines, "Muay Thai, MMA, BJJ");
  assert.equal(ny.mmaGyms[0].dropInCents, 2500);
  assert.equal(ny.cities[0].href, "/gyms/ny/new-york");
  assert.deepEqual(dcRow.mmaGyms[0].extraTags, ["Women's classes"]);
  assert.ok(!guide.mmaGyms.some((r) => r.gym.slug === "arl" || r.gym.slug === "nyc2"));
});

test("MMA lists include every matching gym, not a capped sample", () => {
  const rows = Array.from({ length: 18 }, (_, i) => card({
    slug: `mma-${String(i).padStart(2, "0")}`,
    name: `MMA ${String(17 - i).padStart(2, "0")}`,
    styles: ["muay_thai", "mma"],
  }));
  const guide = mmaGuide(rows, [place]);
  assert.equal(guide.mmaGyms.length, 18);
  assert.equal(guide.mmaCount, 18);
  assert.deepEqual(guide.mmaGyms.map((r) => r.gym.name), [...guide.mmaGyms.map((r) => r.gym.name)].sort((a, b) => a.localeCompare(b)));
});

test("affordable MMA gyms are those with a published monthly price, cheapest first", () => {
  const rows = [
    card({ slug: "mid", name: "Mid", styles: ["muay_thai", "mma"], monthly_cents: 15000 }),
    card({ slug: "cheap", name: "Cheap", styles: ["kickboxing", "mma"], monthly_cents: 9000 }),
    card({ slug: "dear", name: "Dear", styles: ["muay_thai", "mma"], monthly_cents: 22000 }),
    card({ slug: "noprice", name: "No price", styles: ["muay_thai", "mma"], monthly_cents: null }),
    card({ slug: "zero", name: "Zero", styles: ["muay_thai", "mma"], monthly_cents: 0 }),
    card({ slug: "muay", name: "Muay", styles: ["muay_thai"], monthly_cents: 5000 }),
  ];
  const guide = mmaGuide(rows, [place]);
  assert.deepEqual(guide.affordableGyms.map((r) => r.gym.slug), ["cheap", "mid", "dear"]);
  assert.equal(guide.affordableGyms[0].monthlyCents, 9000);
  const none = mmaGuide([card({ slug: "bare", name: "Bare", styles: ["muay_thai", "mma"] })], [place]);
  assert.deepEqual(none.affordableGyms, []);
});

test("FAQs quote live MMA counts, monthly median and range, and never emit NaN", () => {
  const gyms = [
    card({ slug: "a", name: "A", styles: ["muay_thai", "mma"], tags: ["beginner_friendly"], trial_cents: 0, monthly_cents: 12000 }),
    card({ slug: "b", name: "B", styles: ["kickboxing", "mma"], tags: ["fighter_gym"], trial_cents: 0 }),
    card({ slug: "c", name: "C", styles: ["muay_thai", "mma"], trial_cents: 2500, monthly_cents: 18000 }),
    card({ slug: "d", name: "D", styles: ["muay_thai"], tags: ["fighter_gym"], trial_cents: 4000 }),
  ];
  const guide = mmaGuide(gyms, [place]);
  const faqs = mmaFaqs(guide);
  assert.ok(faqs.length >= 5 && faqs.length <= 6);
  assert.match(faqs[0].answer, /3 list MMA/);
  const cost = faqs.find((faq) => /cost/i.test(faq.question));
  assert.ok(cost);
  assert.ok(guide.monthly.median != null && cost!.answer.includes(money(guide.monthly.median)));
  assert.match(cost!.answer, /\$120/);
  assert.match(cost!.answer, /\$180/);
  assert.match(mmaGuideDescription(guide), /3 of 4 listed/);
  assert.match(mmaGuideDescription(guide), /MMA/);
  for (const faq of faqs) assert.doesNotMatch(`${faq.question} ${faq.answer}`, /NaN|Infinity|undefined/);
});
