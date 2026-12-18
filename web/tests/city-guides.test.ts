import assert from "node:assert/strict";
import { test } from "node:test";
import { CITY_GUIDES, guidedPlaces } from "../src/lib/city-guides";
import { cityPath } from "../src/lib/site";

test("guidedPlaces returns every city with a guide, in guide order, skipping cities without listings", () => {
  const slugs = Object.keys(CITY_GUIDES);
  assert.equal(slugs.length, 12);
  const places = [
    { slug: "herndon-va", state: "VA", city: "Herndon" },
    { slug: "nowhere-va", state: "VA", city: "Nowhere" },
    { slug: "brooklyn-ny", state: "NY", city: "Brooklyn" },
    { slug: "empty-guide-xx", state: "XX", city: "Empty" },
  ];
  assert.deepEqual(guidedPlaces(places).map((p) => p.slug), ["brooklyn-ny", "herndon-va"]);
  const counts = new Map([["brooklyn-ny", 15], ["herndon-va", 0]]);
  assert.deepEqual(guidedPlaces(places, counts).map((p) => p.slug), ["brooklyn-ny"]);
});

test("guide city slugs map to their city page paths", () => {
  assert.equal(cityPath({ slug: "washington-dc", state: "DC" }), "/gyms/dc/washington");
  assert.equal(cityPath({ slug: "jersey-city-nj", state: "NJ" }), "/gyms/nj/jersey-city");
});
