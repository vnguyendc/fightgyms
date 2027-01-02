import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import CityPage from "../src/components/CityPage";
import StatePage from "../src/components/StatePage";
import SiteJsonLd from "../src/components/SiteJsonLd";
import GymCard from "../src/components/GymCard";
import SiteSearch from "../src/components/SiteSearch";
import SuggestionList from "../src/components/SuggestionList";
import { money } from "../src/lib/data";
import { gym, place } from "./fixtures";

test("city structured data cannot break out of a script; card UI does not republish Google stars", () => {
  const hostileGym = { ...gym, name: '</script><script>alert("x")</script> & \u2028', tags: ["beginner_friendly" as const] };
  const html = renderToStaticMarkup(<CityPage place={place} gyms={[hostileGym]} />);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.equal((html.match(/<script/g) ?? []).length, 3, "ItemList + BreadcrumbList + FAQPage");
  assert.equal(blocks[0].itemListElement[0].name, hostileGym.name);
  assert.equal(blocks[1]["@type"], "BreadcrumbList");
  assert.equal(blocks[2]["@type"], "FAQPage");
  assert.ok(blocks[2].mainEntity.some((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text.includes(hostileGym.name)));
  assert.ok(blocks.every((block: { aggregateRating?: unknown; review?: unknown }) => block.aggregateRating == null && block.review == null));
  assert.deepEqual(blocks[1].itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Gyms", "https://findfightgyms.com/gyms"], ["Arlington, VA", "https://findfightgyms.com/gyms/va/arlington"]]);
  const hub = renderToStaticMarkup(<CityPage place={place} gyms={[hostileGym]} stateHub />);
  const hubCrumbs = [...hub.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))[1];
  assert.deepEqual(hubCrumbs.itemListElement.map((i: { name: string; item: string }) => [i.name, i.item]),
    [["Gyms", "https://findfightgyms.com/gyms"], ["Virginia", "https://findfightgyms.com/gyms/va"], ["Arlington, VA", "https://findfightgyms.com/gyms/va/arlington"]]);
  assert.match(hub, /href="\/gyms\/va"[^>]*>Virginia</);
  const dcPlace = { ...place, slug: "washington-dc", city: "Washington", state: "DC" };
  const dcHtml = renderToStaticMarkup(<CityPage place={dcPlace} gyms={[{ ...hostileGym, city: "Washington", state: "DC", place_slug: "washington-dc" }]} />);
  assert.doesNotMatch(dcHtml, /href="\/gyms\/dc"/);
  const styled = renderToStaticMarkup(<CityPage place={place} gyms={[hostileGym]} cityGyms={[hostileGym, { ...gym, styles: ["kickboxing"] }]} style="muay_thai" stateHub />);
  const crumbs = [...styled.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))[1];
  assert.deepEqual(crumbs.itemListElement.map((i: { name: string; item: string; position: number }) => [i.position, i.name, i.item]),
    [[1, "Gyms", "https://findfightgyms.com/gyms"], [2, "Virginia", "https://findfightgyms.com/gyms/va"], [3, "Arlington, VA", "https://findfightgyms.com/gyms/va/arlington"], [4, "Muay Thai", "https://findfightgyms.com/gyms/va/arlington/muay-thai"]]);
  assert.doesNotMatch(html, /free or cheap first class|dedicated beginner|Ranked by|typical drop-in/);
  assert.doesNotMatch(renderToStaticMarkup(<GymCard gym={gym} />), /★|reviews/);
  assert.match(html, /href="\/gym\/test-gym"/);
  assert.doesNotMatch(html, /href="\/gyms\/va\/arlington\/(muay-thai|kickboxing)"/, "a chip must not link a discipline page identical to this one");
  assert.match(html, /href="\/guides\/kickboxing-gyms"[^>]*>Kickboxing gyms</);
  assert.match(html, /href="\/guides\/mma-gyms"[^>]*>MMA gyms</);
  assert.match(html, /href="\/guides\/muay-thai-cost"[^>]*>Muay Thai &amp; kickboxing cost guide</);
  assert.match(html, /href="\/guides\/free-trial-gyms"[^>]*>Free &amp; intro trial gyms</);
  assert.match(html, /href="\/guides\/beginner-muay-thai-gyms"[^>]*>Beginner-friendly gyms</);
  assert.match(html, /href="\/guides\/womens-muay-thai-gyms"[^>]*>Women(?:'|&#x27;)s classes</);
});

test("state hubs show listed facts, matching faqs, and editorial guide links", () => {
  const alexandria = { ...place, id: "alex", slug: "alexandria-va", city: "Alexandria" };
  const priced = { ...gym, monthly_cents: 15000, drop_in_cents: 2500, trial_cents: 0, tags: ["beginner_friendly" as const] };
  const alexGym = { ...gym, id: "alex-gym", slug: "alex-gym", name: "Alex Gym", place_slug: "alexandria-va", city: "Alexandria", monthly_cents: 12000, drop_in_cents: null, trial_cents: null, tags: ["fighter_gym" as const] };
  const html = renderToStaticMarkup(<StatePage state="VA" places={[place, alexandria]} gyms={[priced, alexGym]} />);
  const blocks = [...html.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(blocks.map((b: { "@type": string }) => b["@type"]), ["CollectionPage", "BreadcrumbList", "FAQPage"]);
  assert.equal(blocks[2].mainEntity.length, 5);
  assert.match(html, /Monthly/);
  assert.match(html, /\$120–\$150 · 2 listed/);
  assert.match(html, /Drop-in/);
  assert.match(html, /Free trial/);
  assert.match(html, /Beginner friendly/);
  assert.match(html, /Fight team/);
  assert.match(html, /Questions about gyms in Virginia/);
  assert.match(html, /2 Muay Thai and kickboxing gyms are listed across 2 cities in Virginia/);
  assert.match(html, /href="\/guides\/kickboxing-gyms"/);
  assert.match(html, /href="\/guides\/mma-gyms"/);
  assert.match(html, /href="\/guides\/muay-thai-cost"/);
  assert.match(html, /href="\/guides\/free-trial-gyms"/);
  assert.match(html, /href="\/guides\/beginner-muay-thai-gyms"/);
  assert.match(html, /href="\/guides\/womens-muay-thai-gyms"/);
  assert.doesNotMatch(html, /href="\/guides\/delaware-county-pa-gyms"/);
  assert.match(html, /href="\/guides"/);
  const springfield = { ...place, id: "springfield-pa", slug: "springfield-pa", city: "Springfield", state: "PA" };
  const philly = { ...place, id: "philadelphia-pa", slug: "philadelphia-pa", city: "Philadelphia", state: "PA" };
  const paHtml = renderToStaticMarkup(<StatePage state="PA" places={[springfield, philly]} gyms={[
    { ...priced, city: "Springfield", state: "PA", place_slug: springfield.slug },
    { ...alexGym, city: "Philadelphia", state: "PA", place_slug: philly.slug },
  ]} />);
  assert.match(paHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  const phillyHtml = renderToStaticMarkup(<CityPage place={philly} gyms={[{ ...alexGym, city: "Philadelphia", state: "PA", place_slug: philly.slug }]} />);
  assert.match(phillyHtml, /Nearby Delaware County/);
  assert.match(phillyHtml, /href="\/guides\/delaware-county-pa-gyms"/);
  const bare = { ...gym, trial_cents: null, drop_in_cents: null, monthly_cents: null, tags: [] as typeof gym.tags };
  const thin = renderToStaticMarkup(<StatePage state="VA" places={[place, alexandria]} gyms={[bare, { ...bare, id: "a2", slug: "a2", place_slug: "alexandria-va" }]} />);
  const thinBlocks = [...thin.matchAll(/type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(thinBlocks.map((b: { "@type": string }) => b["@type"]), ["CollectionPage", "BreadcrumbList", "FAQPage"]);
  assert.equal(thinBlocks[2].mainEntity.length, 1);
  assert.doesNotMatch(thin, /Monthly|Drop-in|Free trial|Beginner friendly|Fight team|What prices|free trial|beginner-friendly|fight team/);
});

test("route failures have an explicit retry state without exposing backend errors", async () => {
  assert.ok(existsSync("src/app/error.tsx"), "missing route error boundary");
  const ErrorPage = (await import("../src/app/error")).default;
  const error = Object.assign(new Error("PostgrestError: relation gym_cards does not exist"), { digest: "3971446215" });
  const html = renderToStaticMarkup(<ErrorPage error={error} retry={() => {}} />);
  assert.match(html, /Directory temporarily unavailable/);
  assert.match(html, /Try again/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.match(html, /Reference 3971446215/, "digest lets a user report be matched to the server log line");
  assert.doesNotMatch(html, /Postgrest|gym_cards/);
  assert.doesNotMatch(renderToStaticMarkup(<ErrorPage error={new Error("x")} retry={() => {}} />), /Reference/);
});

test("prices preserve cents instead of rounding the published amount", () => {
  assert.equal(money(2599), "$25.99");
  assert.equal(money(2500), "$25");
  assert.equal(money(0), "$0");
  assert.equal(money(null), "—");
});

test("cards lead with the first listed price and never render empty price boxes", () => {
  const priced = { ...gym, trial_cents: 2000, drop_in_cents: 2500, monthly_cents: 15000, class_count: 2 };
  let html = renderToStaticMarkup(<GymCard gym={priced} />);
  assert.match(html, /Trial \$20/);
  assert.doesNotMatch(html, /Drop-in|Monthly|—/);
  assert.match(html, /Schedule listed/);
  html = renderToStaticMarkup(<GymCard gym={{ ...priced, trial_cents: null }} />);
  assert.match(html, /Drop-in \$25/);
  html = renderToStaticMarkup(<GymCard gym={{ ...priced, trial_cents: null, drop_in_cents: null }} />);
  assert.match(html, /Monthly \$150\/mo/);
  const bare = { ...gym, trial_cents: null, drop_in_cents: null, monthly_cents: null, class_count: 0 };
  html = renderToStaticMarkup(<GymCard gym={bare} />);
  assert.match(html, /Prices not listed/);
  assert.doesNotMatch(html, /Schedule listed|—/);
  const legacy = { ...bare } as Record<string, unknown>;
  delete legacy.trial_cents; delete legacy.class_count; // rows served before migration 0003
  assert.match(renderToStaticMarkup(<GymCard gym={legacy as typeof bare} />), /Prices not listed/);
});

test("cards show a distance chip only when given one and put beginner friendly first", () => {
  const tagged = { ...gym, tags: ["kids" as const, "beginner_friendly" as const] };
  const html = renderToStaticMarkup(<GymCard gym={tagged} distanceMi={0.84} />);
  assert.match(html, /0\.8 mi/);
  assert.ok(html.indexOf("Beginner friendly") < html.indexOf("Kids classes"));
  assert.doesNotMatch(renderToStaticMarkup(<GymCard gym={tagged} />), / mi</);
});

test("city pages order by completeness, state coverage honestly, and offer nearby cities", () => {
  const bare = { ...gym, trial_cents: null, drop_in_cents: null, monthly_cents: null, class_count: 0, photo_path: null, website: null, tags: [] as typeof gym.tags };
  const rows = [{ ...bare, slug: "zed", name: "Zed", id: "1" }, { ...bare, slug: "able", name: "Able", id: "2", trial_cents: 2000, tags: ["beginner_friendly" as const] }];
  const dc = { ...place, slug: "washington-dc", city: "Washington", state: "DC", lat: 38.9072, lng: -77.0369 };
  const nearby = [{ place: dc, distanceMi: 3.4, count: 16 }];
  const html = renderToStaticMarkup(<CityPage place={place} gyms={rows} nearby={nearby} />);
  assert.match(html, /Gym missing\? <a[^>]*href="\/claim#submit"[^>]*>Submit it\.<\/a>/);
  assert.match(html, /2 gyms · 1 beginner friendly · 1 with a listed price · most complete listings first/);
  assert.ok(html.indexOf('href="/gym/able"') < html.indexOf('href="/gym/zed"'), "server order is the completeness order");
  const json = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
  assert.deepEqual(json.itemListElement.map((e: { name: string }) => e.name), ["Able", "Zed"]);
  assert.match(html, /aria-pressed="true"[^>]*>Most complete/);
  assert.match(html, /Nearest to me/);
  assert.equal((html.match(/Nearby cities/g) ?? []).length, 2, "thin cities show nearby above and below the list");
  assert.match(html, /href="\/gyms\/dc\/washington"[^>]*>Washington, DC/);
  assert.match(html, /3\.4 mi/);
  const many = Array.from({ length: 4 }, (_, i) => ({ ...bare, slug: `g${i}`, id: `g${i}`, name: `Gym ${i}` }));
  assert.equal((renderToStaticMarkup(<CityPage place={place} gyms={many} nearby={nearby} />).match(/Nearby cities/g) ?? []).length, 1);
  assert.doesNotMatch(renderToStaticMarkup(<CityPage place={place} gyms={many} />), /Nearby cities/);
  assert.doesNotMatch(html, /Listed alphabetically/);
  const pinned = { ...bare, slug: "feat", id: "feat", name: "Feat Gym", featured: true, featured_until: "2099-01-01" };
  const featuredHtml = renderToStaticMarkup(<CityPage place={place} gyms={[rows[0], pinned]} />);
  assert.ok(featuredHtml.indexOf('href="/gym/feat"') < featuredHtml.indexOf('href="/gym/zed"'), "an active feature is pinned above a more complete gym");
  assert.match(featuredHtml, /featured listings first, then most complete/);
  assert.match(featuredHtml, />Featured</);
  const expired = { ...pinned, slug: "old", id: "old", name: "Old Gym", featured_until: "2000-01-01" };
  const expiredHtml = renderToStaticMarkup(<CityPage place={place} gyms={[rows[1], expired]} />);
  assert.ok(expiredHtml.indexOf('href="/gym/able"') < expiredHtml.indexOf('href="/gym/old"'), "an expired feature falls back to completeness");
  assert.doesNotMatch(renderToStaticMarkup(<GymCard gym={expired} />), />Featured</);
  assert.match(renderToStaticMarkup(<GymCard gym={pinned} />), />Featured</);
});

test("site search is a plain GET form to /search with no suggestions until focused", () => {
  const html = renderToStaticMarkup(<SiteSearch size="large" initialQuery="arl" />);
  assert.match(html, /<form[^>]*action="\/search"[^>]*method="get"/);
  assert.match(html, /name="q"[^>]*value="arl"/);
  assert.doesNotMatch(html, /role="listbox"|Use my location/);
});

test("suggestion list renders options with ids, hrefs, the active item and the locate button", () => {
  const items = [
    { key: "p-arlington-va", label: "Arlington, VA", detail: "9 gyms", href: "/gyms/va/arlington" },
    { key: "g-alpha-gym", label: "Alpha Gym", detail: "Arlington, VA", href: "/gym/alpha-gym" },
  ];
  const html = renderToStaticMarkup(<SuggestionList listId="s-listbox" items={items} active={1} locate={true} locating={false} onLocate={() => {}} linkRef={() => {}} />);
  assert.match(html, /<ul[^>]*id="s-listbox"[^>]*role="listbox"/);
  assert.match(html, /id="s-listbox-0"[^>]*role="option"[^>]*aria-selected="false"[\s\S]*?Use my location/);
  assert.match(html, /id="s-listbox-1"[^>]*role="option"[^>]*aria-selected="true"[\s\S]*?href="\/gyms\/va\/arlington"/);
  assert.match(html, /id="s-listbox-2"[^>]*aria-selected="false"[\s\S]*?href="\/gym\/alpha-gym"/);
  assert.equal((html.match(/role="option"/g) ?? []).length, 3);
  const noLocate = renderToStaticMarkup(<SuggestionList listId="s-listbox" items={items} active={0} locate={false} locating={false} onLocate={() => {}} linkRef={() => {}} />);
  assert.doesNotMatch(noLocate, /Use my location/);
  assert.match(noLocate, /id="s-listbox-0"[^>]*aria-selected="true"[\s\S]*?href="\/gyms\/va\/arlington"/);
  assert.equal((noLocate.match(/role="option"/g) ?? []).length, 2);
});

test("city pages open with the listing summary and label nearby cities by whether they are within the radius", () => {
  const html = renderToStaticMarkup(<CityPage place={place} gyms={[gym]} nearby={[{ place: { ...place, slug: "fairfax-va", city: "Fairfax" }, distanceMi: 12, count: 3 }]} />);
  assert.match(html, /1 Muay Thai &amp; Kickboxing gym is listed in Arlington, VA\. It lists a price; trial or drop-in classes start at \$30\./);
  assert.match(html, /within about 25 miles of Arlington/);
  const far = renderToStaticMarkup(<CityPage place={place} gyms={[gym]} nearby={[{ place: { ...place, slug: "winchester-va", city: "Winchester" }, distanceMi: 62, count: 1 }]} />);
  assert.match(far, /No other listed cities within 25 miles of Arlington\. Nearest listed cities:/);
  assert.match(far, /href="\/gyms\/va\/winchester"[^>]*>Winchester, VA <span[^>]*>\(1 · 62 mi\)/);
  assert.doesNotMatch(far, /within about 25 miles/);
});

test("site-wide JSON-LD names the publisher and the working search endpoint, escaped, in one script", () => {
  const html = renderToStaticMarkup(<SiteJsonLd />);
  assert.equal((html.match(/<script/g) ?? []).length, 1);
  const graph = JSON.parse(html.match(/type="application\/ld\+json">([\s\S]*?)<\/script>/)![1])["@graph"];
  const website = graph.find((n: { "@type": string }) => n["@type"] === "WebSite");
  const org = graph.find((n: { "@type": string }) => n["@type"] === "Organization");
  assert.equal(website.url, "https://findfightgyms.com");
  assert.equal(website.potentialAction["@type"], "SearchAction");
  assert.equal(website.potentialAction.target, "https://findfightgyms.com/search?q={search_term_string}");
  assert.equal(website.potentialAction["query-input"], "required name=search_term_string");
  assert.equal(org.name, "FightGyms");
  assert.equal(org.url, "https://findfightgyms.com");
  assert.equal(website.publisher["@id"], org["@id"]);
  assert.doesNotMatch(html, /aggregateRating|sameAs/);
});
