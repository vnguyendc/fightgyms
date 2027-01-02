import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as stateHub from "../src/app/gyms/[state]/page";
import * as city from "../src/app/gyms/[state]/[city]/page";
import * as style from "../src/app/gyms/[state]/[city]/[style]/page";
import * as profile from "../src/app/gym/[slug]/page";
import * as home from "../src/app/page";
import * as cities from "../src/app/gyms/page";
import * as all from "../src/app/gyms/all/page";
import * as allPage from "../src/app/gyms/all/page/[n]/page";
import * as events from "../src/app/events/page";
import * as search from "../src/app/search/page";
import * as about from "../src/app/about/page";
import * as privacy from "../src/app/privacy/page";
import * as guides from "../src/app/guides/page";
import * as costGuide from "../src/app/guides/muay-thai-cost/page";
import * as trialGuide from "../src/app/guides/free-trial-gyms/page";
import * as beginnerGuide from "../src/app/guides/beginner-muay-thai-gyms/page";
import * as womensGuide from "../src/app/guides/womens-muay-thai-gyms/page";
import * as kickboxingGuide from "../src/app/guides/kickboxing-gyms/page";
import * as mmaGuide from "../src/app/guides/mma-gyms/page";
import * as delcoGuide from "../src/app/guides/delaware-county-pa-gyms/page";
import sitemap from "../src/app/sitemap";
import robots from "../src/app/robots";
import { gym, place } from "./fixtures";
import type { GymCard } from "../src/lib/types";

Object.assign(process.env, {
  NODE_ENV: "production", VERCEL_ENV: "production",
  NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1", NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-only-not-real",
});
delete process.env.SHOW_SAMPLE;

const cityProps = { params: Promise.resolve({ state: "va", city: "arlington" }), searchParams: Promise.resolve({}) };
const stateProps = { params: Promise.resolve({ state: "va" }), searchParams: Promise.resolve({}) };
const dcStateProps = { params: Promise.resolve({ state: "dc" }), searchParams: Promise.resolve({}) };
const styleProps = { ...cityProps, params: Promise.resolve({ state: "va", city: "arlington", style: "muay-thai" }) };
const gymProps = { ...cityProps, params: Promise.resolve({ slug: gym.slug }) };
// next/navigation encodes the target and status in the error digest, not the message
const redirectsToCity = (e: unknown) => /^NEXT_REDIRECT;\w+;\/gyms\/va\/arlington;308;/.test(String((e as { digest?: string }).digest));
const redirectsToDc = (e: unknown) => /^NEXT_REDIRECT;\w+;\/gyms\/dc\/washington;308;/.test(String((e as { digest?: string }).digest));

function fixtureResponse(input: string | URL | Request) {
  const url = new URL(input instanceof Request ? input.url : input);
  const table = url.pathname.split("/").at(-1);
  const single = url.searchParams.get("slug")?.startsWith("eq.");
  if (table === "gym_cards") return Response.json(single ? gym : [gym]);
  if (table === "places") return Response.json(single ? place : [place]);
  if (table === "gyms") return Response.json({ description: null, phone: null, affiliation: null, founded_year: null });
  return Response.json([]);
}

test("populated routes have precise self canonicals and truthful metadata; empty styles 404", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => fixtureResponse(input));
  for (const [metadata, path] of [
    [await city.generateMetadata(cityProps), "/gyms/va/arlington"],
    [await profile.generateMetadata(gymProps), "/gym/test-gym"],
  ] as const) {
    assert.equal(metadata.alternates?.canonical, `https://findfightgyms.com${path}`);
    assert.equal(metadata.openGraph?.url, `https://findfightgyms.com${path}`);
    assert.deepEqual(metadata.robots, { index: true, follow: true });
    assert.doesNotMatch(metadata.description ?? "", /Every |real drop-in|Prices, class schedule, coaches and fighter records/);
  }
  // one gym, one discipline: the discipline page would duplicate the city page, so it redirects and is never generated
  assert.deepEqual(await style.generateStaticParams(), []);
  await assert.rejects(() => style.generateMetadata(styleProps), redirectsToCity);
  await assert.rejects(() => style.default(styleProps), redirectsToCity);
  const empty = { ...styleProps, params: Promise.resolve({ state: "va", city: "arlington", style: "kickboxing" }) };
  await assert.rejects(() => style.generateMetadata(empty), /NEXT_HTTP_ERROR_FALLBACK;404/);
  await assert.rejects(() => style.default(empty), /NEXT_HTTP_ERROR_FALLBACK;404/);
  const allMeta = await all.generateMetadata();
  assert.equal(allMeta.alternates?.canonical, "https://findfightgyms.com/gyms/all");
  assert.deepEqual(allMeta.robots, { index: false, follow: true });
  const urls = (await sitemap()).map(e => e.url);
  assert.ok(urls.includes("https://findfightgyms.com/gym/test-gym"));
  assert.ok(urls.includes("https://findfightgyms.com/guides"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/kickboxing-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/mma-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/muay-thai-cost"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/free-trial-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/beginner-muay-thai-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/womens-muay-thai-gyms"));
  assert.ok(urls.includes("https://findfightgyms.com/guides/delaware-county-pa-gyms"));
  assert.ok(!urls.some(url => url.includes("/gyms/all")));
  assert.ok(!urls.some(url => /kickboxing$|\/events$|\/claim$|\/search$/.test(url)));
  assert.equal(robots().sitemap, "https://findfightgyms.com/sitemap.xml");
  const html = renderToStaticMarkup(await home.default());
  assert.match(html, /1 gym in 1 city across VA\./);
  assert.match(html, /Most complete listings/);
  assert.match(html, /name="q"/);
  assert.doesNotMatch(html, /Explore the directory|listed alphabetically/);
  assert.doesNotMatch(html, /href="\/gyms\/va\/arlington\/(muay-thai|kickboxing)"/, "home never links a redirecting discipline page");
  assert.match(html, /href="\/gyms\/all"/);
  assert.match(html, /href="\/guides\/kickboxing-gyms"/);
  assert.match(html, /href="\/guides\/mma-gyms"/);
  assert.match(html, /href="\/guides\/muay-thai-cost"/);
  assert.match(html, /href="\/guides\/free-trial-gyms"/);
  assert.match(html, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/delaware-county-pa-gyms"/);
  assert.match(html, /href="\/guides"/);
  assert.match(html, /Questions about the directory/);
  assert.doesNotMatch(html, /NaN|undefined|Infinity/);
  const homeLd = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(homeLd.map((b: { "@type": string }) => b["@type"]), ["FAQPage"]);
  assert.equal(homeLd[0].mainEntity.length, 5);
  for (const item of homeLd[0].mainEntity as { name: string; acceptedAnswer: { text: string } }[]) {
    assert.ok(html.includes(item.name), item.name);
    assert.ok(html.includes(item.acceptedAnswer.text), item.acceptedAnswer.text);
  }
  assert.match(html, /Cities[\s\S]*href="\/gyms\/va\/arlington"[\s\S]*href="\/gym\/test-gym"/);
  const gymsIndexHtml = renderToStaticMarkup(await cities.default());
  assert.match(gymsIndexHtml, /href="\/gyms\/all"/);
  assert.match(gymsIndexHtml, /href="\/guides\/kickboxing-gyms"/);
  assert.match(gymsIndexHtml, /href="\/guides\/mma-gyms"/);
  assert.match(gymsIndexHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(gymsIndexHtml, /href="\/guides\/free-trial-gyms"/);
  assert.match(gymsIndexHtml, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(gymsIndexHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(gymsIndexHtml, /href="\/guides"/);
  const gymsIndexLd = [...gymsIndexHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(gymsIndexLd.map((b: { "@type": string }) => b["@type"]), ["CollectionPage", "BreadcrumbList"]);
  assert.equal(gymsIndexLd[0].mainEntity["@type"], "ItemList");
  assert.deepEqual(gymsIndexLd[1].itemListElement.map((i: { name: string }) => i.name), ["Home", "Gyms by city"]);
  assert.deepEqual(await stateHub.generateStaticParams(), []);
  await assert.rejects(() => stateHub.generateMetadata(stateProps), redirectsToCity);
  await assert.rejects(() => stateHub.default(stateProps), redirectsToCity);
  assert.ok(!urls.includes("https://findfightgyms.com/gyms/va"), "a single-city state has no hub URL in the sitemap");
});

test("profiles use escaped, rating-free JSON-LD and preserve usable city links without bogus claims", async t => {
  const hostile = { ...gym, name: '</script><script>alert("test")</script>', website: "javascript:alert(1)", claimed: false };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    if (String(input).includes("/gym_cards")) return Response.json(String(input).includes("slug=eq.") ? hostile : [hostile]);
    return fixtureResponse(input);
  });
  const html = renderToStaticMarkup(await profile.default(gymProps));
  assert.equal((html.match(/<script/g) ?? []).length, 2, "LocalBusiness + BreadcrumbList, nothing else");
  const [schema, crumbs] = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(schema.name, hostile.name);
  assert.equal(crumbs["@type"], "BreadcrumbList");
  assert.deepEqual(crumbs.itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Gyms", "https://findfightgyms.com/gyms"], ["Arlington, VA", "https://findfightgyms.com/gyms/va/arlington"], [hostile.name, "https://findfightgyms.com/gym/test-gym"]]);
  assert.equal(schema.url, "https://findfightgyms.com/gym/test-gym");
  assert.equal(schema.aggregateRating, undefined);
  assert.equal(schema.review, undefined);
  assert.equal(schema.ratingValue, undefined);
  assert.doesNotMatch(html, /★|Google reviews|javascript:|we&#x27;ll verify|Monthly unlimited|paused/i);
  assert.doesNotMatch(html, /not available yet/);
  assert.match(html, /Is this your gym\?[\s\S]*href="\/claim\?gym=test-gym"[\s\S]*Claim this gym/);
  assert.match(html, /href="\/for-gyms"/);
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (!url.pathname.endsWith("/gym_cards")) return fixtureResponse(input);
    return Response.json(url.searchParams.get("slug")?.startsWith("eq.") ? { ...gym, claimed: true } : [{ ...gym, claimed: true }]);
  });
  const claimedHtml = renderToStaticMarkup(await profile.default(gymProps));
  assert.match(claimedHtml, /Claimed by the gym[\s\S]*Staff\? Sign in/);
  assert.doesNotMatch(claimedHtml, /Is this your gym\?/);
  assert.doesNotMatch(html, /api\/submissions|#correct|Correct this listing/);
  assert.match(html, /What it costs[\s\S]*No prices listed yet/);
  assert.match(html, /href="\/gyms\/va\/arlington"/);
  assert.doesNotMatch(html, /href="\/gyms\/va\/arlington\/muay-thai"/, "discipline link falls back to the city page when that page would redirect");
  assert.match(html, /href="\/guides\/kickboxing-gyms"/);
  assert.doesNotMatch(html, /href="\/guides\/mma-gyms"/);
  assert.match(html, /href="\/guides\/muay-thai-cost"/);
  assert.match(html, /href="\/guides\/free-trial-gyms"/);
  assert.match(html, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.doesNotMatch(html, /href="\/guides\/delaware-county-pa-gyms"/);
  assert.match(html, /href="\/guides"/);
  assert.equal(schema.address?.addressCountry, "US");
  assert.deepEqual(schema.sport, ["Muay Thai"]);
  assert.match(schema.description, /in Arlington, VA/);
});

test("profiles link scraped socials safely and declare them as sameAs", async t => {
  const socials = [
    { platform: "facebook", url: "https://www.facebook.com/testgym", handle: "testgym", credit: "website" },
    { platform: "youtube", url: "https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv", handle: null, credit: "website" },
    { platform: "instagram", url: "https://www.instagram.com/testgym", handle: "testgym", credit: "website" },
    { platform: "x", url: "javascript:alert(1)", handle: "evil", credit: "website" },
    { platform: "threads", url: "https://www.threads.net/@testgym", handle: "testgym", credit: "website" },
  ];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    if (String(input).includes("/gym_socials")) return Response.json(socials);
    return fixtureResponse(input);
  });
  const html = renderToStaticMarkup(await profile.default(gymProps));
  const schema = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert.deepEqual(schema.sameAs, [gym.website, "https://www.instagram.com/testgym", "https://www.facebook.com/testgym", "https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv"]);
  assert.match(html, /<a href="https:\/\/www\.instagram\.com\/testgym" rel="nofollow noopener" target="_blank"[^>]*>Instagram @testgym ↗<\/a>/);
  assert.match(html, /Facebook @testgym ↗/);
  assert.match(html, /YouTube ↗/);
  assert.doesNotMatch(html, /javascript:|@evil|threads/);
  // a scraped instagram link replaces the older text-extracted gyms.instagram handle ("siamstrike" in the fixture)
  assert.doesNotMatch(html, /@siamstrike|instagram\.com\/siamstrike/);
});

test("profiles fall back to the gyms.instagram handle until a scraped link exists", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => fixtureResponse(input));
  const html = renderToStaticMarkup(await profile.default(gymProps));
  assert.match(html, /href="https:\/\/www\.instagram\.com\/siamstrike"[^>]*>Instagram @siamstrike ↗/);
  const schema = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert.deepEqual(schema.sameAs, [gym.website, "https://www.instagram.com/siamstrike"]);
});

test("a discipline page that is a strict subset of its city renders, is indexable, and is linked; the redundant one redirects", async t => {
  const both = { ...gym, id: "both", slug: "both-gym", name: "Both Gym", styles: ["muay_thai" as const, "kickboxing" as const] };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const u = new URL(input instanceof Request ? input.url : input);
    if (u.pathname.endsWith("/gym_cards") && !u.searchParams.get("slug")?.startsWith("eq.")) {
      const wanted = u.searchParams.get("styles")?.startsWith("cs.") ? [both] : [gym, both]; // cs. = contains(style); ov. = the live-styles overlap every query has
      return Response.json(wanted);
    }
    return fixtureResponse(input);
  });
  const kb = { ...cityProps, params: Promise.resolve({ state: "va", city: "arlington", style: "kickboxing" }) };
  assert.deepEqual(await style.generateStaticParams(), [{ state: "va", city: "arlington", style: "kickboxing" }]);
  const metadata = await style.generateMetadata(kb);
  assert.equal(metadata.alternates?.canonical, "https://findfightgyms.com/gyms/va/arlington/kickboxing");
  assert.deepEqual(metadata.robots, { index: true, follow: true }, "arlington kickboxing stays indexable on the Search Console allowlist");
  const html = renderToStaticMarkup(await style.default(kb));
  assert.match(html, /href="\/gym\/both-gym"/);
  assert.doesNotMatch(html, /href="\/gym\/test-gym"/);
  await assert.rejects(() => style.default(styleProps), redirectsToCity);
  const urls = (await sitemap()).map(e => e.url);
  assert.ok(urls.includes("https://findfightgyms.com/gyms/va/arlington/kickboxing"));
  assert.ok(!urls.includes("https://findfightgyms.com/gyms/va/arlington/muay-thai"));
  const homeHtml = renderToStaticMarkup(await home.default());
  assert.match(homeHtml, /href="\/gyms\/va\/arlington\/kickboxing"/);
  assert.doesNotMatch(homeHtml, /href="\/gyms\/va\/arlington\/muay-thai"/);
  const cityHtml = renderToStaticMarkup(await city.default(cityProps));
  assert.match(cityHtml, /href="\/gyms\/va\/arlington\/kickboxing"/);
  assert.doesNotMatch(cityHtml, /href="\/gyms\/va\/arlington\/muay-thai"/);
});

test("a one-gym city or discipline page stays reachable, noindex, and off the homepage popular links", async t => {
  const scranton = { ...place, id: "scranton", slug: "scranton-pa", city: "Scranton", state: "PA", lat: 41.4, lng: -75.66 };
  const thin = { ...gym, id: "thin", slug: "thin-gym", name: "Thin Gym", place_slug: "scranton-pa", city: "Scranton", state: "PA", monthly_cents: 15000, styles: ["muay_thai" as const] };
  const kick = { ...thin, id: "kick", slug: "kick-gym", name: "Kick Gym", styles: ["kickboxing" as const] };
  const mockDirectory = (rows: GymCard[]) => {
    t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
      const u = new URL(input instanceof Request ? input.url : input);
      if (u.pathname.endsWith("/places")) {
        const slug = u.searchParams.get("slug");
        return Response.json(slug?.startsWith("eq.") ? scranton : [scranton]);
      }
      if (u.pathname.endsWith("/gym_cards")) {
        const slug = u.searchParams.get("slug");
        if (slug?.startsWith("eq.")) return Response.json(rows.find((g) => g.slug === slug.slice(3)) ?? null);
        const placeSlug = u.searchParams.get("place_slug")?.replace(/^eq\./, "");
        const local = placeSlug ? rows.filter((g) => g.place_slug === placeSlug) : rows;
        const contained = u.searchParams.get("styles")?.match(/^cs\.\{([^}]+)\}$/)?.[1];
        return Response.json(contained ? local.filter((g) => g.styles.includes(contained as GymCard["styles"][number])) : local);
      }
      return fixtureResponse(input);
    });
  };
  const cityPropsThin = { params: Promise.resolve({ state: "pa", city: "scranton" }), searchParams: Promise.resolve({}) };
  const stylePropsThin = { params: Promise.resolve({ state: "pa", city: "scranton", style: "muay-thai" }), searchParams: Promise.resolve({}) };

  mockDirectory([thin]);
  assert.deepEqual((await city.generateMetadata(cityPropsThin)).robots, { index: false, follow: true });
  const soloHtml = renderToStaticMarkup(await city.default(cityPropsThin));
  assert.match(soloHtml, /href="\/gym\/thin-gym"/);
  assert.ok(!(await sitemap()).some((e) => e.url.endsWith("/gyms/pa/scranton")));
  const soloHome = renderToStaticMarkup(await home.default());
  assert.doesNotMatch(soloHome, /Scranton, PA/, "popular city chips skip a one-gym city");
  assert.match(soloHome, /href="\/gyms\/pa\/scranton"/, "a single-city state still reaches its city page");

  mockDirectory([thin, kick]);
  assert.deepEqual((await city.generateMetadata(cityPropsThin)).robots, { index: true, follow: true });
  assert.deepEqual((await style.generateMetadata(stylePropsThin)).robots, { index: false, follow: true });
  const cityHtml = renderToStaticMarkup(await city.default(cityPropsThin));
  assert.match(cityHtml, /href="\/gyms\/pa\/scranton\/muay-thai"/);
  const styleHtml = renderToStaticMarkup(await style.default(stylePropsThin));
  assert.match(styleHtml, /href="\/gym\/thin-gym"/);
  const urls = (await sitemap()).map((e) => e.url);
  assert.ok(urls.includes("https://findfightgyms.com/gyms/pa/scranton"));
  assert.ok(!urls.includes("https://findfightgyms.com/gyms/pa/scranton/muay-thai"));
  const homeHtml = renderToStaticMarkup(await home.default());
  assert.match(homeHtml, /href="\/gyms\/pa\/scranton"/);
  assert.doesNotMatch(homeHtml, /href="\/gyms\/pa\/scranton\/muay-thai"/);
});


test("a city with no listed neighbour within 25 miles still links its nearest listed cities", async t => {
  const far = { ...place, id: "far", slug: "winchester-va", city: "Winchester", lat: 39.185, lng: -78.163 };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const u = new URL(input instanceof Request ? input.url : input);
    if (u.pathname.endsWith("/places")) return Response.json(u.searchParams.get("slug")?.startsWith("eq.") ? place : [place, far]);
    if (u.pathname.endsWith("/gym_cards") && !u.searchParams.get("place_slug") && !u.searchParams.get("slug")) return Response.json([gym, { ...gym, id: "w", slug: "w-gym", place_slug: "winchester-va" }]);
    return fixtureResponse(input);
  });
  const html = renderToStaticMarkup(await city.default(cityProps));
  assert.match(html, /Nearest listed cities:/);
  assert.match(html, /href="\/gyms\/va\/winchester"/);
});


test("preview and demo routes stay noindex even with content; sitemap is empty", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => fixtureResponse(input));
  process.env.VERCEL_ENV = "preview";
  try {
    for (const metadata of [await home.generateMetadata(), await cities.generateMetadata(), await all.generateMetadata(), await events.generateMetadata(), await city.generateMetadata(cityProps), await profile.generateMetadata(gymProps)]) {
      assert.deepEqual(metadata.robots, { index: false, follow: false });
    }
    assert.deepEqual(await sitemap(), []);
    assert.equal(robots().sitemap, undefined);
    process.env.SHOW_SAMPLE = "1";
    const sampleProps = { ...gymProps, params: Promise.resolve({ slug: "sample-siam-strike-arlington-va" }) };
    assert.deepEqual((await profile.generateMetadata(sampleProps)).robots, { index: false, follow: false });
    assert.match(renderToStaticMarkup(await profile.default(sampleProps)), /Sample listing/);
    const demoHtml = renderToStaticMarkup(await profile.default(sampleProps));
    assert.doesNotMatch(demoHtml, /api\/submissions/);
    assert.doesNotMatch(demoHtml, /Corrections/);
    assert.doesNotMatch(demoHtml, /Claim this gym|\/claim\?gym=/);
    assert.deepEqual(await sitemap(), []);
  } finally {
    process.env.VERCEL_ENV = "production";
    delete process.env.SHOW_SAMPLE;
  }
});

test("all-gyms page lists every public gym alphabetically with escaped JSON-LD and no ratings", async t => {
  const hostile = { ...gym, id: "a", slug: "alpha-gym", name: 'Alpha </script><script>alert("x")</script> & \u2028' };
  const zulu = { ...gym, id: "z", slug: "zulu-gym", name: "Zulu Muay Thai" };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    if (String(input).includes("/gym_cards")) return Response.json([zulu, hostile]);
    return fixtureResponse(input);
  });
  const html = renderToStaticMarkup(await all.default());
  assert.equal((html.match(/<script/g) ?? []).length, 1);
  const schema = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert.equal(schema["@type"], "ItemList");
  assert.deepEqual(schema.itemListElement.map((i: { url: string }) => i.url),
    ["https://findfightgyms.com/gym/alpha-gym", "https://findfightgyms.com/gym/zulu-gym"]);
  assert.equal(schema.itemListElement[0].name, hostile.name);
  assert.ok(html.indexOf('href="/gym/alpha-gym"') < html.indexOf('href="/gym/zulu-gym"'));
  assert.match(html, /2 gyms listed across 1 city\./);
  assert.match(html, /href="\/gyms"/);
  assert.doesNotMatch(html, /★|reviews|Ranked by|Siam Strike/);
});

test("all-gyms pagination: 30 per page, numbered links, page routes 404 outside range", async t => {
  const many = Array.from({ length: 31 }, (_, i) => ({ ...gym, id: `g${i}`, slug: `gym-${String(i).padStart(2, "0")}`, name: `Gym ${String(i).padStart(2, "0")}` }));
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    if (String(input).includes("/gym_cards")) return Response.json(many);
    return fixtureResponse(input);
  });
  const first = renderToStaticMarkup(await all.default());
  assert.equal((first.match(/href="\/gym\/gym-/g) ?? []).length, 30);
  assert.match(first, /href="\/gym\/gym-00"/);
  assert.doesNotMatch(first, /href="\/gym\/gym-30"/);
  assert.match(first, /href="\/gyms\/all\/page\/2"/);
  assert.doesNotMatch(first, /href="\/gyms\/all\/page\/3"/);
  assert.match(first, /Page 1 of 2/);
  const props = (n: string) => ({ params: Promise.resolve({ n }), searchParams: Promise.resolve({}) });
  const second = renderToStaticMarkup(await allPage.default(props("2")));
  assert.equal((second.match(/href="\/gym\/gym-/g) ?? []).length, 1);
  assert.match(second, /href="\/gym\/gym-30"/);
  assert.match(second, /href="\/gyms\/all"/);
  assert.match(second, /Page 2 of 2/);
  const schema = JSON.parse(second.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert.deepEqual(schema.itemListElement.map((i: { position: number }) => i.position), [31]);
  const metadata = await allPage.generateMetadata(props("2"));
  assert.equal(metadata.alternates?.canonical, "https://findfightgyms.com/gyms/all/page/2");
  assert.deepEqual(metadata.robots, { index: false, follow: true });
  assert.deepEqual(await allPage.generateStaticParams(), [{ n: "2" }]);
  for (const n of ["1", "3", "02", "x", "-1"]) {
    await assert.rejects(() => allPage.generateMetadata(props(n)), /NEXT_HTTP_ERROR_FALLBACK;404/, n);
    await assert.rejects(() => allPage.default(props(n)), /NEXT_HTTP_ERROR_FALLBACK;404/, n);
  }
  const urls = (await sitemap()).map(e => e.url);
  assert.ok(!urls.some((url) => url.includes("/gyms/all")));
});

test("search page lists matching cities and gyms, and says so when nothing matches", async t => {
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => fixtureResponse(input));
  const page = (q: string | string[]) => search.default({ params: Promise.resolve({}), searchParams: Promise.resolve({ q }) });
  let html = renderToStaticMarkup(await page("test"));
  assert.match(html, /href="\/gym\/test-gym"/);
  html = renderToStaticMarkup(await page("arl"));
  assert.match(html, /href="\/gyms\/va\/arlington"/);
  html = renderToStaticMarkup(await page(["zzz", "test"]));
  assert.match(html, /No listed gyms or cities match/);
  assert.doesNotMatch(html, /href="\/gym\/test-gym"/);
});

test("profiles show what it costs, where the facts came from, and the nearest gyms", async t => {
  const near = { ...gym, id: "near", slug: "near-gym", name: "Near Gym", lat: 38.8827, lng: -77.0831 };
  const trial = { gym_id: gym.id, kind: "trial", amount_cents: 2000, currency: "usd", contract_months: null, free_trial: null, notes: null, verified_at: "2026-09-01", verified_by: "website" };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const u = String(input instanceof Request ? input.url : input);
    if (u.includes("/gym_current_prices")) return Response.json([trial]);
    if (u.includes("/gym_cards")) return Response.json(u.includes("slug=eq.") ? gym : [gym, near]);
    return fixtureResponse(input);
  });
  const html = renderToStaticMarkup(await profile.default(gymProps));
  assert.match(html, /What it costs[\s\S]{0,400}Intro \/ trial[\s\S]{0,300}from gym website[\s\S]{0,300}\$20/);
  assert.match(html, /Listed from the gym’s website · prices last verified 2026-09-01/);
  assert.match(html, /Nearby gyms in Arlington[\s\S]*href="\/gym\/near-gym"[\s\S]*mi</);
  const schema = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert.equal(schema.priceRange, "$20 trial");
  assert.deepEqual(schema.makesOffer, [{ "@type": "Offer", name: "Intro / trial", price: "20.00", priceCurrency: "USD", url: "https://findfightgyms.com/gym/test-gym" }]);
});

test("a single-gym town lists nearby gyms from neighboring cities", async t => {
  const dcGym = { ...gym, id: "dc", slug: "dc-gym", name: "DC Gym", place_slug: "washington-dc", city: "Washington", state: "DC", lat: 38.9072, lng: -77.0369 };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const u = String(input instanceof Request ? input.url : input);
    if (u.includes("/gym_cards")) return Response.json(u.includes("slug=eq.") ? gym : [gym, dcGym]);
    return fixtureResponse(input);
  });
  const html = renderToStaticMarkup(await profile.default(gymProps));
  assert.match(html, /Nearby gyms near Arlington[\s\S]*href="\/gym\/dc-gym"[\s\S]*Washington, DC · /);
  assert.doesNotMatch(html, /Nearby gyms in Arlington/);
});

test("guides index and the live pricing guide are indexable, self-canonical, and quote directory prices", async (t) => {
  const priced = { ...gym, monthly_cents: 15000, drop_in_cents: 2500, trial_cents: 0, tags: ["beginner_friendly" as const, "womens" as const], styles: ["muay_thai" as const, "kickboxing" as const] };
  const mate = { ...priced, id: "mate", slug: "mate-gym", name: "Mate Gym", monthly_cents: 18000, drop_in_cents: 3000, trial_cents: 2000, tags: ["beginner_friendly" as const, "fighter_gym" as const, "womens" as const] };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname.endsWith("/gym_cards")) return Response.json([priced, mate]);
    return fixtureResponse(input);
  });
  for (const [route, path] of [[guides, "/guides"], [kickboxingGuide, "/guides/kickboxing-gyms"], [costGuide, "/guides/muay-thai-cost"], [trialGuide, "/guides/free-trial-gyms"], [beginnerGuide, "/guides/beginner-muay-thai-gyms"], [womensGuide, "/guides/womens-muay-thai-gyms"]] as const) {
    const metadata = await route.generateMetadata();
    assert.equal(metadata.alternates?.canonical, `https://findfightgyms.com${path}`);
    assert.deepEqual(metadata.robots, { index: true, follow: true });
  }
  const indexHtml = renderToStaticMarkup(await guides.default());
  assert.match(indexHtml, /<h1[^>]*>Guides/);
  assert.match(indexHtml, /href="\/guides\/kickboxing-gyms"/);
  assert.match(indexHtml, /href="\/guides\/mma-gyms"/);
  assert.match(indexHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(indexHtml, /href="\/guides\/free-trial-gyms"/);
  assert.match(indexHtml, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(indexHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  const indexLd = [...indexHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(indexLd[0]["@type"], "CollectionPage");
  assert.equal(indexLd[0].mainEntity.numberOfItems, 7);
  assert.match(indexHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  assert.equal(indexLd[1]["@type"], "BreadcrumbList");
  const html = renderToStaticMarkup(await costGuide.default());
  assert.match(html, /Muay Thai &amp; Kickboxing Class Costs/);
  assert.match(html, /\$165/);
  assert.match(html, /href="\/gym\/test-gym"/);
  assert.match(html, /href="\/gyms\/va\/arlington"/);
  assert.match(html, /href="\/guides\/free-trial-gyms"/);
  assert.match(html, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/kickboxing-gyms"/);
  assert.match(html, /href="\/guides\/mma-gyms"/);
  assert.match(html, /href="\/claim"/);
  assert.match(html, /href="\/for-gyms"/);
  assert.match(html, /typical retail ranges for starter gear, not gym fees/i);
  assert.doesNotMatch(html, /NaN|Infinity|aggregateRating|★/);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks.map((b: { "@type": string }) => b["@type"]), ["Article", "FAQPage", "BreadcrumbList"]);
  assert.equal(blocks[1].mainEntity.length, 4);
  const trialHtml = renderToStaticMarkup(await trialGuide.default());
  assert.match(trialHtml, /Free Muay Thai &amp; Kickboxing Trial Classes/);
  assert.match(trialHtml, /href="\/gym\/test-gym"/);
  assert.match(trialHtml, /href="\/gyms\/va\/arlington"/);
  assert.match(trialHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(trialHtml, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(trialHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(trialHtml, /href="\/guides\/kickboxing-gyms"/);
  assert.match(trialHtml, /href="\/guides\/mma-gyms"/);
  assert.match(trialHtml, /href="\/for-gyms"/);
  assert.match(trialHtml, /Free trial/);
  assert.match(trialHtml, /\$20 intro/);
  assert.doesNotMatch(trialHtml, /NaN|Infinity|aggregateRating|★/);
  const trialBlocks = [...trialHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(trialBlocks.map((b: { "@type": string }) => b["@type"]), ["Article", "FAQPage", "BreadcrumbList"]);
  assert.equal(trialBlocks[1].mainEntity.length, 4);
  assert.deepEqual(trialBlocks[2].itemListElement.map((i: { name: string }) => i.name), ["Home", "Guides", "Free trial classes"]);
  const beginnerHtml = renderToStaticMarkup(await beginnerGuide.default());
  assert.match(beginnerHtml, /Beginner-Friendly Muay Thai &amp; Kickboxing Gyms/);
  assert.match(beginnerHtml, /href="\/gym\/test-gym"/);
  assert.match(beginnerHtml, /href="\/gym\/mate-gym"/);
  assert.match(beginnerHtml, /href="\/gyms\/va\/arlington"/);
  assert.match(beginnerHtml, /href="\/guides\/free-trial-gyms"/);
  assert.match(beginnerHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(beginnerHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(beginnerHtml, /href="\/guides\/kickboxing-gyms"/);
  assert.match(beginnerHtml, /href="\/guides\/mma-gyms"/);
  assert.match(beginnerHtml, /href="\/guides"/);
  assert.match(beginnerHtml, /href="\/for-gyms"/);
  assert.match(beginnerHtml, /Free trial/);
  assert.match(beginnerHtml, /\$20 intro/);
  assert.match(beginnerHtml, /Fight team/);
  assert.match(beginnerHtml, /What to expect at your first class/);
  assert.doesNotMatch(beginnerHtml, /NaN|Infinity|aggregateRating|★/);
  const beginnerBlocks = [...beginnerHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(beginnerBlocks.map((b: { "@type": string }) => b["@type"]), ["Article", "FAQPage", "BreadcrumbList"]);
  assert.equal(beginnerBlocks[1].mainEntity.length, 5);
  assert.deepEqual(beginnerBlocks[2].itemListElement.map((i: { name: string }) => i.name), ["Home", "Guides", "Beginner-friendly gyms"]);
  const beginnerMeta = await beginnerGuide.generateMetadata();
  assert.match(beginnerMeta.description ?? "", /2 of 2 listed/);
  const womensHtml = renderToStaticMarkup(await womensGuide.default());
  assert.match(womensHtml, /Women(?:'|&#x27;)s Muay Thai &amp; Kickboxing Classes/);
  assert.match(womensHtml, /href="\/gym\/test-gym"/);
  assert.match(womensHtml, /href="\/gym\/mate-gym"/);
  assert.match(womensHtml, /href="\/gyms\/va\/arlington"/);
  assert.match(womensHtml, /href="\/guides\/free-trial-gyms"/);
  assert.match(womensHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(womensHtml, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(womensHtml, /href="\/guides\/kickboxing-gyms"/);
  assert.match(womensHtml, /href="\/guides\/mma-gyms"/);
  assert.match(womensHtml, /href="\/guides"/);
  assert.match(womensHtml, /href="\/for-gyms"/);
  assert.match(womensHtml, /Free trial/);
  assert.match(womensHtml, /\$20 intro/);
  assert.match(womensHtml, /Fight team/);
  assert.match(womensHtml, /What the Women(?:'|&#x27;)s classes tag means/);
  assert.match(womensHtml, /confirm current women-only class days and times/i);
  assert.doesNotMatch(womensHtml, /NaN|Infinity|aggregateRating|★/);
  const womensBlocks = [...womensHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(womensBlocks.map((b: { "@type": string }) => b["@type"]), ["Article", "FAQPage", "BreadcrumbList"]);
  assert.equal(womensBlocks[1].mainEntity.length, 5);
  assert.deepEqual(womensBlocks[2].itemListElement.map((i: { name: string }) => i.name), ["Home", "Guides", "Women's classes"]);
  const womensMeta = await womensGuide.generateMetadata();
  assert.match(womensMeta.description ?? "", /2 of 2 listed/);
  const kickboxingHtml = renderToStaticMarkup(await kickboxingGuide.default());
  assert.match(kickboxingHtml, /Kickboxing Gyms in NY, NJ, PA, MD, VA &amp; DC/);
  assert.match(kickboxingHtml, /href="\/gym\/test-gym"/);
  assert.match(kickboxingHtml, /href="\/gym\/mate-gym"/);
  assert.match(kickboxingHtml, /href="\/gyms\/va\/arlington"/);
  assert.match(kickboxingHtml, /href="\/guides\/free-trial-gyms"/);
  assert.match(kickboxingHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(kickboxingHtml, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(kickboxingHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(kickboxingHtml, /href="\/guides"/);
  assert.match(kickboxingHtml, /href="\/for-gyms"/);
  assert.match(kickboxingHtml, /Free trial/);
  assert.match(kickboxingHtml, /\$20 intro/);
  assert.match(kickboxingHtml, /Fight team/);
  assert.match(kickboxingHtml, /Muay Thai is stored as its own discipline/);
  assert.match(kickboxingHtml, /How this kickboxing list is chosen/);
  assert.doesNotMatch(kickboxingHtml, /NaN|Infinity|aggregateRating|★/);
  const kickboxingBlocks = [...kickboxingHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(kickboxingBlocks.map((b: { "@type": string }) => b["@type"]), ["Article", "ItemList", "FAQPage", "BreadcrumbList"]);
  assert.equal(kickboxingBlocks[1].numberOfItems, 2);
  assert.equal(kickboxingBlocks[2].mainEntity.length, 5);
  assert.deepEqual(kickboxingBlocks[3].itemListElement.map((i: { name: string }) => i.name), ["Home", "Guides", "Kickboxing gyms"]);
  const kickboxingMeta = await kickboxingGuide.generateMetadata();
  assert.match(kickboxingMeta.description ?? "", /2 of 2 listed/);
  assert.equal(kickboxingMeta.alternates?.canonical, "https://findfightgyms.com/guides/kickboxing-gyms");
  assert.match(kickboxingHtml, /href="\/guides\/mma-gyms"/);
});

test("MMA guide lists matching gyms, affordable prices, JSON-LD, and cross-links", async (t) => {
  const priced = { ...gym, monthly_cents: 18000, drop_in_cents: 2500, trial_cents: 0, tags: ["beginner_friendly" as const, "womens" as const], styles: ["muay_thai" as const, "mma" as const, "bjj" as const] };
  const mate = { ...priced, id: "mate", slug: "mate-gym", name: "Mate Gym", monthly_cents: 12000, drop_in_cents: 3000, trial_cents: 2000, tags: ["beginner_friendly" as const, "fighter_gym" as const] };
  const muayOnly = { ...gym, id: "muay", slug: "muay-gym", name: "Muay Gym", styles: ["muay_thai" as const], monthly_cents: 9000, trial_cents: 0 };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname.endsWith("/gym_cards")) {
      const slug = url.searchParams.get("slug");
      const rows = [priced, mate, muayOnly];
      if (slug?.startsWith("eq.")) return Response.json(rows.find((g) => g.slug === slug.slice(3)) ?? null);
      return Response.json(rows);
    }
    return fixtureResponse(input);
  });
  const metadata = await mmaGuide.generateMetadata();
  assert.equal(metadata.alternates?.canonical, "https://findfightgyms.com/guides/mma-gyms");
  assert.deepEqual(metadata.robots, { index: true, follow: true });
  assert.match(metadata.title as string, /MMA Gyms in DC, MD, VA, NY, NJ & PA \(2027 Guide\)/);
  assert.match(metadata.description ?? "", /2 of 3 listed/);
  const html = renderToStaticMarkup(await mmaGuide.default());
  assert.match(html, /MMA Gyms in DC, MD, VA, NY, NJ &amp; PA \(2027 Guide\)/);
  assert.match(html, /href="\/gym\/test-gym"/);
  assert.match(html, /href="\/gym\/mate-gym"/);
  assert.doesNotMatch(html, /href="\/gym\/muay-gym"/);
  assert.match(html, /href="\/gyms\/va\/arlington"/);
  assert.match(html, /Affordable MMA gyms/);
  assert.match(html, /Mate Gym[\s\S]*\$120\/mo/);
  assert.match(html, /What to expect at an MMA gym/);
  assert.match(html, /How MMA classes are usually structured/);
  assert.match(html, /How to pick an MMA gym/);
  assert.match(html, /Beginner tips/);
  assert.match(html, /href="\/guides\/kickboxing-gyms"/);
  assert.match(html, /href="\/guides\/free-trial-gyms"/);
  assert.match(html, /href="\/for-gyms"/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined|aggregateRating|★/);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks.map((b: { "@type": string }) => b["@type"]), ["Article", "ItemList", "FAQPage", "BreadcrumbList"]);
  assert.equal(blocks[1].numberOfItems, 2);
  assert.equal(blocks[2].mainEntity.length, 6);
  assert.deepEqual(blocks[3].itemListElement.map((i: { name: string }) => i.name), ["Home", "Guides", "MMA gyms"]);
  const mmaGymHtml = renderToStaticMarkup(await profile.default({ params: Promise.resolve({ slug: priced.slug }), searchParams: Promise.resolve({}) }));
  assert.match(mmaGymHtml, /href="\/guides\/mma-gyms"/);
  const muayGymHtml = renderToStaticMarkup(await profile.default({ params: Promise.resolve({ slug: muayOnly.slug }), searchParams: Promise.resolve({}) }));
  assert.doesNotMatch(muayGymHtml, /href="\/guides\/mma-gyms"/);
});

test("Delaware County guide lists matching PA gyms, nearby towns, JSON-LD, and cross-links", async (t) => {
  const springfield = { ...place, id: "springfield-pa", slug: "springfield-pa", city: "Springfield", state: "PA", lat: 39.93, lng: -75.32 };
  const folsom = { ...place, id: "folsom-pa", slug: "folsom-pa", city: "Folsom", state: "PA", lat: null, lng: null };
  const philly = { ...place, id: "philadelphia-pa", slug: "philadelphia-pa", city: "Philadelphia", state: "PA", lat: 39.95, lng: -75.16 };
  const delco = { ...gym, id: "delco", slug: "delco-mma-fitness-springfield-pa", name: "Delco MMA & Fitness", city: "Springfield", state: "PA", place_slug: springfield.slug, styles: ["muay_thai" as const, "kickboxing" as const, "mma" as const, "bjj" as const], tags: ["beginner_friendly" as const, "fighter_gym" as const], lat: 39.923330440805, lng: -75.315527570771, monthly_cents: null, trial_cents: null };
  const quintella = { ...gym, id: "quintella", slug: "quintella-mma-folsom-pa", name: "Quintella MMA", city: "Folsom", state: "PA", place_slug: folsom.slug, styles: ["muay_thai" as const, "bjj" as const], tags: ["beginner_friendly" as const], lat: null, lng: null, monthly_cents: null, trial_cents: null };
  const onyx = { ...gym, id: "onyx", slug: "onyx-combat-sports-newtown-square-pa", name: "Onyx Combat Sports", city: "Newtown Square", state: "PA", place_slug: "newtown-square-pa", styles: ["muay_thai" as const, "kickboxing" as const], tags: ["beginner_friendly" as const], lat: 39.977560575779, lng: -75.434176974241, monthly_cents: null, trial_cents: null };
  const phillyGym = { ...gym, id: "philly", slug: "juniper-muay-thai-philadelphia-pa", name: "Juniper Muay Thai", city: "Philadelphia", state: "PA", place_slug: philly.slug, styles: ["muay_thai" as const], lat: 39.93, lng: -75.17 };
  const newtown = { ...place, id: "newtown-square-pa", slug: "newtown-square-pa", city: "Newtown Square", state: "PA", lat: 39.98, lng: -75.41 };
  const rows = [delco, quintella, onyx, phillyGym];
  const places = [springfield, folsom, philly, newtown];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    if (url.pathname.endsWith("/gym_cards")) {
      const slug = url.searchParams.get("slug");
      if (slug?.startsWith("eq.")) return Response.json(rows.find((g) => g.slug === slug.slice(3)) ?? null);
      const placeSlug = url.searchParams.get("place_slug")?.replace(/^eq\./, "");
      return Response.json(placeSlug ? rows.filter((g) => g.place_slug === placeSlug) : rows);
    }
    if (url.pathname.endsWith("/places")) {
      const slug = url.searchParams.get("slug");
      if (slug?.startsWith("eq.")) return Response.json(places.find((p) => p.slug === slug.slice(3)) ?? null);
      const inFilter = url.searchParams.get("slug");
      if (inFilter?.startsWith("in.")) {
        const wanted = inFilter.slice(4, -1).split(",");
        return Response.json(places.filter((p) => wanted.includes(p.slug)));
      }
      return Response.json(places);
    }
    return fixtureResponse(input);
  });

  const metadata = await delcoGuide.generateMetadata();
  assert.equal(metadata.alternates?.canonical, "https://findfightgyms.com/guides/delaware-county-pa-gyms");
  assert.deepEqual(metadata.robots, { index: true, follow: true });
  assert.match(metadata.title as string, /Delaware County, PA \(Delco\)/);
  assert.match(metadata.description ?? "", /3 listed gyms in Delaware County/);

  const html = renderToStaticMarkup(await delcoGuide.default());
  assert.match(html, /Muay Thai, Kickboxing, BJJ &amp; MMA Gyms in Delaware County, PA \(Delco\)/);
  assert.match(html, /href="\/gym\/delco-mma-fitness-springfield-pa"/);
  assert.match(html, /href="\/gym\/quintella-mma-folsom-pa"/);
  assert.match(html, /href="\/gym\/onyx-combat-sports-newtown-square-pa"/);
  assert.doesNotMatch(html, /href="\/gym\/juniper-muay-thai-philadelphia-pa"/);
  assert.doesNotMatch(html, /href="\/gyms\/pa\/springfield"/);
  assert.doesNotMatch(html, /href="\/gyms\/pa\/folsom"/);
  assert.match(html, /Springfield, PA/);
  assert.match(html, /No gym is listed in Drexel Hill/);
  assert.match(html, /No gym is listed in Clifton Heights/);
  assert.match(html, /No gym is listed in Prospect Park/);
  assert.match(html, /No gym is listed in Morton/);
  assert.match(html, /href="\/gyms\/pa"/);
  assert.match(html, /href="\/gyms\/pa\/philadelphia"/);
  assert.doesNotMatch(html, /NaN|Infinity|undefined|aggregateRating|★/);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks.map((b: { "@type": string }) => b["@type"]), ["Article", "ItemList", "FAQPage", "BreadcrumbList"]);
  assert.equal(blocks[1].numberOfItems, 3);
  assert.ok(blocks[2].mainEntity.length >= 4);
  assert.deepEqual(blocks[3].itemListElement.map((i: { name: string }) => i.name), ["Home", "Guides", "Delaware County gyms"]);

  const paHtml = renderToStaticMarkup(await stateHub.default({ params: Promise.resolve({ state: "pa" }), searchParams: Promise.resolve({}) }));
  assert.match(paHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  const phillyHtml = renderToStaticMarkup(await city.default({ params: Promise.resolve({ state: "pa", city: "philadelphia" }), searchParams: Promise.resolve({}) }));
  assert.match(phillyHtml, /Nearby Delaware County/);
  assert.match(phillyHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  const delcoGymHtml = renderToStaticMarkup(await profile.default({ params: Promise.resolve({ slug: delco.slug }), searchParams: Promise.resolve({}) }));
  assert.match(delcoGymHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  const phillyGymHtml = renderToStaticMarkup(await profile.default({ params: Promise.resolve({ slug: phillyGym.slug }), searchParams: Promise.resolve({}) }));
  assert.doesNotMatch(phillyGymHtml, /href="\/guides\/delaware-county-pa-gyms"/);
});

test("about and privacy pages are indexable, self-canonical, and state the method and the data handling plainly", async (t) => {
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => fixtureResponse(input));
  for (const [route, path] of [[about, "/about"], [privacy, "/privacy"]] as const) {
    const metadata = await route.generateMetadata();
    assert.equal(metadata.alternates?.canonical, `https://findfightgyms.com${path}`);
    assert.deepEqual(metadata.robots, { index: true, follow: true });
  }
  const aboutHtml = renderToStaticMarkup(await about.default());
  assert.match(aboutHtml, /<h1[^>]*>About FightGyms/);
  assert.match(aboutHtml, /manually checked[\s\S]*verified by phone[\s\S]*owner-supplied[\s\S]*from gym website[\s\S]*reported by a member/, "verification tiers, in the order the site ranks them");
  assert.match(aboutHtml, /never (invent|estimate)/i);
  assert.match(aboutHtml, /href="\/privacy"/);
  assert.match(aboutHtml, /in VA/);
  assert.doesNotMatch(aboutHtml, /Maryland and Virginia|Washington, DC, Maryland/);
  assert.doesNotMatch(aboutHtml, /Google rating|reviews|★/);
  const privacyHtml = renderToStaticMarkup(await privacy.default());
  assert.match(privacyHtml, /<h1[^>]*>Privacy/);
  assert.match(privacyHtml, /contact email/i);
  assert.match(privacyHtml, /Vercel Web Analytics/);
  assert.doesNotMatch(privacyHtml, /Google Analytics|GA4|cookie banner/i, "must not describe tooling the site does not run");
  assert.match(privacyHtml, /do not set cookies/);
});

test("multi-city state hubs list cities, guides and gyms; DC redirects; unknown states 404", async t => {
  const alexandria = { ...place, id: "alex", slug: "alexandria-va", city: "Alexandria" };
  const dc = { ...place, id: "dc", slug: "washington-dc", city: "Washington", state: "DC" };
  const alexGym = { ...gym, id: "alex-gym", slug: "alex-gym", name: "Alex Gym", place_slug: "alexandria-va", city: "Alexandria", monthly_cents: 12000 };
  const dcGym = { ...gym, id: "dc-gym", slug: "dc-gym", name: "DC Gym", place_slug: "washington-dc", city: "Washington", state: "DC", monthly_cents: 14000 };
  const priced = { ...gym, monthly_cents: 15000 };
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const u = new URL(input instanceof Request ? input.url : input);
    if (u.pathname.endsWith("/places")) {
      const slug = u.searchParams.get("slug");
      if (slug?.startsWith("eq.")) {
        const wanted = slug.slice(3);
        return Response.json([place, alexandria, dc].find((p) => p.slug === wanted) ?? null);
      }
      return Response.json([place, alexandria, dc]);
    }
    if (u.pathname.endsWith("/gym_cards")) {
      const rows = [priced, alexGym, dcGym];
      const slug = u.searchParams.get("slug");
      if (slug?.startsWith("eq.")) return Response.json(rows.find((g) => g.slug === slug.slice(3)) ?? null);
      const placeSlug = u.searchParams.get("place_slug")?.replace(/^eq\./, "");
      return Response.json(placeSlug ? rows.filter((g) => g.place_slug === placeSlug) : rows);
    }
    return fixtureResponse(input);
  });

  assert.deepEqual(await stateHub.generateStaticParams(), [{ state: "va" }]);
  const metadata = await stateHub.generateMetadata(stateProps);
  assert.equal(metadata.alternates?.canonical, "https://findfightgyms.com/gyms/va");
  assert.equal(metadata.openGraph?.url, "https://findfightgyms.com/gyms/va");
  assert.match(metadata.title as string, /Virginia/);
  assert.match(metadata.description ?? "", /2 Muay Thai and kickboxing gyms are listed across 2 cities in Virginia/);
  assert.deepEqual(metadata.robots, { index: true, follow: true });

  const html = renderToStaticMarkup(await stateHub.default(stateProps));
  assert.match(html, /Home<\/a> \/ <a[^>]*>Gyms<\/a> \/ Virginia/);
  assert.match(html, /href="\/gyms\/va\/arlington"/);
  assert.match(html, /href="\/gyms\/va\/alexandria"/);
  assert.match(html, /City guides in Virginia/);
  assert.match(html, /href="\/gym\/test-gym"/);
  assert.match(html, /href="\/gym\/alex-gym"/);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal(blocks[0]["@type"], "CollectionPage");
  assert.equal(blocks[0].mainEntity["@type"], "ItemList");
  assert.deepEqual(blocks[0].mainEntity.itemListElement.map((i: { url: string }) => i.url),
    ["https://findfightgyms.com/gyms/va/alexandria", "https://findfightgyms.com/gyms/va/arlington"]);
  assert.equal(blocks[1]["@type"], "BreadcrumbList");
  assert.deepEqual(blocks[1].itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Home", "https://findfightgyms.com/"], ["Gyms", "https://findfightgyms.com/gyms"], ["Virginia", "https://findfightgyms.com/gyms/va"]]);
  assert.equal(blocks[2]["@type"], "FAQPage");
  assert.match(html, /href="\/guides\/kickboxing-gyms"/);
  assert.match(html, /href="\/guides\/mma-gyms"/);
  assert.match(html, /href="\/guides\/muay-thai-cost"/);
  assert.match(html, /href="\/guides\/free-trial-gyms"/);
  assert.match(html, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(html, /Questions about gyms in Virginia/);

  await assert.rejects(() => stateHub.generateMetadata(dcStateProps), redirectsToDc);
  await assert.rejects(() => stateHub.default(dcStateProps), redirectsToDc);
  for (const slug of ["zz", "VA", "virginia"]) {
    const props = { params: Promise.resolve({ state: slug }), searchParams: Promise.resolve({}) };
    await assert.rejects(() => stateHub.generateMetadata(props), /NEXT_HTTP_ERROR_FALLBACK;404/, slug);
    await assert.rejects(() => stateHub.default(props), /NEXT_HTTP_ERROR_FALLBACK;404/, slug);
  }

  const cityHtml = renderToStaticMarkup(await city.default(cityProps));
  assert.match(cityHtml, /href="\/gyms\/va"[^>]*>Virginia</);
  const dcCity = renderToStaticMarkup(await city.default({ params: Promise.resolve({ state: "dc", city: "washington" }), searchParams: Promise.resolve({}) }));
  assert.doesNotMatch(dcCity, /href="\/gyms\/dc"/);
  assert.match(dcCity, /Gyms<\/a> \/ DC \//);

  const vaGymHtml = renderToStaticMarkup(await profile.default(gymProps));
  assert.match(vaGymHtml, /href="\/gyms\/va"[^>]*>Virginia</);
  const vaCrumbs = [...vaGymHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))[1];
  assert.deepEqual(vaCrumbs.itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Gyms", "https://findfightgyms.com/gyms"], ["Virginia", "https://findfightgyms.com/gyms/va"], ["Arlington, VA", "https://findfightgyms.com/gyms/va/arlington"], ["Test gym", "https://findfightgyms.com/gym/test-gym"]]);
  const dcGymHtml = renderToStaticMarkup(await profile.default({ ...gymProps, params: Promise.resolve({ slug: "dc-gym" }) }));
  assert.doesNotMatch(dcGymHtml, /href="\/gyms\/dc"/);
  const dcCrumbs = [...dcGymHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))[1];
  assert.deepEqual(dcCrumbs.itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Gyms", "https://findfightgyms.com/gyms"], ["Washington, DC", "https://findfightgyms.com/gyms/dc/washington"], ["DC Gym", "https://findfightgyms.com/gym/dc-gym"]]);

  const indexHtml = renderToStaticMarkup(await cities.default());
  assert.match(indexHtml, /Browse by State/);
  assert.match(indexHtml, /href="\/gyms\/va"/);
  assert.match(indexHtml, /href="\/gyms\/dc\/washington"/);
  assert.doesNotMatch(indexHtml, /href="\/gyms\/dc"/);
  assert.match(indexHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  const indexLd = [...indexHtml.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(indexLd.map((b: { "@type": string }) => b["@type"]), ["CollectionPage", "BreadcrumbList"]);
  assert.deepEqual(indexLd[0].mainEntity.itemListElement.map((i: { url: string; name: string }) => [i.name, i.url]),
    [["District of Columbia", "https://findfightgyms.com/gyms/dc/washington"], ["Virginia", "https://findfightgyms.com/gyms/va"]]);
  assert.deepEqual(indexLd[1].itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Home", "https://findfightgyms.com/"], ["Gyms by city", "https://findfightgyms.com/gyms"]]);

  const homeHtml = renderToStaticMarkup(await home.default());
  assert.match(homeHtml, /Browse by state:/);
  assert.match(homeHtml, /href="\/gyms\/va"/);
  assert.match(homeHtml, /href="\/gyms\/dc\/washington"/);

  const urls = (await sitemap()).map((e) => e.url);
  assert.ok(urls.includes("https://findfightgyms.com/gyms/va"));
  assert.ok(!urls.includes("https://findfightgyms.com/gyms/dc"));
});
