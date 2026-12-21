import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../src/lib/format";
import { pricingGuide } from "../src/lib/pricing-stats";
import { cityPath, statePath } from "../src/lib/site";
import { trialFaqs, trialGuide } from "../src/lib/trial-guide";
import type { GymCard, Place } from "../src/lib/types";
import { gym, place } from "./fixtures";

const emptyMoney = { count: 0, median: null, min: null, max: null };

function card(over: Partial<GymCard> & Pick<GymCard, "slug" | "name">): GymCard {
  return { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, ...over, id: over.id ?? over.slug };
}

function loc(over: Partial<Place> & Pick<Place, "slug" | "city" | "state">): Place {
  return { ...place, id: over.id ?? over.slug, lat: null, lng: null, population: null, ...over };
}

test("empty input and zero-count buckets stay at zero with null amounts, never NaN or Infinity", () => {
  const guide = trialGuide([], []);
  assert.equal(guide.gyms, 0);
  assert.equal(guide.freeCount, 0);
  assert.deepEqual(guide.paid, emptyMoney);
  assert.deepEqual(guide.states, []);
  assert.deepEqual(guide.freeGyms, []);
  assert.deepEqual(guide.paidGyms, []);
  const faqs = trialFaqs(guide);
  assert.equal(faqs.length, 4);
  for (const faq of faqs) {
    assert.doesNotMatch(faq.answer, /NaN|Infinity/);
    assert.ok(faq.answer.length > 0);
  }
  const unpriced = trialGuide([card({ slug: "bare", name: "Bare" })], [place]);
  assert.equal(unpriced.gyms, 1);
  assert.equal(unpriced.freeCount, 0);
  assert.deepEqual(unpriced.paid, emptyMoney);
  assert.equal(unpriced.states[0]?.freeCount, 0);
  assert.doesNotMatch(JSON.stringify(unpriced), /NaN|Infinity/);
});

test("free-trial and paid-intro counts match the pricing guide exactly", () => {
  const rows = [
    card({ slug: "a", name: "A", trial_cents: 0 }),
    card({ slug: "b", name: "B", trial_cents: 2500 }),
    card({ slug: "c", name: "C", trial_cents: 4000 }),
    card({ slug: "d", name: "D", trial_cents: null }),
    card({ slug: "e", name: "E", trial_cents: -1 }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, trial_cents: 0 }),
    card({ slug: "bjj-only", name: "BJJ", styles: ["bjj"], trial_cents: 0 }),
  ];
  const trials = trialGuide(rows, [place]);
  const pricing = pricingGuide(rows, [place]);
  assert.equal(trials.gyms, pricing.overall.gyms);
  assert.equal(trials.freeCount, pricing.overall.trial.freeCount);
  assert.deepEqual(trials.paid, pricing.overall.trial.paid);
  assert.equal(trials.freeCount, 1);
  assert.equal(trials.paid.count, 2);
  assert.equal(trials.paid.median, 3250);
  assert.deepEqual(trials.freeGyms.map((r) => r.gym.slug), ["a"]);
  assert.deepEqual(trials.paidGyms.map((r) => r.gym.slug), ["b", "c"]);
});

test("state rows link hubs for multi-city states and DC to its city page; lists every trial gym", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const gyms = [
    card({ slug: "arl", name: "Arl", trial_cents: 0, place_slug: arlington.slug, city: "Arlington", state: "VA", styles: ["muay_thai"] }),
    card({ slug: "alex", name: "Alex", trial_cents: 2000, place_slug: alexandria.slug, city: "Alexandria", state: "VA", styles: ["kickboxing"] }),
    card({ slug: "dc1", name: "DC gym", trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC" }),
    card({ slug: "nyc1", name: "NYC gym", trial_cents: 3500, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai", "kickboxing"] }),
    card({ slug: "nyc2", name: "NYC bare", trial_cents: null, place_slug: nyc.slug, city: "New York", state: "NY" }),
  ];
  const guide = trialGuide(gyms, [arlington, alexandria, dc, nyc]);
  assert.deepEqual(guide.states.map((s) => s.state), ["DC", "NY", "VA"]);
  const va = guide.states.find((s) => s.state === "VA")!;
  const dcRow = guide.states.find((s) => s.state === "DC")!;
  const ny = guide.states.find((s) => s.state === "NY")!;
  assert.equal(va.href, statePath("VA"));
  assert.equal(va.freeCount, 1);
  assert.equal(va.paidCount, 1);
  assert.equal(dcRow.href, cityPath(dc));
  assert.equal(dcRow.href, "/gyms/dc/washington");
  assert.equal(ny.href, cityPath(nyc));
  assert.equal(ny.paid.median, 3500);
  assert.equal(guide.freeGyms.length, 2);
  assert.equal(guide.paidGyms.length, 2);
  assert.equal(va.freeGyms[0].cityHref, "/gyms/va/arlington");
  assert.equal(va.paidGyms[0].disciplines, "Kickboxing");
  assert.equal(ny.paidGyms[0].disciplines, "Muay Thai, Kickboxing");
  assert.ok(!guide.freeGyms.some((r) => r.gym.slug === "nyc2"));
});

test("trial lists include every matching gym, not a capped sample", () => {
  const trials = Array.from({ length: 18 }, (_, i) => card({
    slug: `trial-${String(i).padStart(2, "0")}`,
    name: `Trial ${String(17 - i).padStart(2, "0")}`,
    trial_cents: 0,
  }));
  const paid = Array.from({ length: 18 }, (_, i) => card({
    slug: `paid-${String(i).padStart(2, "0")}`,
    name: `Paid ${String(i).padStart(2, "0")}`,
    trial_cents: 1000 + i,
  }));
  const guide = trialGuide([...trials, ...paid], [place]);
  assert.equal(guide.freeGyms.length, 18);
  assert.equal(guide.paidGyms.length, 18);
  assert.equal(guide.freeCount, 18);
  assert.equal(guide.paid.count, 18);
  assert.deepEqual(guide.freeGyms.map((r) => r.gym.name), [...guide.freeGyms.map((r) => r.gym.name)].sort((a, b) => a.localeCompare(b)));
});

test("FAQs quote live free and paid counts and never emit NaN", () => {
  const gyms = [
    card({ slug: "a", name: "A", trial_cents: 0 }),
    card({ slug: "b", name: "B", trial_cents: 0 }),
    card({ slug: "c", name: "C", trial_cents: 2500 }),
    card({ slug: "d", name: "D", trial_cents: 4000 }),
  ];
  const guide = trialGuide(gyms, [place]);
  const faqs = trialFaqs(guide);
  assert.equal(faqs.length, 4);
  assert.match(faqs[0].answer, /2 list a free trial/);
  assert.match(faqs[0].answer, /2 list a paid intro/);
  assert.ok(guide.paid.median != null && faqs[0].answer.includes(money(guide.paid.median)));
  assert.match(faqs[1].answer, /hand wraps and gloves/i);
  assert.match(faqs[2].answer, /\$0 intro/);
  assert.match(faqs[3].answer, /confirm/i);
  for (const faq of faqs) assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
});
