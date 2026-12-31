import Link from "next/link";
import DirectoryState from "@/components/DirectoryState";
import GymCard from "@/components/GymCard";
import SiteSearch from "@/components/SiteSearch";
import { getAllGyms, getPlaces } from "@/lib/data";
import { guidedPlaces } from "@/lib/city-guides";
import { listStates } from "@/lib/format";
import { byCompleteness, placeCounts } from "@/lib/geo";
import { guideCards, homeFaqs } from "@/lib/guides";
import { SITE, cityListingIndexable, cityPath, distinctStyleListing, gymIndexable, jsonLd as serializeJsonLd, pageMetadata } from "@/lib/site";
import { stateNav } from "@/lib/states";
import { LIVE_STYLES, STYLE_LABEL } from "@/lib/types";

export const revalidate = 3600;

export async function generateMetadata() {
  const gyms = await getAllGyms();
  return pageMetadata("/", `${SITE.name} — ${SITE.tagline}`, SITE.description, gyms.length > 0);
}

// Factual about what is listed; nothing here promises data a gym has not published.
const HOW = [
  ["Start as a beginner", "Gyms tagged beginner friendly describe fundamentals or all-levels classes on their own site. Ask about a trial class and what to bring."],
  ["Find a real fight gym", "The fight team tag means the gym describes an active competition team on its site. Fighter records are not listed yet."],
  ["Know the price before you go", "Trial, drop-in and monthly prices appear where a gym publishes them, with the date they were checked. Confirm before you visit."],
] as const;

export default async function Home() {
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const counts = placeCounts(gyms);
  const cities = places.filter((p) => counts.get(p.slug)).sort((a, b) => (counts.get(b.slug) ?? 0) - (counts.get(a.slug) ?? 0));
  const inCity = (slug: string) => gyms.filter((g) => g.place_slug === slug);
  const strong = cities.filter((p) => cityListingIndexable(cityPath(p), inCity(p.slug)));
  const topCities = strong.slice(0, 8);
  const featured = [...gyms].sort(byCompleteness).slice(0, 6);
  const states = listStates(cities.map((p) => p.state));
  // Every indexable city with a hand-written guide gets a homepage link, not just the eight largest.
  const topSlugs = new Set(topCities.map((p) => p.slug));
  const moreGuides = guidedPlaces(cities, counts).filter((p) => !topSlugs.has(p.slug) && cityListingIndexable(cityPath(p), inCity(p.slug)));
  const stateLinks = stateNav(places, gyms);
  const guides = guideCards(gyms, places);
  const faqs = homeFaqs(gyms, places);
  const faqLd = faqs.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  } : null;

  return (
    <div className="mx-auto max-w-6xl px-4">
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />}
      <section className="py-16 md:py-24 max-w-3xl">
        <p className="text-accent font-mono text-sm mb-3">muay thai · kickboxing · more soon</p>
        <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05]">
          Find your Muay Thai or kickboxing gym.
        </h1>
        <p className="mt-5 text-lg text-muted max-w-xl">{SITE.description}</p>
        {gyms.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            {gyms.length} gym{gyms.length === 1 ? "" : "s"} in {cities.length} {cities.length === 1 ? "city" : "cities"} across {states}.
          </p>
        )}
        <div className="mt-8"><SiteSearch size="large" /></div>
        <div className="mt-4 flex flex-wrap gap-2">
          {topCities.map((p) => (
            <Link key={p.slug} href={cityPath(p)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
              {p.city}, {p.state} <span className="text-muted">({counts.get(p.slug)})</span>
            </Link>
          ))}
          {moreGuides.map((p) => (
            <Link key={p.slug} href={cityPath(p)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
              {p.city}, {p.state} <span className="text-muted">({counts.get(p.slug)})</span>
            </Link>
          ))}
          <Link href="/gyms" className="rounded-full px-4 py-2 text-sm text-muted hover:text-ink">
            all cities →
          </Link>
        </div>
        {stateLinks.length > 0 && (
          <p className="mt-4 text-sm text-muted">
            Browse by state:{" "}
            {stateLinks.map((s, i) => (
              <span key={s.state}>
                {i > 0 && " · "}
                <Link href={s.href} className="hover:text-ink underline">{s.name}</Link>
              </span>
            ))}
          </p>
        )}
      </section>

      <section className="py-8" aria-labelledby="home-guides">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 id="home-guides" className="text-xl font-semibold">Guides</h2>
          <Link href="/guides" className="text-sm text-muted hover:text-ink">all guides →</Link>
        </div>
        <p className="text-sm text-muted max-w-3xl">
          Short, factual pages built from the gyms listed on {SITE.name}. Prices, trials, and tags come from what gyms publish or how a listing is tagged; confirm current details with the gym.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {guides.map((guide) => (
            <div key={guide.href} className="rounded-xl border border-line p-5">
              <h3 className="font-semibold">
                <Link href={guide.href} className="hover:text-accent">{guide.title}</Link>
              </h3>
              <p className="mt-2 text-sm text-muted">{guide.blurb}</p>
              {guide.countLabel && <p className="mt-2 text-sm">{guide.countLabel}</p>}
            </div>
          ))}
        </div>
      </section>

      {topCities.length > 0 && (
        <section className="py-8">
          <h2 className="text-xl font-semibold">Cities</h2>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {topCities.map((p) => {
              const local = inCity(p.slug);
              const priced = local.filter(gymIndexable).sort(byCompleteness);
              const picks = (priced.length ? priced : [...local].sort(byCompleteness)).slice(0, 4);
              return (
                <div key={p.slug}>
                  <h3 className="font-medium">
                    <Link href={cityPath(p)} className="hover:text-accent">{p.city}, {p.state}</Link>
                    <span className="text-sm text-muted"> ({counts.get(p.slug)})</span>
                  </h3>
                  <ul className="mt-2 space-y-1 text-sm">
                    {picks.map((g) => (
                      <li key={g.slug}><Link href={`/gym/${g.slug}`} className="text-muted hover:text-ink">{g.name}</Link></li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="py-8">
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="text-xl font-semibold">Most complete listings</h2>
          <span className="text-sm text-muted">prices, schedule, photos and website where listed</span>
        </div>
        {!gyms.length && <DirectoryState />}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((g) => (
            <GymCard key={g.id} gym={g} />
          ))}
        </div>
        {gyms.length > 0 && (
          <p className="mt-4 text-sm"><Link href="/gyms/all" className="text-muted hover:text-ink">all {gyms.length} gyms →</Link></p>
        )}
      </section>

      <section className="py-8 grid gap-6 md:grid-cols-3">
        {HOW.map(([h, p]) => (
          <div key={h} className="rounded-xl border border-line p-5">
            <h3 className="font-semibold">{h}</h3>
            <p className="mt-2 text-sm text-muted">{p}</p>
          </div>
        ))}
      </section>

      {gyms.length > 0 && (
        <section className="py-4">
          <p className="text-sm text-muted">
            Published monthly, drop-in, and trial prices, summarized from listed gyms.{" "}
            <Link href="/guides/muay-thai-cost" className="text-ink underline hover:text-accent">Muay Thai &amp; kickboxing pricing guide →</Link>
          </p>
        </section>
      )}

      <section className="py-8">
        <h2 className="text-xl font-semibold mb-3">Browse by discipline</h2>
        <div className="flex flex-wrap gap-2">
          {LIVE_STYLES.map((s) =>
            cities.filter((p) => {
              const local = inCity(p.slug);
              return distinctStyleListing(local, s) && cityListingIndexable(cityPath(p, s), local.filter((g) => g.styles.includes(s)));
            }).slice(0, 4).map((p) => (
              <Link key={s + p.slug} href={cityPath(p, s)} className="text-sm text-muted hover:text-ink underline">
                {STYLE_LABEL[s]} in {p.city}
              </Link>
            )),
          )}
        </div>
      </section>

      {faqs.length > 0 && (
        <section className="py-8 max-w-3xl" aria-labelledby="home-faq">
          <h2 id="home-faq" className="text-xl font-semibold">Questions about the directory</h2>
          <dl className="mt-4 space-y-4">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="font-medium">{faq.question}</dt>
                <dd className="mt-1 text-sm text-muted">{faq.answer}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-sm text-muted">
            <Link href="/claim" className="text-ink underline hover:text-accent">Claim or submit a gym</Link>
            {" · "}
            <Link href="/for-gyms" className="text-ink underline hover:text-accent">For gym owners</Link>
            {" · "}
            <Link href="/about" className="text-ink underline hover:text-accent">How listings are verified</Link>
          </p>
        </section>
      )}
    </div>
  );
}
