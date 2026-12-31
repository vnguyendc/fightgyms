import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../src/lib/format";
import { kickboxingFaqs, kickboxingGuide, kickboxingGuideDescription, isKickboxing } from "../src/lib/kickboxing-guide";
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

test("kickboxing selection uses the kickboxing style, not Muay Thai alone or Dutch Kickboxing", () => {
  assert.equal(isKickboxing({ styles: ["kickboxing"] }), true);
  assert.equal(isKickboxing({ styles: ["muay_thai", "kickboxing"] }), true);
  assert.equal(isKickboxing({ styles: ["muay_thai"] }), false);
  assert.equal(isKickboxing({ styles: ["dutch_kickboxing"] }), false);
  assert.equal(isKickboxing({ styles: ["muay_thai", "dutch_kickboxing"] }), false);
});

test("empty input and zero-count buckets stay at zero with null amounts, never NaN or Infinity", () => {
  const guide = kickboxingGuide([], []);
  assert.equal(guide.gyms, 0);
  assert.equal(guide.kickboxingCount, 0);
  assert.equal(guide.muayThaiOnlyCount, 0);
  assert.equal(guide.bothCount, 0);
  assert.equal(guide.kickboxingTrialCount, 0);
  assert.equal(guide.beginnerCount, 0);
  assert.deepEqual(guide.monthly, emptyMoney);
  assert.deepEqual(guide.dropIn, emptyMoney);
  assert.deepEqual(guide.states, []);
  assert.deepEqual(guide.kickboxingGyms, []);
  const faqs = kickboxingFaqs(guide);
  assert.equal(faqs.length, 5);
  for (const faq of faqs) {
    assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
    assert.ok(faq.answer.length > 0);
  }
  assert.doesNotMatch(kickboxingGuideDescription(guide), /NaN|Infinity|undefined/);
  const muayOnly = kickboxingGuide([card({ slug: "bare", name: "Bare", styles: ["muay_thai"] })], [place]);
  assert.equal(muayOnly.gyms, 1);
  assert.equal(muayOnly.kickboxingCount, 0);
  assert.equal(muayOnly.muayThaiOnlyCount, 1);
  assert.deepEqual(muayOnly.monthly, emptyMoney);
  assert.equal(muayOnly.states[0]?.kickboxingCount, 0);
  assert.doesNotMatch(JSON.stringify(muayOnly), /NaN|Infinity/);
});

test("kickboxing counts use public live gyms and stay aligned with the pricing guide total", () => {
  const rows = [
    card({ slug: "a", name: "A", styles: ["kickboxing"], tags: ["beginner_friendly"], trial_cents: 0, monthly_cents: 10000, drop_in_cents: 2000 }),
    card({ slug: "b", name: "B", styles: ["muay_thai", "kickboxing"], tags: ["fighter_gym", "kids"], trial_cents: 2500, monthly_cents: 20000 }),
    card({ slug: "c", name: "C", styles: ["kickboxing"], tags: ["womens"], trial_cents: null, drop_in_cents: 3000 }),
    card({ slug: "d", name: "D", styles: ["muay_thai"], tags: ["fighter_gym"], trial_cents: 0 }),
    card({ slug: "e", name: "E", styles: ["kickboxing"], trial_cents: -1, monthly_cents: 0, drop_in_cents: 0 }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, styles: ["kickboxing"], trial_cents: 0 }),
    card({ slug: "bjj-only", name: "BJJ", styles: ["bjj"], trial_cents: 0 }),
    card({ slug: "dutch", name: "Dutch", styles: ["muay_thai", "dutch_kickboxing"], trial_cents: 0 }),
  ];
  const guide = kickboxingGuide(rows, [place]);
  const pricing = pricingGuide(rows, [place]);
  assert.equal(guide.gyms, pricing.overall.gyms);
  assert.equal(guide.gyms, 6);
  assert.equal(guide.kickboxingCount, 4);
  assert.equal(guide.muayThaiOnlyCount, 2);
  assert.equal(guide.bothCount, 1);
  assert.equal(guide.kickboxingTrialCount, 2);
  assert.equal(guide.kickboxingFreeCount, 1);
  assert.equal(guide.kickboxingPaidCount, 1);
  assert.equal(guide.beginnerCount, 1);
  assert.equal(guide.kidsCount, 1);
  assert.equal(guide.womensCount, 1);
  assert.equal(guide.fightTeamCount, 1);
  assert.deepEqual(guide.monthly, { count: 2, median: 15000, min: 10000, max: 20000 });
  assert.deepEqual(guide.dropIn, { count: 2, median: 2500, min: 2000, max: 3000 });
  assert.deepEqual(guide.kickboxingGyms.map((r) => r.gym.slug), ["a", "b", "c", "e"]);
  assert.ok(!guide.kickboxingGyms.some((r) => r.gym.slug === "d" || r.gym.slug === "dutch"));
});

test("state rows link hubs for multi-city states and DC to its city page; lists every kickboxing gym by city", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const gyms = [
    card({ slug: "arl", name: "Arl", trial_cents: 0, place_slug: arlington.slug, city: "Arlington", state: "VA", styles: ["muay_thai"] }),
    card({ slug: "alex", name: "Alex", tags: ["fighter_gym"], trial_cents: 2000, monthly_cents: 14000, place_slug: alexandria.slug, city: "Alexandria", state: "VA", styles: ["kickboxing"] }),
    card({ slug: "dc1", name: "DC gym", tags: ["womens"], trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC", styles: ["kickboxing", "muay_thai"] }),
    card({ slug: "nyc1", name: "NYC gym", tags: ["kids"], trial_cents: 3500, drop_in_cents: 2500, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai", "kickboxing"] }),
    card({ slug: "nyc2", name: "NYC bare", tags: ["fighter_gym"], trial_cents: null, place_slug: nyc.slug, city: "New York", state: "NY", styles: ["muay_thai"] }),
  ];
  const guide = kickboxingGuide(gyms, [arlington, alexandria, dc, nyc]);
  assert.deepEqual(guide.states.map((s) => s.state), ["DC", "NY", "VA"]);
  const va = guide.states.find((s) => s.state === "VA")!;
  const dcRow = guide.states.find((s) => s.state === "DC")!;
  const ny = guide.states.find((s) => s.state === "NY")!;
  assert.equal(va.href, statePath("VA"));
  assert.equal(va.gyms, 2);
  assert.equal(va.kickboxingCount, 1);
  assert.equal(va.kickboxingFreeCount, 0);
  assert.deepEqual(va.cities.map((c) => c.city), ["Alexandria"]);
  assert.equal(va.cities[0].href, "/gyms/va/alexandria");
  assert.equal(dcRow.href, cityPath(dc));
  assert.equal(dcRow.href, "/gyms/dc/washington");
  assert.equal(ny.href, cityPath(nyc));
  assert.equal(ny.gyms, 2);
  assert.equal(ny.kickboxingCount, 1);
  assert.equal(guide.kickboxingGyms.length, 3);
  assert.deepEqual(va.kickboxingGyms.map((r) => r.gym.slug), ["alex"]);
  assert.equal(va.kickboxingGyms[0].cityHref, "/gyms/va/alexandria");
  assert.equal(va.kickboxingGyms[0].disciplines, "Kickboxing");
  assert.deepEqual(va.kickboxingGyms[0].extraTags, ["Fight team"]);
  assert.equal(va.kickboxingGyms[0].monthlyCents, 14000);
  assert.equal(ny.kickboxingGyms[0].disciplines, "Muay Thai, Kickboxing");
  assert.equal(ny.kickboxingGyms[0].dropInCents, 2500);
  assert.deepEqual(dcRow.kickboxingGyms[0].extraTags, ["Women's classes"]);
  assert.ok(!guide.kickboxingGyms.some((r) => r.gym.slug === "arl" || r.gym.slug === "nyc2"));
});

test("kickboxing lists include every matching gym, not a capped sample", () => {
  const rows = Array.from({ length: 18 }, (_, i) => card({
    slug: `kb-${String(i).padStart(2, "0")}`,
    name: `Kick ${String(17 - i).padStart(2, "0")}`,
    styles: ["kickboxing"],
  }));
  const guide = kickboxingGuide(rows, [place]);
  assert.equal(guide.kickboxingGyms.length, 18);
  assert.equal(guide.kickboxingCount, 18);
  assert.deepEqual(guide.kickboxingGyms.map((r) => r.gym.name), [...guide.kickboxingGyms.map((r) => r.gym.name)].sort((a, b) => a.localeCompare(b)));
});

test("FAQs quote live kickboxing counts, state the selection rule, and never emit NaN", () => {
  const gyms = [
    card({ slug: "a", name: "A", styles: ["kickboxing"], tags: ["beginner_friendly"], trial_cents: 0, monthly_cents: 12000 }),
    card({ slug: "b", name: "B", styles: ["muay_thai", "kickboxing"], tags: ["fighter_gym"], trial_cents: 0 }),
    card({ slug: "c", name: "C", styles: ["kickboxing"], trial_cents: 2500, monthly_cents: 18000 }),
    card({ slug: "d", name: "D", styles: ["muay_thai"], tags: ["fighter_gym"], trial_cents: 4000 }),
  ];
  const guide = kickboxingGuide(gyms, [place]);
  const faqs = kickboxingFaqs(guide);
  assert.equal(faqs.length, 5);
  assert.match(faqs[0].answer, /3 list Kickboxing/);
  assert.ok(guide.monthly.median != null && faqs[0].answer.includes(money(guide.monthly.median)));
  assert.match(faqs[1].answer, /Muay Thai is stored as its own discipline/);
  assert.match(faqs[1].answer, /1 lists Muay Thai without Kickboxing/);
  assert.match(faqs[1].answer, /1 lists both/);
  assert.match(faqs[2].answer, /3 publish a free trial or paid intro/);
  assert.match(faqs[2].answer, /2 free, 1 paid intro/);
  assert.match(faqs[3].answer, /1 is tagged beginner-friendly/);
  assert.match(faqs[4].answer, /state/i);
  assert.match(kickboxingGuideDescription(guide), /3 of 4 listed/);
  assert.match(kickboxingGuideDescription(guide), /Muay Thai-only listings are not included/);
  for (const faq of faqs) assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
});
