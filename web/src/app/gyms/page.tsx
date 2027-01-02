import Link from "next/link";
import { SITE, breadcrumbJsonLd, cityPath, jsonLd as serializeJsonLd, pageMetadata } from "@/lib/site";
import DirectoryState from "@/components/DirectoryState";
import { getAllGyms, getPlaces } from "@/lib/data";
import { guidedPlaces } from "@/lib/city-guides";
import { placeCounts } from "@/lib/geo";
import { stateNav } from "@/lib/states";

export const revalidate = 3600;
export async function generateMetadata() {
  const places = await getPlaces();
  return pageMetadata("/gyms", "Gyms by city", "Browse available Muay Thai and kickboxing gym listings by city and state.", places.length > 0);
}

const EDITORIAL_GUIDES = [
  { href: "/guides/kickboxing-gyms", label: "Kickboxing gyms" },
  { href: "/guides/mma-gyms", label: "MMA gyms" },
  { href: "/guides/muay-thai-cost", label: "Muay Thai & kickboxing cost guide" },
  { href: "/guides/free-trial-gyms", label: "Free & intro trial gyms" },
  { href: "/guides/beginner-muay-thai-gyms", label: "Beginner-friendly gyms" },
  { href: "/guides/womens-muay-thai-gyms", label: "Women's classes" },
  { href: "/guides", label: "All guides" },
] as const;

export default async function GymsIndex() {
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const counts = placeCounts(gyms);
  const guides = guidedPlaces(places, counts);
  const states = stateNav(places, gyms);
  const stateByCode = new Map(states.map((s) => [s.state, s]));
  const byState = new Map<string, typeof places>();
  for (const p of places) {
    if (!counts.get(p.slug)) continue;
    byState.set(p.state, [...(byState.get(p.state) ?? []), p]);
  }
  const trail = [{ name: "Home", path: "/" }, { name: "Gyms by city", path: "/gyms" }];
  const collection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Gyms by city",
    url: `${SITE.url}/gyms`,
    description: "Browse available Muay Thai and kickboxing gym listings by city and state.",
    mainEntity: {
      "@type": "ItemList",
      name: "State hubs",
      numberOfItems: states.length,
      itemListElement: states.map((s, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE.url}${s.href}`,
        name: s.name,
      })),
    },
  };
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collection) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <h1 className="text-3xl font-semibold tracking-tight">Gyms by city</h1>
      <p className="text-muted mt-2">
        {gyms.length} gyms across {places.length} cities.
        {gyms.length > 0 && <>{" "}<Link href="/gyms/all" className="underline hover:text-ink">Browse all gyms →</Link></>}
      </p>
      {states.length > 0 && (
        <section className="mt-8" aria-labelledby="browse-by-state">
          <h2 id="browse-by-state" className="text-xl font-semibold">Browse by State</h2>
          <p className="text-muted mt-1 text-sm">Open a state hub, or the city page when a state has one listed city.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {states.map((s) => (
              <Link key={s.state} href={s.href} className="rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
                {s.name} <span className="text-muted">({s.gyms} gym{s.gyms === 1 ? "" : "s"} · {s.cities} {s.cities === 1 ? "city" : "cities"})</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {guides.length > 0 && (
        <section className="mt-8" aria-labelledby="city-guides">
          <h2 id="city-guides" className="text-xl font-semibold">City Guides</h2>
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
      {!places.length && <DirectoryState />}
      <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {[...byState.entries()].sort().map(([state, ps]) => (
          <div key={state}>
            <h2 className="font-mono text-sm text-muted mb-2">
              {stateByCode.get(state)?.hub
                ? <Link href={stateByCode.get(state)!.href} className="hover:text-ink">{state}</Link>
                : state}
            </h2>
            <ul className="space-y-1">
              {ps.sort((a, b) => a.city.localeCompare(b.city)).map((p) => (
                <li key={p.slug}>
                  <Link href={cityPath(p)} className="hover:text-accent">
                    {p.city} <span className="text-muted text-sm">({counts.get(p.slug)})</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <section className="mt-10 max-w-3xl" aria-labelledby="gyms-editorial-guides">
        <h2 id="gyms-editorial-guides" className="text-xl font-semibold">Guides</h2>
        <p className="mt-1 text-sm text-muted">Kickboxing gyms, MMA gyms, published prices, trial classes, beginner-friendly gyms, and women&apos;s classes from listed gyms.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {EDITORIAL_GUIDES.map((guide) => (
            <Link key={guide.href} href={guide.href} className="rounded-full border border-line px-4 py-2 text-sm hover:border-accent">
              {guide.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
