import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as home from "../src/app/page";
import * as cities from "../src/app/gyms/page";
import * as all from "../src/app/gyms/all/page";
import * as allPage from "../src/app/gyms/all/page/[n]/page";
import * as events from "../src/app/events/page";
import * as claim from "../src/app/claim/page";
import * as stateHub from "../src/app/gyms/[state]/page";
import * as city from "../src/app/gyms/[state]/[city]/page";
import * as style from "../src/app/gyms/[state]/[city]/[style]/page";
import * as profile from "../src/app/gym/[slug]/page";
import * as search from "../src/app/search/page";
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

Object.assign(process.env, { NODE_ENV: "production" });
delete process.env.NEXT_PUBLIC_SUPABASE_URL;
delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
delete process.env.SHOW_SAMPLE;

test("unconfigured directory pages have self canonicals, noindex, and explicit unavailable UI", async () => {
  for (const [route, path] of [[home, "/"], [cities, "/gyms"], [all, "/gyms/all"], [events, "/events"]] as const) {
    assert.equal(typeof route.generateMetadata, "function");
    const metadata = await route.generateMetadata();
    assert.equal(metadata.alternates?.canonical, `https://findfightgyms.com${path === "/" ? "" : path}`);
    assert.deepEqual(metadata.robots, { index: false, follow: false });
    const html = renderToStaticMarkup(await route.default());
    assert.match(html, /Directory temporarily unavailable/);
    assert.doesNotMatch(html, / cities across /);
    assert.doesNotMatch(html, /Siam Strike|Sample Arena|verified drop-in|Every number|Tapology|most active fighters/);
    if (path === "/") {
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
    }
  }
});

test("production has no sample route params or sitemap without a backend", async () => {
  assert.deepEqual(await sitemap(), []);
  assert.equal(robots().sitemap, undefined);
  for (const route of [stateHub, city, style, profile, allPage]) assert.deepEqual(await route.generateStaticParams(), []);
});

test("fictional city, style and profile requests are 404s, not empty success pages", async () => {
  await assert.rejects(() => stateHub.default({ params: Promise.resolve({ state: "va" }), searchParams: Promise.resolve({}) }), /NEXT_HTTP_ERROR_FALLBACK;404/);
  await assert.rejects(() => city.default({ params: Promise.resolve({ state: "va", city: "arlington" }), searchParams: Promise.resolve({}) }), /NEXT_HTTP_ERROR_FALLBACK;404/);
  await assert.rejects(() => style.default({ params: Promise.resolve({ state: "va", city: "arlington", style: "muay-thai" }), searchParams: Promise.resolve({}) }), /NEXT_HTTP_ERROR_FALLBACK;404/);
  await assert.rejects(() => profile.default({ params: Promise.resolve({ slug: "sample-siam-strike-arlington-va" }), searchParams: Promise.resolve({}) }), /NEXT_HTTP_ERROR_FALLBACK;404/);
  await assert.rejects(() => allPage.default({ params: Promise.resolve({ n: "2" }), searchParams: Promise.resolve({}) }), /NEXT_HTTP_ERROR_FALLBACK;404/);
});

test("claim stays noindex and says the feature is not available yet, independently of Jev signups", async () => {
  const html = renderToStaticMarkup(await claim.default({ searchParams: Promise.resolve({}), params: Promise.resolve({}) }));
  assert.doesNotMatch(html, /<form|api\/submissions|verified badge|paused|Jev/i);
  assert.match(html, /not available yet/);
  assert.equal(claim.metadata.alternates?.canonical, "https://findfightgyms.com/claim");
  // Layout imports build-time next/font and CSS; check its static footer copy offline.
  const layout = readFileSync(new URL("../src/app/layout.tsx", import.meta.url), "utf8");
  const header = readFileSync(new URL("../src/components/SiteHeader.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(layout, /paused/i);
  assert.match(layout, /Claim or submit a gym/);
  assert.match(layout, /For gym owners/);
  assert.match(layout, /href="\/guides"/);
  assert.match(header, /<SiteSearch/);
  assert.match(header, /href="\/guides"/);
  assert.match(header, /showEvents &&/);
});

test("guides pages stay self-canonical and noindex without a backend", async () => {
  for (const [route, path] of [[guides, "/guides"], [kickboxingGuide, "/guides/kickboxing-gyms"], [mmaGuide, "/guides/mma-gyms"], [delcoGuide, "/guides/delaware-county-pa-gyms"], [costGuide, "/guides/muay-thai-cost"], [trialGuide, "/guides/free-trial-gyms"], [beginnerGuide, "/guides/beginner-muay-thai-gyms"], [womensGuide, "/guides/womens-muay-thai-gyms"]] as const) {
    const metadata = await route.generateMetadata();
    assert.equal(metadata.alternates?.canonical, `https://findfightgyms.com${path}`);
    assert.deepEqual(metadata.robots, { index: false, follow: false });
  }
  const indexHtml = renderToStaticMarkup(await guides.default());
  assert.match(indexHtml, /href="\/guides\/kickboxing-gyms"/);
  assert.match(indexHtml, /href="\/guides\/mma-gyms"/);
  assert.match(indexHtml, /href="\/guides\/muay-thai-cost"/);
  assert.match(indexHtml, /href="\/guides\/free-trial-gyms"/);
  assert.match(indexHtml, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(indexHtml, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.match(indexHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  assert.doesNotMatch(indexHtml, /Siam Strike|Sample Arena/);
  const costHtml = renderToStaticMarkup(await costGuide.default());
  assert.match(costHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(costHtml, /Siam Strike|NaN|Infinity/);
  const trialHtml = renderToStaticMarkup(await trialGuide.default());
  assert.match(trialHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(trialHtml, /Siam Strike|NaN|Infinity/);
  const beginnerHtml = renderToStaticMarkup(await beginnerGuide.default());
  assert.match(beginnerHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(beginnerHtml, /Siam Strike|NaN|Infinity/);
  const womensHtml = renderToStaticMarkup(await womensGuide.default());
  assert.match(womensHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(womensHtml, /Siam Strike|NaN|Infinity/);
  const kickboxingHtml = renderToStaticMarkup(await kickboxingGuide.default());
  assert.match(kickboxingHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(kickboxingHtml, /Siam Strike|NaN|Infinity/);
  const mmaHtml = renderToStaticMarkup(await mmaGuide.default());
  assert.match(mmaHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(mmaHtml, /Siam Strike|NaN|Infinity/);
  const delcoHtml = renderToStaticMarkup(await delcoGuide.default());
  assert.match(delcoHtml, /Directory temporarily unavailable/);
  assert.doesNotMatch(delcoHtml, /Siam Strike|NaN|Infinity/);
});

test("search page is noindex, escapes the query, and shows the unavailable state without a backend", async () => {
  assert.deepEqual(search.metadata.robots, { index: false, follow: false });
  assert.equal(search.metadata.alternates?.canonical, "https://findfightgyms.com/search");
  const html = renderToStaticMarkup(await search.default({ params: Promise.resolve({}), searchParams: Promise.resolve({ q: "<script>alert(1)</script>" }) }));
  assert.match(html, /Directory temporarily unavailable/);
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /name="q"/);
});
