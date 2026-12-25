import assert from "node:assert/strict";
import { test } from "node:test";
import { gymJsonLd, gymJsonLdDescription } from "../src/lib/gym-jsonld";
import type { GymDetail, Price } from "../src/lib/types";
import { gym } from "./fixtures";

function detail(over: Partial<GymDetail> = {}): GymDetail {
  return {
    ...gym,
    description: null,
    phone: "703-555-0100",
    affiliation: null,
    founded_year: null,
    prices: [],
    classes: [],
    coaches: [],
    fighters: [],
    photos: [],
    socials: [],
    ...over,
  };
}

function price(over: Partial<Price> & Pick<Price, "kind" | "amount_cents">): Price {
  return { contract_months: null, free_trial: null, notes: null, verified_at: null, verified_by: "website", ...over };
}

test("gym JSON-LD keeps existing fields and adds country, description, sport, and offers", () => {
  const g = detail({
    styles: ["muay_thai", "kickboxing", "bjj"],
    prices: [
      price({ kind: "drop_in", amount_cents: 3500 }),
      price({ kind: "trial", amount_cents: 0 }),
      price({ kind: "monthly", amount_cents: null }),
      price({ kind: "private", amount_cents: -100 }),
    ],
  });
  const schema = gymJsonLd(g, { siteUrl: "https://findfightgyms.com", sameAs: ["https://example.com/gym"], trial: 0 });
  assert.deepEqual(schema["@type"], ["SportsActivityLocation", "LocalBusiness"]);
  assert.equal(schema.name, g.name);
  assert.equal(schema.url, "https://findfightgyms.com/gym/test-gym");
  assert.equal(schema.mainEntityOfPage, schema.url);
  assert.deepEqual(schema.sameAs, ["https://example.com/gym"]);
  assert.equal(schema.telephone, "703-555-0100");
  assert.equal(schema.address?.addressCountry, "US");
  assert.equal(schema.address?.streetAddress, g.address);
  assert.equal(schema.address?.addressLocality, g.city);
  assert.equal(schema.address?.addressRegion, g.state);
  assert.equal(schema.geo?.latitude, g.lat);
  assert.equal(schema.priceRange, "$0 trial");
  assert.equal(schema.description, "Test gym in Arlington, VA. Listed disciplines: Muay Thai and Kickboxing.");
  assert.deepEqual(schema.sport, ["Muay Thai", "Kickboxing"]);
  assert.deepEqual(schema.makesOffer, [
    { "@type": "Offer", name: "Drop-in class", price: "35.00", priceCurrency: "USD", url: schema.url },
    { "@type": "Offer", name: "Intro / trial", price: "0.00", priceCurrency: "USD", url: schema.url },
  ]);
  assert.doesNotMatch(JSON.stringify(schema), /NaN|undefined|aggregateRating/);
});

test("gym JSON-LD omits address, sport, and makesOffer when those facts are missing", () => {
  const g = detail({ address: null, city: null, state: null, styles: ["bjj"], prices: [], phone: null, lat: null, lng: null, drop_in_cents: null, trial_cents: null });
  const schema = gymJsonLd(g, { siteUrl: "https://findfightgyms.com", sameAs: [], trial: null });
  assert.equal(schema.address, undefined);
  assert.equal(schema.sport, undefined);
  assert.equal(schema.makesOffer, undefined);
  assert.equal(schema.sameAs, undefined);
  assert.equal(schema.geo, undefined);
  assert.equal(schema.priceRange, undefined);
  assert.equal(gymJsonLdDescription(g), "Test gym.");
});
