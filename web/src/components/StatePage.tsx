import Link from "next/link";
import GymCard from "@/components/GymCard";
import { stateName } from "@/lib/format";
import { byListing, featuredToday, placeCounts } from "@/lib/geo";
import { SITE, breadcrumbJsonLd, cityPath, jsonLd as serializeJsonLd, statePath } from "@/lib/site";
import { guidedPlacesInState, stateListingSummary } from "@/lib/states";
import type { GymCard as GymCardT, Place } from "@/lib/types";

export default function StatePage({ state, places, gyms }: { state: string; places: Place[]; gyms: GymCardT[] }) {
  const name = stateName(state);
  const path = statePath(state);
  const counts = placeCounts(gyms);
  const cities = [...places].sort((a, b) => a.city.localeCompare(b.city) || a.slug.localeCompare(b.slug));
  const guides = guidedPlacesInState(cities, gyms, state);
  const today = featuredToday();
  const notable = [...gyms].sort((a, b) => byListing(a, b, today)).slice(0, 6);
  const trail = [{ name: "Home", path: "/" }, { name: "Gyms", path: "/gyms" }, { name, path }];
  const collection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Muay Thai & Kickboxing Gyms in ${name}`,
    url: `${SITE.url}${path}`,
    description: stateListingSummary(state, cities.length, gyms.length),
    mainEntity: {
      "@type": "ItemList",
      name: `Cities with listed gyms in ${name}`,
      numberOfItems: cities.length,
      itemListElement: cities.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE.url}${cityPath(p)}`,
        name: `${p.city}, ${p.state}`,
      })),
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collection) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link> / <Link href="/gyms" className="hover:text-ink">Gyms</Link> / {name}
      </nav>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Muay Thai &amp; kickboxing gyms in {name}</h1>
      <p className="mt-3 max-w-2xl">{stateListingSummary(state, cities.length, gyms.length)}</p>
      <p className="mt-2 text-muted max-w-2xl text-sm">
        {gyms.length} gym{gyms.length === 1 ? "" : "s"} · {cities.length} {cities.length === 1 ? "city" : "cities"}. Check with the gym for current classes, prices and trial availability.
      </p>

      {guides.length > 0 && (
        <section className="mt-8" aria-labelledby="state-guides">
          <h2 id="state-guides" className="text-xl font-semibold">City guides in {name}</h2>
          <p className="text-muted mt-1 text-sm">Neighborhood guides to the gyms in these cities.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {guides.map((p) => (
              <Link key={p.slug} href={cityPath(p)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
                {p.city}, {p.state} <span className="text-muted">({counts.get(p.slug)})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10" aria-labelledby="state-cities">
        <h2 id="state-cities" className="text-xl font-semibold">Cities in {name}</h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map((p) => (
            <li key={p.slug}>
              <Link href={cityPath(p)} className="hover:text-accent">
                {p.city} <span className="text-muted text-sm">({counts.get(p.slug)})</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {notable.length > 0 && (
        <section className="mt-10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-xl font-semibold">Gyms in {name}</h2>
            <span className="text-sm text-muted">featured listings first, then most complete</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {notable.map((g) => (
              <GymCard key={g.id} gym={g} today={today} />
            ))}
          </div>
        </section>
      )}

      <p className="mt-10 text-sm text-muted">
        <Link href="/gyms" className="underline hover:text-ink">All cities</Link>
        {" · "}
        <Link href="/gyms/all" className="underline hover:text-ink">All gyms</Link>
      </p>
    </div>
  );
}
