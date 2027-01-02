import Link from "next/link";
import FactsGrid from "@/components/FactsGrid";
import GymList from "@/components/GymList";
import { miles } from "@/lib/format";
import { NEARBY_RADIUS_MI, byListing, cityComparison, cityFacts, cityFaqs, coverage, coverageLine, featuredToday, isFeatured, listingSummary, type NearbyPlace } from "@/lib/geo";
import { SITE, breadcrumbJsonLd, cityPath, distinctStyles, jsonLd as serializeJsonLd, statePath } from "@/lib/site";
import { CITY_GUIDES, type CityGuide } from "@/lib/city-guides";
import { stateName } from "@/lib/format";
import { STYLE_LABEL, type GymCard as GymCardT, type Place, type Style } from "@/lib/types";

function NearbyCities({ city, nearby }: { city: string; nearby: NearbyPlace[] }) {
  const isolated = nearby.some((n) => n.distanceMi > NEARBY_RADIUS_MI);
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">Nearby cities</h2>
      <p className="mt-1 text-sm text-muted">
        {isolated ? `No other listed cities within ${NEARBY_RADIUS_MI} miles of ${city}. Nearest listed cities:` : `Listed gyms within about ${NEARBY_RADIUS_MI} miles of ${city}.`}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {nearby.map(({ place, distanceMi, count }) => (
          <Link key={place.slug} href={cityPath(place)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
            {place.city}, {place.state} <span className="text-muted">({count} · {miles(distanceMi)})</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function CityGuideSection({ city, guide, gyms }: { city: string; guide: CityGuide; gyms: GymCardT[] }) {
  const bySlug = new Map(gyms.map((g) => [g.slug, g]));
  const placed = new Set<string>();
  const areas = guide.areas
    .map((a) => ({ name: a.name, blurb: a.blurb, list: a.gyms.flatMap((s) => { const g = bySlug.get(s); if (g) placed.add(s); return g ? [g] : []; }) }))
    .filter((a) => a.list.length > 0);
  if (!areas.length) return null;
  const rest = gyms.filter((g) => !placed.has(g.slug));
  if (rest.length) areas.push({ name: "Elsewhere in " + city, blurb: "", list: rest });
  return (
    <section className="mt-14 max-w-3xl">
      <h2 className="text-xl font-semibold">Where to train in {city}, by neighborhood</h2>
      {guide.intro.map((p, i) => <p key={i} className="mt-3 text-sm">{p}</p>)}
      <div className="mt-6 space-y-5">
        {areas.map((a) => (
          <div key={a.name}>
            <h3 className="font-medium">{a.name}</h3>
            {a.blurb && <p className="mt-1 text-sm text-muted">{a.blurb}</p>}
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {a.list.map((g) => <li key={g.id}><Link href={"/gym/" + g.slug} className="underline">{g.name}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** `cityGyms` is the unfiltered city listing; a discipline page passes it so chips are judged against the whole city. */
export default function CityPage({ place, gyms, style, nearby = [], cityGyms = gyms, stateHub = false }: { place: Place; gyms: GymCardT[]; style?: Style; nearby?: NearbyPlace[]; cityGyms?: GymCardT[]; stateHub?: boolean }) {
  const base = cityPath(place);
  const label = style ? STYLE_LABEL[style] : "Muay Thai & Kickboxing";
  const today = featuredToday();
  const ordered = [...gyms].sort((a, b) => byListing(a, b, today));
  const featuredCount = ordered.filter((g) => isFeatured(g, today)).length;
  const beginner = ordered.filter((g) => g.tags.includes("beginner_friendly"));
  const thin = gyms.length < 4 && nearby.length > 0;

  const facts = cityFacts(gyms);
  const comparison = cityComparison(label, place, gyms);
  const faqs = cityFaqs(label, place, gyms);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${label} gyms in ${place.city}, ${place.state}`,
    numberOfItems: ordered.length,
    itemListElement: ordered.map((g, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE.url}/gym/${g.slug}`,
      name: g.name,
    })),
  };
  const faqLd = faqs.length ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  } : null;

  const trail = [
    { name: "Gyms", path: "/gyms" },
    ...(stateHub ? [{ name: stateName(place.state), path: statePath(place.state) }] : []),
    { name: `${place.city}, ${place.state}`, path: base },
  ];
  if (style) trail.push({ name: STYLE_LABEL[style], path: cityPath(place, style) });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />}
      <nav className="text-sm text-muted mb-4">
        <Link href="/gyms" className="hover:text-ink">Gyms</Link>
        {" / "}
        {stateHub ? <Link href={statePath(place.state)} className="hover:text-ink">{stateName(place.state)}</Link> : place.state}
        {" / "}
        {style ? <Link href={base} className="hover:text-ink">{place.city}</Link> : place.city}
        {style && ` / ${STYLE_LABEL[style]}`}
      </nav>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
        {label} gyms in {place.city}, {place.state}
      </h1>
      {gyms.length > 0 && <p className="mt-3 max-w-2xl">{listingSummary(label, place, gyms)}</p>}
      {comparison && <p className="mt-2 max-w-2xl text-sm">{comparison}</p>}
      <FactsGrid facts={facts} />
      <p className="mt-2 text-muted max-w-2xl text-sm">
        {coverageLine(coverage(gyms))} · {featuredCount ? "featured listings first, then most complete" : "most complete listings first"}. Check with the gym for current classes, prices and trial availability.
      </p>

      <div className="mt-6 flex flex-wrap gap-2 text-sm">
        <Link href={base} className={`rounded-full border px-3 py-1 ${!style ? "border-accent text-accent" : "border-line text-muted hover:text-ink"}`}>All</Link>
        {distinctStyles(cityGyms).map((s) => (
          <Link
            key={s}
            href={cityPath(place, s)}
            className={`rounded-full border px-3 py-1 ${style === s ? "border-accent text-accent" : "border-line text-muted hover:text-ink"}`}
          >
            {STYLE_LABEL[s]}
          </Link>
        ))}
      </div>

      {thin && <NearbyCities city={place.city} nearby={nearby} />}

      {gyms.length === 0 ? (
        <p className="mt-10 text-muted">No gyms listed yet. <Link href="/gyms" className="underline">Browse other cities.</Link></p>
      ) : (
        <GymList gyms={ordered} today={today} />
      )}

      {!style && CITY_GUIDES[place.slug] && <CityGuideSection city={place.city} guide={CITY_GUIDES[place.slug]} gyms={ordered} />}

      {beginner.length > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Starting {label.toLowerCase()} in {place.city} as a beginner</h2>
          <p className="mt-2 text-muted text-sm">
            {beginner.length} of the {gyms.length} listings here {beginner.length === 1 ? "is" : "are"} tagged beginner friendly:{" "}
            {beginner.map((g, i) => (
              <span key={g.id}>
                <Link href={`/gym/${g.slug}`} className="text-ink underline">{g.name}</Link>
                {i < beginner.length - 1 ? ", " : "."}
              </span>
            ))}{" "}
            Ask the gym which classes welcome new students and whether equipment or a trial fee is required.
          </p>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Questions about {label.toLowerCase()} in {place.city}</h2>
          <dl className="mt-4 space-y-4">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <dt className="font-medium">{faq.question}</dt>
                <dd className="mt-1 text-sm text-muted">{faq.answer}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {nearby.length > 0 && <NearbyCities city={place.city} nearby={nearby} />}
      {place.slug === "philadelphia-pa" && !style && (
        <section className="mt-10 max-w-3xl">
          <h2 className="text-xl font-semibold">Nearby Delaware County</h2>
          <p className="mt-2 text-sm text-muted">
            Delaware County sits southwest of Philadelphia. Compare listed Delco gyms, including towns whose one-gym pages are not indexable, on{" "}
            <Link href="/guides/delaware-county-pa-gyms" className="text-ink underline hover:text-accent">the Delaware County gym guide</Link>.
          </p>
        </section>
      )}
      <nav className="mt-10 flex flex-wrap gap-2 text-sm text-muted" aria-label="Guides">
        <Link href="/guides/kickboxing-gyms" className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-ink">Kickboxing gyms</Link>
        <Link href="/guides/mma-gyms" className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-ink">MMA gyms</Link>
        <Link href="/guides/muay-thai-cost" className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-ink">Muay Thai &amp; kickboxing cost guide</Link>
        <Link href="/guides/free-trial-gyms" className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-ink">Free &amp; intro trial gyms</Link>
        <Link href="/guides/beginner-muay-thai-gyms" className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-ink">Beginner-friendly gyms</Link>
        <Link href="/guides/womens-muay-thai-gyms" className="rounded-full border border-line px-3 py-1 hover:border-accent hover:text-ink">Women&apos;s classes</Link>
      </nav>
      <p className="mt-10 text-sm text-muted">Gym missing? <Link href="/claim#submit" className="underline">Submit it.</Link></p>
    </div>
  );
}
