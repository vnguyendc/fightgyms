import assert from "node:assert/strict";
import { test } from "node:test";
import {
  delawareCountyFaqs,
  delawareCountyGuide,
  delawareCountyGuideDescription,
  delawareCountyIntro,
  isDelawareCountyGym,
  nearbyTownCopy,
} from "../src/lib/delaware-county-guide";
import type { GymCard, Place } from "../src/lib/types";
import { gym, place } from "./fixtures";

function card(over: Partial<GymCard> & Pick<GymCard, "slug" | "name">): GymCard {
  return { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, tags: [], ...over, id: over.id ?? over.slug };
}

function loc(over: Partial<Place> & Pick<Place, "slug" | "city" | "state">): Place {
  return { ...place, id: over.id ?? over.slug, lat: null, lng: null, population: null, ...over };
}

const springfield = loc({ slug: "springfield-pa", city: "Springfield", state: "PA", lat: 39.93, lng: -75.32 });
const folsom = loc({ slug: "folsom-pa", city: "Folsom", state: "PA" });
const philadelphia = loc({ slug: "philadelphia-pa", city: "Philadelphia", state: "PA", lat: 39.95, lng: -75.16 });
const malvern = loc({ slug: "malvern-pa", city: "Malvern", state: "PA", lat: 40.04, lng: -75.51 });

test("Delco selection matches PA cities on the municipality list and skips other states and nearby counties", () => {
  assert.equal(isDelawareCountyGym(card({ slug: "s", name: "S", city: "Springfield", state: "PA" })), true);
  assert.equal(isDelawareCountyGym(card({ slug: "d", name: "D", city: "Drexel Hill", state: "PA" })), true);
  assert.equal(isDelawareCountyGym(card({ slug: "w", name: "W", city: "Wayne", state: "PA" })), true);
  assert.equal(isDelawareCountyGym(card({ slug: "p", name: "P", city: "Philadelphia", state: "PA" })), false);
  assert.equal(isDelawareCountyGym(card({ slug: "m", name: "M", city: "Malvern", state: "PA" })), false);
  assert.equal(isDelawareCountyGym(card({ slug: "va", name: "VA", city: "Springfield", state: "VA" })), false);
});

test("empty input stays at zero with empty lists, never NaN or Infinity", () => {
  const guide = delawareCountyGuide([], []);
  assert.equal(guide.gyms, 0);
  assert.equal(guide.townCount, 0);
  assert.deepEqual(guide.towns, []);
  assert.deepEqual(guide.delcoGyms, []);
  assert.equal(guide.nearbyTowns.length, 4);
  const faqs = delawareCountyFaqs(guide);
  assert.ok(faqs.length >= 4);
  for (const faq of faqs) {
    assert.doesNotMatch(`${faq.question} ${faq.answer}`, /NaN|Infinity|undefined/);
    assert.ok(faq.answer.length > 0);
  }
  assert.doesNotMatch(delawareCountyGuideDescription(guide), /NaN|Infinity|undefined/);
  assert.doesNotMatch(delawareCountyIntro(guide), /NaN|Infinity|undefined/);
  for (const line of nearbyTownCopy(guide)) assert.doesNotMatch(line, /NaN|Infinity|undefined/);
});

test("guide groups matching gyms by town, hides thin town links, and skips samples and other counties", () => {
  const rows = [
    card({ slug: "delco", name: "Delco MMA", city: "Springfield", state: "PA", place_slug: springfield.slug, styles: ["muay_thai", "kickboxing", "mma", "bjj"], tags: ["beginner_friendly", "fighter_gym"], lat: 39.9233, lng: -75.3155 }),
    card({ slug: "quintella", name: "Quintella MMA", city: "Folsom", state: "PA", place_slug: folsom.slug, styles: ["muay_thai", "bjj"], tags: ["beginner_friendly"] }),
    card({ slug: "philly", name: "Philly Gym", city: "Philadelphia", state: "PA", place_slug: philadelphia.slug, styles: ["muay_thai"] }),
    card({ slug: "malvern", name: "Malvern Gym", city: "Malvern", state: "PA", place_slug: malvern.slug, styles: ["kickboxing"] }),
    card({ slug: "sample-x", name: "Sample", is_sample: true, city: "Springfield", state: "PA", place_slug: springfield.slug, styles: ["muay_thai"] }),
    card({ slug: "bjj-only", name: "BJJ only", city: "Media", state: "PA", styles: ["bjj"] }),
  ];
  const guide = delawareCountyGuide(rows, [springfield, folsom, philadelphia, malvern]);
  assert.equal(guide.gyms, 2);
  assert.equal(guide.townCount, 2);
  assert.deepEqual(guide.towns.map((t) => t.city), ["Folsom", "Springfield"]);
  assert.equal(guide.towns[0].href, null);
  assert.equal(guide.towns[1].href, null);
  assert.deepEqual(guide.delcoGyms.map((r) => r.gym.slug), ["delco", "quintella"]);
  assert.equal(guide.muayThaiCount, 2);
  assert.equal(guide.kickboxingCount, 1);
  assert.equal(guide.bjjCount, 2);
  assert.equal(guide.mmaCount, 1);
  assert.equal(guide.bjjOrMmaCount, 2);
  assert.equal(guide.beginnerCount, 2);
  assert.equal(guide.fightTeamCount, 1);
  assert.equal(guide.pricedCount, 0);
  assert.equal(guide.delcoGyms[0].disciplines, "Muay Thai, Kickboxing, MMA, BJJ");
  assert.ok(!guide.delcoGyms.some((r) => r.gym.slug === "philly" || r.gym.slug === "malvern" || r.gym.slug === "sample-x" || r.gym.slug === "bjj-only"));
});

test("indexable town pages are linked only when the thin-page gate allows it", () => {
  const media = loc({ slug: "media-pa", city: "Media", state: "PA" });
  const rows = [
    card({ slug: "a", name: "A", city: "Media", state: "PA", place_slug: media.slug, styles: ["muay_thai"] }),
    card({ slug: "b", name: "B", city: "Media", state: "PA", place_slug: media.slug, styles: ["kickboxing"] }),
    card({ slug: "c", name: "C", city: "Folsom", state: "PA", place_slug: folsom.slug, styles: ["muay_thai"] }),
  ];
  const guide = delawareCountyGuide(rows, [media, folsom]);
  const mediaTown = guide.towns.find((t) => t.city === "Media");
  const folsomTown = guide.towns.find((t) => t.city === "Folsom");
  assert.equal(mediaTown?.href, "/gyms/pa/media");
  assert.equal(folsomTown?.href, null);
});

test("nearby query towns say when no gym is listed and point to nearest located Delco gyms", () => {
  const rows = [
    card({ slug: "delco", name: "Delco MMA", city: "Springfield", state: "PA", place_slug: springfield.slug, styles: ["muay_thai"], lat: 39.923330440805, lng: -75.315527570771 }),
    card({ slug: "onyx", name: "Onyx", city: "Newtown Square", state: "PA", place_slug: "newtown-square-pa", styles: ["kickboxing"], lat: 39.977560575779, lng: -75.434176974241 }),
    card({ slug: "quintella", name: "Quintella MMA", city: "Folsom", state: "PA", place_slug: folsom.slug, styles: ["muay_thai"] }),
  ];
  const newtown = loc({ slug: "newtown-square-pa", city: "Newtown Square", state: "PA", lat: 39.9868, lng: -75.4100 });
  const guide = delawareCountyGuide(rows, [springfield, folsom, newtown]);
  const drexel = guide.nearbyTowns.find((t) => t.city === "Drexel Hill")!;
  const morton = guide.nearbyTowns.find((t) => t.city === "Morton")!;
  assert.equal(drexel.listedHere, false);
  assert.equal(drexel.nearest[0]?.slug, "delco");
  assert.ok(drexel.nearest[0]?.distanceMi != null && drexel.nearest[0].distanceMi < 3);
  assert.equal(morton.nearest[0]?.slug, "delco");
  const copy = nearbyTownCopy(guide).join(" ");
  assert.match(copy, /No gym is listed in Drexel Hill/);
  assert.match(copy, /No gym is listed in Clifton Heights/);
  assert.match(copy, /No gym is listed in Prospect Park/);
  assert.match(copy, /No gym is listed in Morton/);
  assert.match(copy, /Delco MMA/);
  assert.doesNotMatch(copy, /NaN|undefined|Infinity/);
  const faqs = delawareCountyFaqs(guide);
  assert.match(faqs[0].answer, /3 listed gyms/);
  assert.match(faqs[1].answer, /No gym is listed in Drexel Hill/);
  assert.match(faqs.find((f) => /prices/.test(f.question))?.answer ?? "", /None of the 3 listed Delco gyms currently publish/);
  for (const faq of faqs) assert.doesNotMatch(faq.answer, /NaN|Infinity|undefined/);
  assert.match(delawareCountyIntro(guide), /3 listed gyms/);
  assert.match(delawareCountyGuideDescription(guide), /3 listed gyms in Delaware County/);
});

test("a listed query town is named as listed rather than treated as empty", () => {
  const drexel = loc({ slug: "drexel-hill-pa", city: "Drexel Hill", state: "PA" });
  const guide = delawareCountyGuide([
    card({ slug: "dh", name: "Hill Gym", city: "Drexel Hill", state: "PA", place_slug: drexel.slug, styles: ["muay_thai"] }),
    card({ slug: "sp", name: "Spring Gym", city: "Springfield", state: "PA", place_slug: springfield.slug, styles: ["muay_thai"] }),
    card({ slug: "fo", name: "Folsom Gym", city: "Folsom", state: "PA", place_slug: folsom.slug, styles: ["muay_thai"] }),
  ], [drexel, springfield, folsom]);
  const row = guide.nearbyTowns.find((t) => t.city === "Drexel Hill")!;
  assert.equal(row.listedHere, true);
  assert.equal(row.townGyms[0]?.gym.slug, "dh");
  assert.match(nearbyTownCopy(guide).join(" "), /Drexel Hill has 1 listed gym: Hill Gym/);
});
