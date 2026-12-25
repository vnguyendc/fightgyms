import assert from "node:assert/strict";
import { test } from "node:test";
import { money } from "../src/lib/format";
import { gymStatePriceLines, pricingFaqs, pricingGuide, publicLiveGyms } from "../src/lib/pricing-stats";
import { cityPath, statePath } from "../src/lib/site";
import type { GymCard, Place } from "../src/lib/types";
import { gym, place } from "./fixtures";

const emptyMoney = { count: 0, median: null, min: null, max: null };

function card(over: Partial<GymCard> & Pick<GymCard, "slug" | "name">): GymCard {
  return { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, ...over, id: over.id ?? over.slug };
}

function loc(over: Partial<Place> & Pick<Place, "slug" | "city" | "state">): Place {
  return { ...place, id: over.id ?? over.slug, lat: null, lng: null, population: null, ...over };
}

test("public live filter drops samples, sample- slugs, and gyms without a live discipline", () => {
  const rows = [
    card({ slug: "live", name: "Live" }),
    card({ slug: "sample-hidden", name: "Sample", is_sample: true }),
    card({ slug: "sample-misflagged", name: "Misflagged", is_sample: false }),
    card({ slug: "bjj-only", name: "BJJ", styles: ["bjj"] }),
    card({ slug: "kb", name: "Kick", styles: ["kickboxing"] }),
  ];
  assert.deepEqual(publicLiveGyms(rows).map((g) => g.slug), ["live", "kb"]);
});

test("empty input and zero-count buckets stay at zero with null amounts, never NaN or Infinity", () => {
  const guide = pricingGuide([], []);
  assert.equal(guide.overall.gyms, 0);
  assert.deepEqual(guide.overall.monthly, emptyMoney);
  assert.deepEqual(guide.overall.dropIn, emptyMoney);
  assert.deepEqual(guide.overall.trial, { count: 0, freeCount: 0, paid: emptyMoney });
  assert.deepEqual(guide.states, []);
  assert.deepEqual(guide.cities, []);
  assert.deepEqual(guide.freeTrialGyms, []);
  assert.deepEqual(guide.monthlyGyms, []);
  const faqs = pricingFaqs(guide);
  assert.equal(faqs.length, 4);
  for (const faq of faqs) {
    assert.doesNotMatch(faq.answer, /NaN|Infinity/);
    assert.ok(faq.answer.length > 0);
  }
  const unpriced = pricingGuide([card({ slug: "bare", name: "Bare" })], [place]);
  assert.equal(unpriced.overall.gyms, 1);
  assert.deepEqual(unpriced.overall.monthly, emptyMoney);
  assert.equal(unpriced.cities.length, 0);
  assert.doesNotMatch(JSON.stringify(unpriced), /NaN|Infinity/);
});

test("monthly, drop-in, and trial stats use published amounts only; zero monthly and drop-in are ignored", () => {
  const rows = [
    card({ slug: "a", name: "A", monthly_cents: 10000, drop_in_cents: 2000, trial_cents: 0 }),
    card({ slug: "b", name: "B", monthly_cents: 20000, drop_in_cents: 3000, trial_cents: 2500 }),
    card({ slug: "c", name: "C", monthly_cents: 15000, drop_in_cents: 0, trial_cents: 4000 }),
    card({ slug: "d", name: "D", monthly_cents: 0, drop_in_cents: 2500, trial_cents: null }),
    card({ slug: "e", name: "E", monthly_cents: null, drop_in_cents: null, trial_cents: null }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, monthly_cents: 99900, drop_in_cents: 9900, trial_cents: 0 }),
  ];
  const { overall } = pricingGuide(rows, [place]);
  assert.equal(overall.gyms, 5);
  assert.deepEqual(overall.monthly, { count: 3, median: 15000, min: 10000, max: 20000 });
  assert.deepEqual(overall.dropIn, { count: 3, median: 2500, min: 2000, max: 3000 });
  assert.equal(overall.trial.count, 3);
  assert.equal(overall.trial.freeCount, 1);
  assert.deepEqual(overall.trial.paid, { count: 2, median: 3250, min: 2500, max: 4000 });
});

test("even-count medians round to the nearest cent", () => {
  const rows = [
    card({ slug: "a", name: "A", monthly_cents: 10000 }),
    card({ slug: "b", name: "B", monthly_cents: 10001 }),
  ];
  assert.equal(pricingGuide(rows, [place]).overall.monthly.median, 10001);
});

test("state rows cover listed states; DC links to its city page and multi-city states link to the hub", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const gyms = [
    card({ slug: "arl", name: "Arl", monthly_cents: 12000, place_slug: arlington.slug, city: "Arlington", state: "VA" }),
    card({ slug: "alex", name: "Alex", monthly_cents: 14000, place_slug: alexandria.slug, city: "Alexandria", state: "VA" }),
    card({ slug: "dc1", name: "DC gym", monthly_cents: 18000, drop_in_cents: 3000, trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC" }),
    card({ slug: "nyc1", name: "NYC gym", monthly_cents: 22000, place_slug: nyc.slug, city: "New York", state: "NY" }),
  ];
  const guide = pricingGuide(gyms, [arlington, alexandria, dc, nyc]);
  assert.deepEqual(guide.states.map((s) => s.state), ["DC", "NY", "VA"]);
  const va = guide.states.find((s) => s.state === "VA")!;
  const dcRow = guide.states.find((s) => s.state === "DC")!;
  const ny = guide.states.find((s) => s.state === "NY")!;
  assert.equal(va.href, statePath("VA"));
  assert.equal(va.monthly.median, 13000);
  assert.equal(dcRow.href, cityPath(dc));
  assert.equal(dcRow.href, "/gyms/dc/washington");
  assert.equal(ny.href, cityPath(nyc));
  assert.equal(dcRow.trial.freeCount, 1);
});

test("city rows need two priced gyms, sort by priced count, and skip thin or unpriced cities", () => {
  const arlington = place;
  const alexandria = loc({ slug: "alexandria-va", city: "Alexandria", state: "VA" });
  const fairfax = loc({ slug: "fairfax-va", city: "Fairfax", state: "VA" });
  const gyms = [
    card({ slug: "a1", name: "A1", monthly_cents: 10000, place_slug: arlington.slug }),
    card({ slug: "a2", name: "A2", drop_in_cents: 2500, place_slug: arlington.slug }),
    card({ slug: "a3", name: "A3", trial_cents: 0, place_slug: arlington.slug }),
    card({ slug: "x1", name: "X1", monthly_cents: 15000, place_slug: alexandria.slug, city: "Alexandria" }),
    card({ slug: "x2", name: "X2", monthly_cents: 16000, place_slug: alexandria.slug, city: "Alexandria" }),
    card({ slug: "f1", name: "F1", monthly_cents: 11000, place_slug: fairfax.slug, city: "Fairfax" }),
    card({ slug: "f2", name: "F2", place_slug: fairfax.slug, city: "Fairfax" }),
  ];
  const cities = pricingGuide(gyms, [arlington, alexandria, fairfax]).cities;
  assert.deepEqual(cities.map((c) => [c.place.slug, c.pricedGyms]), [["arlington-va", 3], ["alexandria-va", 2]]);
  assert.equal(cities[0].monthly.median, 10000);
  assert.equal(cities[0].trial.freeCount, 1);
  assert.equal(cityPath(cities[0].place), "/gyms/va/arlington");
});

test("free-trial and monthly lists cap at 16 and sort cleanly", () => {
  const trials = Array.from({ length: 18 }, (_, i) => card({
    slug: `trial-${String(i).padStart(2, "0")}`,
    name: `Trial ${String(17 - i).padStart(2, "0")}`,
    trial_cents: 0,
  }));
  const monthly = Array.from({ length: 18 }, (_, i) => card({
    slug: `month-${String(i).padStart(2, "0")}`,
    name: `Month ${String(i).padStart(2, "0")}`,
    monthly_cents: 20000 - i * 100,
  }));
  const paidTrial = card({ slug: "paid", name: "Paid trial", trial_cents: 2000, monthly_cents: null });
  const guide = pricingGuide([...trials, ...monthly, paidTrial], [place]);
  assert.equal(guide.freeTrialGyms.length, 16);
  assert.deepEqual(guide.freeTrialGyms.map((g) => g.name), [...guide.freeTrialGyms.map((g) => g.name)].sort((a, b) => a.localeCompare(b)));
  assert.equal(guide.freeTrialGyms[0].name, "Trial 00");
  assert.ok(!guide.freeTrialGyms.some((g) => g.slug === "paid"));
  assert.equal(guide.monthlyGyms.length, 16);
  assert.deepEqual(guide.monthlyGyms.map((g) => g.monthly_cents), [...guide.monthlyGyms.map((g) => g.monthly_cents)].sort((a, b) => (a ?? 0) - (b ?? 0)));
  assert.equal(guide.monthlyGyms[0].monthly_cents, 20000 - 17 * 100);
});

test("state price lines need a published gym price and at least three state gyms of that kind", () => {
  const vaGyms = [
    card({ slug: "a", name: "A", monthly_cents: 12000, drop_in_cents: 2500, state: "VA" }),
    card({ slug: "b", name: "B", monthly_cents: 16000, drop_in_cents: 3500, state: "VA" }),
    card({ slug: "c", name: "C", monthly_cents: 20000, drop_in_cents: 3000, state: "VA" }),
  ];
  const origin = vaGyms[0];
  const lines = gymStatePriceLines(origin, vaGyms, [place]);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].kind, "monthly");
  assert.equal(lines[0].median, 16000);
  assert.equal(lines[0].count, 3);
  assert.equal(lines[0].text, "Published Virginia median: $160/mo across 3 gyms that publish monthly pricing.");
  assert.equal(lines[1].kind, "drop_in");
  assert.equal(lines[1].median, 3000);
  assert.equal(lines[1].text, "Published Virginia median: $30 drop-in across 3 gyms that publish drop-in pricing.");
  assert.doesNotMatch(JSON.stringify(lines), /NaN|undefined|Infinity/);

  const thin = gymStatePriceLines(origin, vaGyms.slice(0, 2), [place]);
  assert.deepEqual(thin, []);

  const unpriced = gymStatePriceLines({ ...origin, monthly_cents: null, drop_in_cents: null }, vaGyms, [place]);
  assert.deepEqual(unpriced, []);

  const zero = gymStatePriceLines({ ...origin, monthly_cents: 0, drop_in_cents: 0 }, vaGyms, [place]);
  assert.deepEqual(zero, []);

  const samplesDoNotCount = gymStatePriceLines(origin, [
    ...vaGyms.slice(0, 2),
    card({ slug: "sample-x", name: "Sample", is_sample: true, monthly_cents: 99900, drop_in_cents: 9900, state: "VA" }),
  ], [place]);
  assert.deepEqual(samplesDoNotCount, []);
});

test("FAQs quote the live medians and free-trial count", () => {
  const dc = loc({ slug: "washington-dc", city: "Washington", state: "DC" });
  const nyc = loc({ slug: "new-york-ny", city: "New York", state: "NY" });
  const phl = loc({ slug: "philadelphia-pa", city: "Philadelphia", state: "PA" });
  const nj = loc({ slug: "jersey-city-nj", city: "Jersey City", state: "NJ" });
  const gyms = [
    card({ slug: "n1", name: "N1", monthly_cents: 20000, drop_in_cents: 3500, trial_cents: 0, place_slug: nyc.slug, city: "New York", state: "NY" }),
    card({ slug: "n2", name: "N2", monthly_cents: 24000, drop_in_cents: 4000, trial_cents: 3000, place_slug: nyc.slug, city: "New York", state: "NY" }),
    card({ slug: "d1", name: "D1", monthly_cents: 18000, drop_in_cents: 3000, trial_cents: 0, place_slug: dc.slug, city: "Washington", state: "DC" }),
    card({ slug: "d2", name: "D2", monthly_cents: 16000, place_slug: dc.slug, city: "Washington", state: "DC" }),
    card({ slug: "p1", name: "P1", monthly_cents: 14000, drop_in_cents: 2500, place_slug: phl.slug, city: "Philadelphia", state: "PA" }),
    card({ slug: "p2", name: "P2", monthly_cents: 15000, place_slug: phl.slug, city: "Philadelphia", state: "PA" }),
    card({ slug: "j1", name: "J1", monthly_cents: 13000, drop_in_cents: 2000, place_slug: nj.slug, city: "Jersey City", state: "NJ" }),
  ];
  const guide = pricingGuide(gyms, [nyc, dc, phl, nj]);
  const faqs = pricingFaqs(guide);
  assert.equal(faqs.length, 4);
  assert.ok(guide.overall.dropIn.median != null && faqs[0].answer.includes(money(guide.overall.dropIn.median)));
  assert.ok(guide.overall.monthly.median != null && faqs[1].answer.includes(money(guide.overall.monthly.median)));
  assert.match(faqs[2].answer, /2 gyms list a free trial/);
  assert.match(faqs[1].answer, /median is \$/);
  assert.match(faqs[3].answer, /New York, NY/);
  assert.match(faqs[3].answer, /Washington, DC/);
  assert.match(faqs[3].answer, /Philadelphia, PA/);
  assert.match(faqs[3].answer, /New Jersey/);
  for (const faq of faqs) assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
});
