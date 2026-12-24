import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../src/lib/format";
import { beginnerFaqs, beginnerGuide, beginnerGuideDescription } from "../src/lib/beginner-guide";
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

test("empty input and zero-count buckets stay at zero with null amounts, never NaN or Infinity", () => {
  const guide = beginnerGuide([], []);
  assert.equal(guide.gyms, 0);
  assert.equal(guide.beginnerCount, 0);
  assert.equal(guide.beginnerTrialCount, 0);
  assert.equal(guide.fightTeamCount, 0);
  assert.equal(guide.kidsCount, 0);
  assert.equal(guide.womensCount, 0);
  assert.deepEqual(guide.monthly, emptyMoney);
  assert.deepEqual(guide.dropIn, emptyMoney);
  assert.deepEqual(guide.states, []);
  assert.deepEqual(guide.beginnerGyms, []);
  const faqs = beginnerFaqs(guide);
  assert.equal(faqs.length, 5);
  for (const faq of faqs) {
    assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
    assert.ok(faq.answer.length > 0);
  }
  assert.doesNotMatch(beginnerGuideDescription(guide), /NaN|Infinity|undefined/);
  const untagged = beginnerGuide([card({ slug: "bare", name: "Bare" })], [place]);
  assert.equal(untagged.gyms, 1);
  assert.equal(untagged.beginnerCount, 0);
  assert.deepEqual(untagged.monthly, emptyMoney);
  assert.equal(untagged.states[0]?.beginnerCount, 0);
  assert.doesNotMatch(JSON.stringify(untagged), /NaN|Infinity/);
});

test("beginner counts use public live gyms and stay aligned with the pricing guide total", () => {
  const rows = [
    card({ slug: "a", name: "A", tags: ["beginner_friendly"], trial_cents: 0, monthly_cents: 10000, drop_in_cents: 2000 }),
    card({ slug: "b", name: "B", tags: ["beginner_friendly", "fighter_gym", "kids"], trial_cents: 2500, monthly_cents: 20000 }),
    card({ slug: "c", name: "C", tags: ["beginner_friendly", "womens"], trial_cents: null, drop_in_cents: 3000 }),
    card({ slug: "d", name: "D", tags: ["fighter_gym"], trial_cents: 0 }),
    card({ slug: "e", name: "E", tags: ["beginner_friendly"], trial_cents: -1, monthly_cents: 0, drop_in_cents: 0 }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, tags: ["beginner_friendly"], trial_cents: 0 }),
    card({ slug: "bjj-only", name: "BJJ", styles: ["bjj"], tags: ["beginner_friendly"], trial_cents: 0 }),
  ];
  const guide = beginnerGuide(rows, [place]);
  const pricing = pricingGuide(rows, [place]);
  assert.equal(guide.gyms, pricing.overall.gyms);
  assert.equal(guide.gyms, 5);
  assert.equal(guide.beginnerCount, 4);
  assert.equal(guide.beginnerTrialCount, 2);
  assert.equal(guide.beginnerFreeCount, 1);
  assert.equal(guide.beginnerPaidCount, 1);
  assert.equal(guide.fightTeamCount, 1);
  assert.equal(guide.kidsCount, 1);
  assert.equal(guide.womensCount, 1);
  assert.deepEqual(guide.monthly, { count: 2, median: 15000, min: 10000, max: 20000 });
  assert.deepEqual(guide.dropIn, { count: 2, median: 2500, min: 2000, max: 3000 });
  assert.deepEqual(guide.beginnerGyms.map((r) => r.gym.slug), ["a", "b", "c", "e"]);
  assert.ok(!guide.beginnerGyms.some((r) => r.gym.slug === "d"));
});

test("state rows link hubs for multi-city states and DC to its city page; lists every beginner gym", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const gyms = [
    card({ slug: "arl", name: "Arl", tags: ["beginner_friendly"], trial_cents: 0, place_slug: arlington.slug, city: "Arlington", state: "VA", styles: ["muay_thai"] }),
    card({ slug: "alex", name: "Alex", tags: ["beginner_friendly", "fighter_gym"], trial_cents: 2000, monthly_cents: 14000, place_slug: alexandria.slug, city: "Alexandria", state: "VA", styles: ["kickboxing"] }),
    card({ slug: "dc1", name: "DC gym", tags: ["beginner_friendly", "womens"], trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC" }),
    card({ slug: "nyc1", name: "NYC gym", tags: ["beginner_friendly", "kids"], trial_cents: 3500, drop_in_cents: 2500, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai", "kickboxing"] }),
    card({ slug: "nyc2", name: "NYC bare", tags: ["fighter_gym"], trial_cents: null, place_slug: nyc.slug, city: "New York", state: "NY" }),
  ];
  const guide = beginnerGuide(gyms, [arlington, alexandria, dc, nyc]);
  assert.deepEqual(guide.states.map((s) => s.state), ["DC", "NY", "VA"]);
  const va = guide.states.find((s) => s.state === "VA")!;
  const dcRow = guide.states.find((s) => s.state === "DC")!;
  const ny = guide.states.find((s) => s.state === "NY")!;
  assert.equal(va.href, statePath("VA"));
  assert.equal(va.gyms, 2);
  assert.equal(va.beginnerCount, 2);
  assert.equal(va.beginnerFreeCount, 1);
  assert.equal(dcRow.href, cityPath(dc));
  assert.equal(dcRow.href, "/gyms/dc/washington");
  assert.equal(ny.href, cityPath(nyc));
  assert.equal(ny.gyms, 2);
  assert.equal(ny.beginnerCount, 1);
  assert.equal(guide.beginnerGyms.length, 4);
  assert.deepEqual(va.beginnerGyms.map((r) => r.gym.slug), ["alex", "arl"]);
  assert.equal(va.beginnerGyms.find((r) => r.gym.slug === "arl")?.cityHref, "/gyms/va/arlington");
  assert.equal(va.beginnerGyms[0].disciplines, "Kickboxing");
  assert.deepEqual(va.beginnerGyms[0].extraTags, ["Fight team"]);
  assert.equal(va.beginnerGyms[0].monthlyCents, 14000);
  assert.equal(ny.beginnerGyms[0].disciplines, "Muay Thai, Kickboxing");
  assert.equal(ny.beginnerGyms[0].dropInCents, 2500);
  assert.deepEqual(dcRow.beginnerGyms[0].extraTags, ["Women's classes"]);
  assert.ok(!guide.beginnerGyms.some((r) => r.gym.slug === "nyc2"));
});

test("beginner lists include every matching gym, not a capped sample", () => {
  const rows = Array.from({ length: 18 }, (_, i) => card({
    slug: `beg-${String(i).padStart(2, "0")}`,
    name: `Beginner ${String(17 - i).padStart(2, "0")}`,
    tags: ["beginner_friendly"],
  }));
  const guide = beginnerGuide(rows, [place]);
  assert.equal(guide.beginnerGyms.length, 18);
  assert.equal(guide.beginnerCount, 18);
  assert.deepEqual(guide.beginnerGyms.map((r) => r.gym.name), [...guide.beginnerGyms.map((r) => r.gym.name)].sort((a, b) => a.localeCompare(b)));
});

test("FAQs quote live beginner counts and never emit NaN", () => {
  const gyms = [
    card({ slug: "a", name: "A", tags: ["beginner_friendly"], trial_cents: 0, monthly_cents: 12000 }),
    card({ slug: "b", name: "B", tags: ["beginner_friendly", "fighter_gym"], trial_cents: 0 }),
    card({ slug: "c", name: "C", tags: ["beginner_friendly"], trial_cents: 2500, monthly_cents: 18000 }),
    card({ slug: "d", name: "D", tags: ["fighter_gym"], trial_cents: 4000 }),
  ];
  const guide = beginnerGuide(gyms, [place]);
  const faqs = beginnerFaqs(guide);
  assert.equal(faqs.length, 5);
  assert.match(faqs[0].answer, /3 are tagged beginner-friendly/);
  assert.ok(guide.monthly.median != null && faqs[0].answer.includes(money(guide.monthly.median)));
  assert.match(faqs[1].answer, /3 publish a free trial or paid intro/);
  assert.match(faqs[1].answer, /2 free, 1 paid intro/);
  assert.match(faqs[2].answer, /hand wraps and gloves/i);
  assert.match(faqs[3].answer, /1 also lists a fight team/);
  assert.match(faqs[4].answer, /state/i);
  assert.match(beginnerGuideDescription(guide), /3 of 4 listed/);
  for (const faq of faqs) assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
});
