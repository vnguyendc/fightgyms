import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { badgeSlug, badgeSnippet } from "../src/lib/badge";

test("badge snippet links to the gym page with a plain followed link and gym alt text", () => {
  const html = badgeSnippet({ slug: "lions-fight-brooklyn-ny", name: "Lions \"Fight\" & Co" }, false, "https://www.findfightgyms.com");
  assert.equal(html, '<a href="https://www.findfightgyms.com/gym/lions-fight-brooklyn-ny"><img src="https://www.findfightgyms.com/badge/listed.svg" width="180" height="48" alt="Lions &quot;Fight&quot; &amp; Co on FindFightGyms"></a>');
  assert.doesNotMatch(html, /nofollow|rel=/);
  assert.match(badgeSnippet({ slug: "x", name: "X" }, true, "https://a.test"), /\/badge\/listed-dark\.svg/);
});

test("generic snippet links to the homepage", () => {
  assert.equal(badgeSnippet(null, false, "https://a.test"), '<a href="https://a.test/"><img src="https://a.test/badge/listed.svg" width="180" height="48" alt="Listed on FindFightGyms"></a>');
});

test("only slug-shaped gym params are looked up", () => {
  assert.equal(badgeSlug("lions-fight-brooklyn-ny"), "lions-fight-brooklyn-ny");
  assert.equal(badgeSlug(["a-b", "c"]), "a-b");
  for (const bad of [undefined, "", "../x", "A-B", "a b", "-a", "a".repeat(200)]) assert.equal(badgeSlug(bad), null);
});

test("badge svgs are small, self-contained and say Listed on FindFightGyms", () => {
  for (const f of ["listed.svg", "listed-dark.svg"]) {
    const svg = readFileSync(new URL(`../public/badge/${f}`, import.meta.url), "utf8");
    assert.match(svg, /width="180" height="48"/);
    assert.match(svg, /Listed on FindFightGyms/);
    assert.doesNotMatch(svg, /@import|<image|href=|url\(/);
    assert.ok(svg.length < 2048);
  }
});

test("badge page prefills a known gym, falls back to the homepage, and keeps one canonical", async t => {
  Object.assign(process.env, {
    NODE_ENV: "production", VERCEL_ENV: "production",
    NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:1", NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-only-not-real",
  });
  delete process.env.SHOW_SAMPLE;
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { gym } = await import("./fixtures");
  const page = await import("../src/app/for-gyms/badge/page");
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
    const url = new URL(input instanceof Request ? input.url : input);
    return Response.json(url.searchParams.get("slug") === `eq.${gym.slug}` ? gym : null);
  });
  const props = (p: Record<string, string>) => ({ searchParams: Promise.resolve(p) });
  const known = renderToStaticMarkup(await page.default(props({ gym: gym.slug })));
  assert.ok(known.includes(`/gym/${gym.slug}&quot;&gt;&lt;img`));
  assert.ok(known.includes(`on FindFightGyms&quot;&gt;&lt;/a&gt;`));
  const missing = renderToStaticMarkup(await page.default(props({ gym: "no-such-gym" })));
  assert.match(missing, /could not find that gym/);
  assert.ok(missing.includes("&lt;a href=&quot;https://findfightgyms.com/&quot;"));
  const bare = await page.generateMetadata(props({}));
  const prefilled = await page.generateMetadata(props({ gym: gym.slug }));
  assert.equal(bare.alternates?.canonical, "https://findfightgyms.com/for-gyms/badge");
  assert.equal(prefilled.alternates?.canonical, "https://findfightgyms.com/for-gyms/badge");
  assert.deepEqual(bare.robots, { index: true, follow: true });
  assert.deepEqual(prefilled.robots, { index: false, follow: true });
});
