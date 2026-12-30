import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { gym, place } from "./fixtures";
import { boot, gymId, as } from "./db";
import { cityListingIndexable, directorySitemap, gymIndexable, listingIndexable, pageMetadata } from "../src/lib/site";

const bare = { ...gym, monthly_cents: null, drop_in_cents: null, trial_cents: null, class_count: 0, claimed: false };

test("gym gate accepts a listed price or a schedule, and a state hub needs three gyms or a price", () => {
  assert.equal(gymIndexable(bare), false);
  assert.equal(gymIndexable({ ...bare, claimed: true }), false);
  for (const fact of [{ monthly_cents: 15000 }, { drop_in_cents: 2000 }, { trial_cents: 0 }, { trial_cents: 2000 }, { class_count: 1 }]) {
    assert.equal(gymIndexable({ ...bare, ...fact }), true, JSON.stringify(fact));
  }
  assert.equal(listingIndexable([]), false);
  assert.equal(listingIndexable([bare]), false);
  assert.equal(listingIndexable([bare, { ...bare, slug: "other" }]), false);
  assert.equal(listingIndexable([bare, { ...bare, slug: "b" }, { ...bare, slug: "c" }]), true);
  assert.equal(listingIndexable([{ ...bare, trial_cents: 0 }]), true);
  assert.equal(listingIndexable([{ ...bare, trial_cents: 2000 }]), true);
  assert.equal(listingIndexable([{ ...bare, monthly_cents: 15000 }]), true);
  const carabao = { ...bare, slug: "carabao-muay-thai-llc-herndon-va", address: "3080 Centreville Rd, Herndon, VA 20171", styles: ["muay_thai" as const], website: null, photo_path: null };
  assert.equal(gymIndexable(carabao), true, "a Search Console earner with an address and a live discipline stays");
  assert.equal(gymIndexable({ ...carabao, address: null }), false);
  assert.equal(gymIndexable({ ...carabao, address: "Herndon, VA" }), false);
  assert.equal(gymIndexable({ ...carabao, styles: ["bjj"] }), false);
  assert.equal(gymIndexable({ ...carabao, slug: "another-thin-gym" }), false);
  assert.equal(gymIndexable({ ...bare, slug: "another-thin-gym", website: "https://example.com", photo_path: "/photo.webp" }), false, "a website and a photo do not reopen a thin gym");
});

const CITY_SEARCH_DEMAND_PATHS = [
  "/gyms/nj/jersey-city",
  "/gyms/dc/washington",
  "/gyms/dc/washington/kickboxing",
  "/gyms/md/catonsville",
  "/gyms/md/columbia",
  "/gyms/md/columbia/kickboxing",
  "/gyms/md/gaithersburg",
  "/gyms/md/potomac",
  "/gyms/md/sunderland",
  "/gyms/nj/mahwah",
  "/gyms/nj/mantua-township",
  "/gyms/ny/new-york",
  "/gyms/ny/new-york/kickboxing",
  "/gyms/pa/jenkintown",
  "/gyms/pa/norristown",
  "/gyms/va/alexandria",
  "/gyms/va/arlington",
  "/gyms/va/arlington/kickboxing",
  "/gyms/va/arlington/muay-thai",
  "/gyms/va/chantilly",
  "/gyms/va/fairfax/kickboxing",
  "/gyms/va/fairfax/muay-thai",
  "/gyms/va/herndon",
  "/gyms/va/herndon/kickboxing",
  "/gyms/va/herndon/muay-thai",
  "/gyms/va/leesburg",
  "/gyms/va/sterling",
];

test("city and discipline pages index with two gyms or a Search Console path", () => {
  const priced = { ...bare, monthly_cents: 15000 };
  assert.equal(cityListingIndexable("/gyms/pa/scranton", []), false);
  assert.equal(cityListingIndexable("/gyms/pa/scranton", [priced]), false, "one priced gym is not enough");
  assert.equal(cityListingIndexable("/gyms/pa/scranton", [bare, { ...bare, slug: "other" }]), true);
  assert.equal(cityListingIndexable("/gyms/pa/scranton/muay-thai", [priced]), false);
  assert.equal(cityListingIndexable("/gyms/pa/scranton/muay-thai", [bare, { ...bare, slug: "other" }]), true);
  for (const path of CITY_SEARCH_DEMAND_PATHS) {
    assert.equal(cityListingIndexable(path, [bare]), true, path);
    assert.equal(cityListingIndexable(path, []), false, `${path} still needs a listed gym`);
  }
  assert.equal(cityListingIndexable("/gyms/va/alexandria/kickboxing", [priced]), false, "a sibling city path does not open a thin discipline page");
});

const SEARCH_DEMAND_SLUGS = [
  "carabao-muay-thai-llc-herndon-va",
  "bk-kickboxing-sterling-va",
  "royal-tiger-academy-mma-mixed-martial-arts-damascus-md",
  "warriors-nation-mma-brooklyn-ny",
  "8-venoms-muay-thai-teaneck-nj",
  "beta-academy-capitol-hill-muay-thai-and-brazilian-jiu-jitsu-washington-dc",
  "chute-boxe-luis-azeredo-union-city-nj",
  "cultr-fight-club-jersey-city-nj",
  "frankie-edgar-iron-army-academy-toms-river-nj",
  "kings-of-new-jersey-east-rutherford-nj",
  "the-academy-of-martial-arts-fitness-pittsburgh-pa",
  "the-dojo-nyc-brooklyn-ny",
  "the-garden-mma-philadelphia-pa",
];

test("search demand slugs index with a street address and a live style, and join the sitemap", () => {
  for (const slug of SEARCH_DEMAND_SLUGS) {
    const row = { ...bare, slug, address: "100 Main St", styles: ["muay_thai" as const] };
    assert.equal(gymIndexable(row), true, slug);
    assert.equal(gymIndexable({ ...row, address: null }), false, `${slug} without a street address`);
    assert.ok(directorySitemap([place], [row], true, false).some((e) => e.url.endsWith(`/gym/${slug}`)), slug);
  }
  const unlisted = { ...bare, slug: "not-in-search-demand", address: "100 Main St" };
  assert.equal(gymIndexable(unlisted), false, "a non-listed slug with no price or schedule stays out");
  assert.ok(!directorySitemap([place], [unlisted], true, false).some((e) => e.url.includes("/gym/")));
  const old = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: "production", VERCEL_ENV: "production", SHOW_SAMPLE: "0", NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "test" });
    const row = { ...bare, slug: "warriors-nation-mma-brooklyn-ny", address: "100 Main St", styles: ["kickboxing" as const] };
    assert.deepEqual(pageMetadata(`/gym/${row.slug}`, "Warriors Nation", "Details", true, gymIndexable(row)).robots, { index: true, follow: true });
  } finally { process.env = old; }
});

test("sitemap and metadata agree; gated pages retain follow only in the live production runtime", () => {
  const old = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: "production", VERCEL_ENV: "production", SHOW_SAMPLE: "0", NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "test" });
    assert.deepEqual(pageMetadata("/gym/bare", "Bare", "Details", true, false).robots, { index: false, follow: true });
    assert.deepEqual(pageMetadata("/gyms/pa/scranton/muay-thai", "Scranton", "Listing", true, cityListingIndexable("/gyms/pa/scranton/muay-thai", [bare])).robots, { index: false, follow: true });
    assert.deepEqual(pageMetadata("/gyms/md/potomac", "Potomac", "Listing", true, cityListingIndexable("/gyms/md/potomac", [bare])).robots, { index: true, follow: true });
    assert.deepEqual(pageMetadata("/gym/trial", "Trial", "Details", true, true).robots, { index: true, follow: true });
    const trial = { ...bare, trial_cents: 0 };
    assert.deepEqual(pageMetadata("/gym/trial", "Trial", "Details", true, gymIndexable(trial)).robots, { index: true, follow: true });
    process.env.VERCEL_ENV = "preview";
    assert.deepEqual(pageMetadata("/gym/trial", "Trial", "Details", true, gymIndexable(trial)).robots, { index: false, follow: false });
    assert.deepEqual(pageMetadata("/gym/bare", "Bare", "Details", true, false).robots, { index: false, follow: false });
  } finally { process.env = old; }
  const priced = { ...bare, monthly_cents: 15000, last_verified_at: "2026-10-01" };
  const entries = directorySitemap([place], [priced], true, false);
  assert.ok(entries.some(e => e.url.endsWith(`/gym/${priced.slug}`) && e.lastModified === "2026-10-01"));
  assert.ok(entries.some(e => e.url.endsWith("/arlington")), "arlington stays on the city Search Console allowlist");
  const freeTrial = { ...bare, trial_cents: 0, last_verified_at: "2026-10-02" };
  const trialEntries = directorySitemap([place], [freeTrial], true, false);
  assert.ok(trialEntries.some(e => e.url.endsWith(`/gym/${freeTrial.slug}`) && e.lastModified === "2026-10-02"));
  assert.ok(trialEntries.some(e => e.url.endsWith("/arlington")), "an allowlisted city stays in the sitemap with one gym");
  assert.ok(!trialEntries.some(e => e.url.includes("/gyms/all")));
  assert.deepEqual(directorySitemap([place], [freeTrial], false, false), []);
  assert.ok(!directorySitemap([place], [{ ...bare, trial_cents: null }], true, false).some(e => e.url.includes("/gym/")));
  assert.ok(directorySitemap([place], [{ ...bare, trial_cents: 2000 }], true, false).some(e => e.url.includes("/gym/")));
  const scranton = { ...place, id: "scranton", slug: "scranton-pa", city: "Scranton", state: "PA" };
  const thinScranton = { ...priced, place_slug: "scranton-pa", city: "Scranton", state: "PA" };
  assert.ok(!directorySitemap([scranton], [thinScranton], true, false).some(e => e.url.endsWith("/scranton")), "one priced gym does not put a thin city in the sitemap");
  const thin = [bare, { ...bare, slug: "second" }];
  assert.ok(directorySitemap([place], thin, true, false).some(e => e.url.endsWith("/arlington")), "two gyms qualify a city page");
  assert.ok(directorySitemap([scranton], [{ ...bare, slug: "a", place_slug: "scranton-pa" }, { ...bare, slug: "b", place_slug: "scranton-pa" }], true, false).some(e => e.url.endsWith("/scranton")));
  const potomac = { ...place, id: "potomac", slug: "potomac-md", city: "Potomac", state: "MD" };
  assert.ok(directorySitemap([potomac], [{ ...bare, slug: "potomac-gym", place_slug: "potomac-md", city: "Potomac", state: "MD" }], true, false).some(e => e.url.endsWith("/potomac")), "an allowlisted one-gym city stays in the sitemap");
  const carabao = { ...bare, slug: "carabao-muay-thai-llc-herndon-va", address: "3080 Centreville Rd, Herndon, VA 20171" };
  assert.ok(directorySitemap([place], [carabao], true, false).some(e => e.url.endsWith(`/gym/${carabao.slug}`)));
  assert.ok(!directorySitemap([place], [{ ...carabao, address: null }], true, false).some(e => e.url.includes("/gym/")));
  const other = { ...bare, slug: "other", styles: ["kickboxing" as const], last_verified_at: "2026-10-15" };
  const both = directorySitemap([place], [priced, other], true, false);
  assert.equal(both.find(e => e.url.endsWith("/arlington"))?.lastModified, "2026-10-15");
  assert.ok(both.some(e => e.url.endsWith("/arlington/kickboxing")), "allowlisted arlington kickboxing stays with one gym");
  const thinDisc = directorySitemap([scranton], [
    { ...bare, slug: "scranton-mt", place_slug: "scranton-pa", styles: ["muay_thai" as const] },
    { ...bare, slug: "scranton-kb", place_slug: "scranton-pa", styles: ["kickboxing" as const] },
  ], true, false);
  assert.ok(thinDisc.some(e => e.url.endsWith("/scranton")));
  assert.ok(!thinDisc.some(e => e.url.endsWith("/muay-thai") || e.url.endsWith("/kickboxing")), "a one-gym discipline page stays out of the sitemap");
  assert.ok(both.filter(e => !e.url.includes("/gym/") && !e.url.includes("/gyms/va/")).every(e => !("lastModified" in e)));
  assert.ok(directorySitemap([], [{ ...priced, last_verified_at: undefined }], true, false).every(e => !("lastModified" in e)));
});

test("0008 preserves the view columns and grants, uses verified dates and builds on 0007", async () => {
  const db = await boot(true);
  try {
    const columns = async () => (await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_name='gym_cards' order by ordinal_position")).rows.map(r => r.column_name);
    const before = await columns();
    await db.exec("grant select on gym_cards to anon");
    const migration = readFileSync(new URL("../../supabase/migrations/0008_gym_cards_last_verified.sql", import.meta.url), "utf8");
    await db.exec(migration);
    await db.exec(migration);
    assert.deepEqual(await columns(), [...before, "last_verified_at"]);
    const id = await gymId(db, "real-gym-reston-va");
    await db.query("insert into gym_prices(gym_id, kind, amount_cents, verified_at) values ($1, 'monthly', 15000, '2026-10-01')", [id]);
    const date = async () => (await as<{ value: string }>(db, "anon", null, "select last_verified_at::text as value from gym_cards where id=$1", [id])).rows[0].value;
    assert.equal(await date(), "2026-10-01");
    await db.query("update gyms set owner_updated_at='2026-10-10T12:00:00Z' where id=$1", [id]);
    assert.equal(await date(), "2026-10-10");
    await db.query("insert into classes(gym_id,dow,start_time,verified_at) values ($1,1,'18:00','2026-10-20')", [id]);
    assert.equal(await date(), "2026-10-20");
  } finally { await db.close(); }
});
