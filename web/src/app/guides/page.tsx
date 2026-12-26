import Link from "next/link";
import { getAllGyms } from "@/lib/data";
import { SITE, breadcrumbJsonLd, jsonLd as serializeJsonLd, pageMetadata } from "@/lib/site";

export const revalidate = 3600;

export async function generateMetadata() {
  const gyms = await getAllGyms();
  return pageMetadata(
    "/guides",
    "Guides",
    `Practical guides to Muay Thai and kickboxing gyms listed on ${SITE.name}, including published class and membership prices, free or paid intro trials, beginner-friendly gyms, and women's classes.`,
    gyms.length > 0,
  );
}

const GUIDES = [
  {
    href: "/guides/muay-thai-cost",
    title: "Muay Thai & kickboxing pricing",
    blurb: "Median monthly membership, drop-in, and trial prices from gyms that publish them, by state and city.",
  },
  {
    href: "/guides/free-trial-gyms",
    title: "Free trial classes",
    blurb: "Listed gyms that publish a free trial or a paid intro, grouped by state, with links to each gym and city page.",
  },
  {
    href: "/guides/beginner-muay-thai-gyms",
    title: "Beginner-friendly gyms",
    blurb: "Listed gyms tagged beginner-friendly, grouped by state, with trial offers, prices, and links to each gym and city page.",
  },
  {
    href: "/guides/womens-muay-thai-gyms",
    title: "Women's classes",
    blurb: "Listed gyms tagged for women's classes, grouped by state, with trial offers, prices, and links to each gym and city page.",
  },
] as const;

export default async function GuidesIndex() {
  const gyms = await getAllGyms();
  const trail = [{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }];
  const collection = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${SITE.name} guides`,
    url: `${SITE.url}/guides`,
    description: `Practical guides to Muay Thai and kickboxing gyms listed on ${SITE.name}, including published prices, trial classes, beginner-friendly gyms, and women's classes.`,
    mainEntity: {
      "@type": "ItemList",
      name: "Guides",
      numberOfItems: GUIDES.length,
      itemListElement: GUIDES.map((guide, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${SITE.url}${guide.href}`,
        name: guide.title,
      })),
    },
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(collection) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link> / Guides
      </nav>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Guides</h1>
      <p className="mt-4 text-muted">
        Short, factual pages built from the gyms listed on {SITE.name}. Prices come from what gyms publish; confirm current amounts before you visit.
      </p>
      {gyms.length > 0 && (
        <p className="mt-2 text-sm text-muted">{gyms.length} gym{gyms.length === 1 ? "" : "s"} listed.</p>
      )}
      <ul className="mt-8 space-y-4">
        {GUIDES.map((guide) => (
          <li key={guide.href} className="rounded-xl border border-line p-5">
            <h2 className="font-semibold">
              <Link href={guide.href} className="hover:text-accent">{guide.title}</Link>
            </h2>
            <p className="mt-2 text-sm text-muted">{guide.blurb}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
