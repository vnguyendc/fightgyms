import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { directoryCoverage } from "../src/lib/directory-coverage";
import { FOUNDING_MAIL_BODY, FOUNDING_MAIL_SUBJECT, foundingMailto, salesEmail } from "../src/lib/sales";
import { gym } from "./fixtures";

test("directory coverage counts gyms, cities, states and published trials", () => {
  assert.deepEqual(directoryCoverage([]), { gyms: 0, cities: 0, states: 0, trials: 0 });
  const rows = [
    { ...gym, place_slug: "arlington-va", state: "VA", trial_cents: 0 },
    { ...gym, id: "b", slug: "b", place_slug: "washington-dc", state: "DC", trial_cents: 2000 },
    { ...gym, id: "c", slug: "c", place_slug: "arlington-va", state: "VA", trial_cents: null },
  ];
  assert.deepEqual(directoryCoverage(rows), { gyms: 3, cities: 2, states: 2, trials: 2 });
});

test("founding mailto prefills a short owner reply", () => {
  const href = foundingMailto("owners@findfightgyms.com");
  assert.equal(salesEmail("owners@findfightgyms.com"), "owners@findfightgyms.com");
  assert.match(href, /^mailto:owners@findfightgyms.com\?/);
  assert.ok(href.includes(`subject=${encodeURIComponent(FOUNDING_MAIL_SUBJECT)}`));
  assert.ok(href.includes(`body=${encodeURIComponent(FOUNDING_MAIL_BODY)}`));
  assert.match(FOUNDING_MAIL_BODY, /Gym name:/);
  assert.match(FOUNDING_MAIL_BODY, /City\/State:/);
  assert.match(FOUNDING_MAIL_BODY, /Listing URL \(if known\):/);
});

test("unconfigured /for-gyms keeps the founding offer, disclosures, and honest empty coverage", async () => {
  Object.assign(process.env, { NODE_ENV: "production" });
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.SHOW_SAMPLE;
  delete process.env.NEXT_PUBLIC_SALES_EMAIL;
  delete process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_FEATURED_PRICE_ID;
  const page = await import("../src/app/for-gyms/page");
  const metadata = await page.generateMetadata();
  assert.equal(metadata.alternates?.canonical, "https://findfightgyms.com/for-gyms");
  const html = renderToStaticMarkup(await page.default());
  assert.match(html, /For gym owners/);
  assert.match(html, /\$149/);
  assert.match(html, /~\$12\.42\/mo/);
  assert.match(html, /Live directory counts appear here when listings are connected/);
  assert.doesNotMatch(html, /Directory temporarily unavailable/);
  assert.match(html, /Free listing vs\. Founding Featured/);
  assert.match(html, /href="\/for-gyms\/badge"/);
  assert.match(html, /href="\/claim"/);
  assert.match(html, /Example featured listing/);
  assert.match(html, /Example Muay Thai/);
  assert.match(html, />Featured</);
  assert.doesNotMatch(html, /href="\/gym\/example-featured-listing"/);
  assert.match(html, /does not change search rankings on Google/);
  assert.match(html, /does not promise visitors or new members/);
  assert.match(html, /Claiming a gym is still free/);
  assert.match(html, /owner-supplied and are not independently checked/);
  assert.match(html, /mark the gym featured by hand/);
  assert.match(html, /Questions from gym owners/);
  assert.match(html, /Is claiming the same as a featured listing/);
  assert.match(html, /How does activation work/);
  assert.match(html, /What happens after 1 year/);
  assert.match(html, /How do monthly click counts work/);
  assert.match(html, /How does the free website badge work/);
  assert.doesNotMatch(html, /mailto:|buy\.stripe\.com/);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks.map((b: { "@type": string }) => b["@type"]), ["WebPage", "FAQPage", "BreadcrumbList"]);
  assert.equal(blocks[1].mainEntity.length, 5);
  assert.deepEqual(blocks[2].itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Home", "https://findfightgyms.com/"], ["For gym owners", "https://findfightgyms.com/for-gyms"]]);
});

test("founding offer mailto uses the prefilled template when a sales email is set", async () => {
  Object.assign(process.env, { NODE_ENV: "production", NEXT_PUBLIC_SALES_EMAIL: "owners@findfightgyms.com" });
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_FEATURED_PRICE_ID;
  const page = await import("../src/app/for-gyms/page");
  const html = renderToStaticMarkup(await page.default());
  assert.match(html, /Email us about a founding listing/);
  const href = foundingMailto("owners@findfightgyms.com");
  assert.match(html, /mailto:owners@findfightgyms.com\?/);
  assert.ok(html.includes(`subject=${encodeURIComponent(FOUNDING_MAIL_SUBJECT)}`));
  assert.ok(html.includes("Gym%20name"));
  assert.ok(html.includes("City%2FState"));
  assert.ok(html.includes("Listing%20URL"));
  assert.ok(href.includes("body="));
  delete process.env.NEXT_PUBLIC_SALES_EMAIL;
});

test("demo /for-gyms shows sample coverage counts without treating them as live gyms", async () => {
  Object.assign(process.env, { NODE_ENV: "development", SHOW_SAMPLE: "1" });
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_FEATURED_PRICE_ID;
  const page = await import("../src/app/for-gyms/page");
  const html = renderToStaticMarkup(await page.default());
  assert.match(html, /Gyms listed/);
  assert.match(html, />6</);
  assert.match(html, /Cities covered/);
  assert.match(html, /States \/ DC covered/);
  assert.match(html, /fictional demo listings/);
  assert.doesNotMatch(html, /Live directory counts appear here when listings are connected/);
});
