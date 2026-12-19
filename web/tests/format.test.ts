import assert from "node:assert/strict";
import { test } from "node:test";
import { fullAddress, stateName } from "../src/lib/format";

test("a street-only address gains its city and state; printed full addresses stay as they are", () => {
  assert.equal(fullAddress({ address: "67 Ingraham St", city: "Brooklyn", state: "NY" }), "67 Ingraham St, Brooklyn, NY");
  assert.equal(fullAddress({ address: "123 Washington St", city: "Washington", state: "DC" }), "123 Washington St, Washington, DC");
  assert.equal(fullAddress({ address: "213 W 35th Street, New York, NY 10001", city: "New York", state: "NY" }), "213 W 35th Street, New York, NY 10001");
  assert.equal(fullAddress({ address: "4231 Duke St # B, Alexandria, VA 22304, USA", city: "Alexandria", state: "VA" }), "4231 Duke St # B, Alexandria, VA 22304, USA");
  assert.equal(fullAddress({ address: "3487 Kennedy Blvd. Jersey City, NJ 07307", city: "Jersey City", state: "NJ" }), "3487 Kennedy Blvd. Jersey City, NJ 07307");
  assert.equal(fullAddress({ address: null, city: "Brooklyn", state: "NY" }), null);
});

test("midnight class rows are untimed: listed once by name, never in the weekly grid", async () => {
  const { scheduleParts, untimedClass } = await import("../src/lib/format");
  assert.equal(untimedClass({ start_time: "00:00:00" }), true);
  assert.equal(untimedClass({ start_time: "00:00" }), true);
  assert.equal(untimedClass({ start_time: "18:00:00" }), false);
  const { byDay, untimed } = scheduleParts([
    { dow: 5, start_time: "18:00:00", name: "Striking" },
    { dow: 0, start_time: "00:00:00", name: "Open Gym" },
    { dow: 1, start_time: "00:00:00", name: "open gym" },
    { dow: 0, start_time: "00:00:00", name: "Kids MMA" },
    { dow: 0, start_time: "00:00:00", name: null },
  ]);
  assert.deepEqual([...byDay.keys()], [5]);
  assert.deepEqual(untimed, ["Open Gym", "Kids MMA"]);
});

test("price notes keep each distinct sentence once and drop the confirm-with-gym boilerplate", async () => {
  const { cleanPriceNote } = await import("../src/lib/format");
  assert.equal(
    cleanPriceNote("Must be used with in 21 days of purchase. Must be used within 21 days of purchase Age eligibility not specified; confirm with gym. Confirm current availability and terms with gym."),
    "Must be used with in 21 days of purchase.",
  );
  assert.equal(
    cleanPriceNote("Drop-In. DROP-IN $40/class Must be used with in 21 days of purchase. Must be used within 21 days of purchase Age eligibility not specified; confirm with gym."),
    "DROP-IN $40/class Must be used with in 21 days of purchase.",
  );
  assert.equal(cleanPriceNote("Unlimited classes. No contract."), "Unlimited classes. No contract.");
  assert.equal(cleanPriceNote("Confirm current availability and terms with gym."), "");
  assert.equal(cleanPriceNote(null), "");
});

test("state codes expand to full names used on hub pages and breadcrumbs", () => {
  assert.equal(stateName("nj"), "New Jersey");
  assert.equal(stateName("NY"), "New York");
  assert.equal(stateName("DC"), "District of Columbia");
  assert.equal(stateName("VA"), "Virginia");
});
