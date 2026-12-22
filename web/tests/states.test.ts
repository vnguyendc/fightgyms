import assert from "node:assert/strict";
import { test } from "node:test";
import { isStateHub, parseStateSlug, statePath } from "../src/lib/site";
import { gymsInState, placesInState, stateFaqs, stateListingDescription, stateListingSummary, stateNav } from "../src/lib/states";
import { gym, place } from "./fixtures";

const alexandria = { ...place, id: "alex", slug: "alexandria-va", city: "Alexandria" };
const dc = { ...place, id: "dc", slug: "washington-dc", city: "Washington", state: "DC" };
const brooklyn = { ...place, id: "bk", slug: "brooklyn-ny", city: "Brooklyn", state: "NY" };
const queens = { ...place, id: "lic", slug: "long-island-city-ny", city: "Long Island City", state: "NY" };

test("state slugs are lowercase two-letter codes and hubs need two populated cities", () => {
  assert.equal(parseStateSlug("nj"), "NJ");
  assert.equal(parseStateSlug("NJ"), null);
  assert.equal(parseStateSlug("virginia"), null);
  assert.equal(parseStateSlug("n"), null);
  assert.equal(statePath("NY"), "/gyms/ny");
  assert.equal(isStateHub([place, alexandria], "VA"), true);
  assert.equal(isStateHub([dc], "DC"), false);
  assert.equal(isStateHub([place], "VA"), false);
});

test("state nav links multi-city states to the hub and single-city DC to Washington", () => {
  const gyms = [
    gym,
    { ...gym, id: "a2", slug: "alex-gym", place_slug: "alexandria-va" },
    { ...gym, id: "d1", slug: "dc-gym", place_slug: "washington-dc", city: "Washington", state: "DC" },
    { ...gym, id: "n1", slug: "bk-gym", place_slug: "brooklyn-ny", city: "Brooklyn", state: "NY" },
    { ...gym, id: "n2", slug: "lic-gym", place_slug: "long-island-city-ny", city: "Long Island City", state: "NY" },
  ];
  const nav = stateNav([place, alexandria, dc, brooklyn, queens], gyms);
  assert.deepEqual(nav.map((s) => [s.state, s.href, s.hub, s.gyms, s.cities]), [
    ["DC", "/gyms/dc/washington", false, 1, 1],
    ["NY", "/gyms/ny", true, 2, 2],
    ["VA", "/gyms/va", true, 2, 2],
  ]);
  assert.deepEqual(placesInState([alexandria, place], "VA").map((p) => p.city), ["Alexandria", "Arlington"]);
  assert.equal(gymsInState(gyms, [place, alexandria, dc], "VA").length, 2);
});

test("state listing copy counts listed gyms and names guide cities without inventing facts", () => {
  assert.equal(stateListingSummary("NJ", 54, 63), "63 Muay Thai and kickboxing gyms are listed across 54 cities in New Jersey.");
  const gyms = [
    { ...gym, id: "n1", slug: "bk-gym", place_slug: "brooklyn-ny", city: "Brooklyn", state: "NY" },
    { ...gym, id: "n2", slug: "lic-gym", place_slug: "long-island-city-ny", city: "Long Island City", state: "NY" },
  ];
  assert.match(stateListingDescription("NY", [brooklyn, queens], gyms), /Neighborhood guides cover Brooklyn and Long Island City/);
  assert.equal(stateListingDescription("VA", [place, alexandria], [gym, { ...gym, id: "a2", slug: "a2", place_slug: "alexandria-va" }]),
    "2 Muay Thai and kickboxing gyms are listed across 2 cities in Virginia. Neighborhood guides cover Arlington and Alexandria.");
});

test("state faqs use only listed counts, prices and tags", () => {
  const alpha = { ...gym, slug: "alpha", name: "Alpha", monthly_cents: 12000, drop_in_cents: null, trial_cents: 0, tags: ["beginner_friendly" as const] };
  const beta = { ...gym, id: "b", slug: "beta", name: "Beta", place_slug: "alexandria-va", city: "Alexandria", monthly_cents: 18000, drop_in_cents: 2500, trial_cents: 2000, tags: ["fighter_gym" as const] };
  const bareRow = { ...gym, id: "bare", slug: "bare", name: "Bare", monthly_cents: null, drop_in_cents: null, trial_cents: null, tags: [] as typeof gym.tags };
  const faqs = stateFaqs("VA", [place, alexandria], [alpha, beta, bareRow]);
  assert.equal(faqs[0].answer, "3 Muay Thai and kickboxing gyms are listed across 2 cities in Virginia.");
  const prices = faqs.find((faq) => faq.question.startsWith("What prices"));
  assert.match(prices?.answer ?? "", /2 list a monthly price from \$120 to \$180/);
  assert.match(prices?.answer ?? "", /1 lists a drop-in price of \$25/);
  assert.match(prices?.answer ?? "", /1 lists a trial price of \$20/);
  assert.match(prices?.answer ?? "", /1 has no price listed/);
  assert.equal(faqs.find((faq) => faq.question.includes("free trial"))?.answer, "1 of 3 lists a free trial.");
  assert.match(faqs.find((faq) => faq.question.includes("beginner"))?.answer ?? "", /1 of 3 is tagged beginner friendly/);
  assert.match(faqs.find((faq) => faq.question.includes("fight team"))?.answer ?? "", /1 of 3 is tagged as a fight team/);
  assert.equal(stateFaqs("VA", [place], []).length, 0);
  assert.deepEqual(stateFaqs("VA", [place], [bareRow]).map((faq) => faq.question), ["How many Muay Thai and kickboxing gyms are listed in Virginia?"]);
  const monthlyOnly = stateFaqs("VA", [place, alexandria], [
    { ...bareRow, monthly_cents: 15000 },
    { ...bareRow, id: "b2", slug: "b2", place_slug: "alexandria-va", monthly_cents: 15000 },
  ]);
  assert.match(monthlyOnly.find((faq) => faq.question.startsWith("What prices"))?.answer ?? "", /2 list a monthly price of \$150/);
  assert.equal(monthlyOnly.some((faq) => /free trial|beginner|fight team|drop-in/.test(faq.question + faq.answer)), false);
});
