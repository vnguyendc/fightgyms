import assert from "node:assert/strict";
import { test } from "node:test";
import * as site from "../src/lib/site";
import { gym, place } from "./fixtures";

test("sitemap publishes only populated public city paths and discipline paths that differ from their city, never samples or placeholders", () => {
  assert.equal(typeof site.directorySitemap, "function");
  const places = [place, { ...place, slug: "empty-va" }];
  const gyms = [gym, { ...gym, slug: "both", styles: ["muay_thai" as const, "kickboxing" as const] }, { ...gym, slug: "sample-hidden", is_sample: true, styles: ["kickboxing" as const] }, { ...gym, slug: "bjj-only", styles: ["bjj" as const] }];
  const urls = site.directorySitemap(places, gyms, true, false).map(e => e.url);
  assert.deepEqual(urls, [
    "https://findfightgyms.com", "https://findfightgyms.com/gyms",
    "https://findfightgyms.com/guides", "https://findfightgyms.com/guides/kickboxing-gyms",
    "https://findfightgyms.com/guides/mma-gyms",
    "https://findfightgyms.com/guides/muay-thai-cost",
    "https://findfightgyms.com/guides/free-trial-gyms",
    "https://findfightgyms.com/guides/beginner-muay-thai-gyms",
    "https://findfightgyms.com/guides/womens-muay-thai-gyms",
    "https://findfightgyms.com/guides/delaware-county-pa-gyms",
    "https://findfightgyms.com/gyms/va/arlington", "https://findfightgyms.com/gyms/va/arlington/kickboxing",
    "https://findfightgyms.com/gym/test-gym", "https://findfightgyms.com/gym/both",
    "https://findfightgyms.com/for-gyms", "https://findfightgyms.com/for-gyms/badge",
  ]);
  assert.deepEqual(site.directorySitemap(places, gyms, false, true), []);
  assert.deepEqual(site.directorySitemap(places, [], true, false), []);
  assert.ok(site.directorySitemap(places, gyms, true, true).some(e => e.url.endsWith("/events")));
  assert.deepEqual(site.directorySitemap([], [], true, true).map(e => e.url), ["https://findfightgyms.com/events"]);
  assert.deepEqual(site.directorySitemap([], [gym], true, false).map(e => e.url), ["https://findfightgyms.com", "https://findfightgyms.com/guides", "https://findfightgyms.com/guides/kickboxing-gyms", "https://findfightgyms.com/guides/mma-gyms", "https://findfightgyms.com/guides/muay-thai-cost", "https://findfightgyms.com/guides/free-trial-gyms", "https://findfightgyms.com/guides/beginner-muay-thai-gyms", "https://findfightgyms.com/guides/womens-muay-thai-gyms", "https://findfightgyms.com/guides/delaware-county-pa-gyms", "https://findfightgyms.com/gym/test-gym", "https://findfightgyms.com/for-gyms", "https://findfightgyms.com/for-gyms/badge"]);
  assert.deepEqual(site.directorySitemap(places, [{ ...gym, slug: "sample-misflagged" }], true, false), []);
  assert.ok(!urls.some(url => url.includes("/gyms/all")));
  const many = Array.from({ length: 31 }, (_, i) => ({ ...gym, slug: `gym-${i}` }));
  const paged = site.directorySitemap([], many, true, false).map(e => e.url);
  assert.equal(paged.filter(url => url.includes("/gym/gym-")).length, 31);
  assert.ok(!paged.some(url => url.includes("/gyms/all")));
});

test("sitemap includes indexable multi-city state hubs and omits single-city /gyms/dc", () => {
  const arlington = place;
  const alexandria = { ...place, id: "alex", slug: "alexandria-va", city: "Alexandria" };
  const dc = { ...place, id: "dc", slug: "washington-dc", city: "Washington", state: "DC" };
  const gyms = [
    { ...gym, monthly_cents: 15000, last_verified_at: "2026-10-01" },
    { ...gym, id: "alex-gym", slug: "alex-gym", place_slug: "alexandria-va", city: "Alexandria", monthly_cents: 12000, last_verified_at: "2026-10-04" },
    { ...gym, id: "dc-gym", slug: "dc-gym", place_slug: "washington-dc", city: "Washington", state: "DC", monthly_cents: 14000 },
  ];
  const entries = site.directorySitemap([arlington, alexandria, dc], gyms, true, false);
  const urls = entries.map((e) => e.url);
  assert.ok(urls.includes("https://findfightgyms.com/gyms/va"));
  assert.ok(!urls.includes("https://findfightgyms.com/gyms/dc"));
  assert.ok(urls.includes("https://findfightgyms.com/gyms/dc/washington"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/kickboxing-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/mma-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/free-trial-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/beginner-muay-thai-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/womens-muay-thai-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/delaware-county-pa-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/delaware-county-pa-gyms"));
  const hub = entries.find((e) => e.url.endsWith("/gyms/va"));
  assert.equal(hub?.lastModified, "2026-10-04");
  assert.equal(hub?.changeFrequency, "weekly");
  assert.equal(hub?.priority, 0.7);
  const thinPlaces = [arlington, alexandria];
  const thinGyms = [
    { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, class_count: 0 },
    { ...gym, id: "b", slug: "b", place_slug: "alexandria-va" , monthly_cents: null, drop_in_cents: null, trial_cents: null, class_count: 0 },
  ];
  assert.ok(!site.directorySitemap(thinPlaces, thinGyms, true, false).some((e) => e.url.endsWith("/gyms/va")), "a thin two-gym state stays out of the sitemap");
});
