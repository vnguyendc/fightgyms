/** SportsActivityLocation / LocalBusiness JSON-LD for a gym profile. Existing fields stay intact. */
import { money, photoUrl } from "./format";
import { LIVE_STYLES, STYLE_LABEL, type GymDetail, type Price } from "./types";

export const PRICE_LABEL: Record<Price["kind"], string> = {
  drop_in: "Drop-in class",
  monthly: "Monthly membership",
  fighter: "Fight team rate",
  trial: "Intro / trial",
  private: "Private session",
  class_pack: "Class pack",
};

export type GymJsonLd = {
  "@context": "https://schema.org";
  "@type": ["SportsActivityLocation", "LocalBusiness"];
  name: string;
  image?: string[];
  url: string;
  sameAs?: string[];
  mainEntityOfPage: string;
  telephone?: string;
  address?: {
    "@type": "PostalAddress";
    streetAddress: string;
    addressLocality: string | null;
    addressRegion: string | null;
    addressCountry: "US";
  };
  geo?: { "@type": "GeoCoordinates"; latitude: number; longitude: number };
  priceRange?: string;
  description: string;
  sport?: string[];
  makesOffer?: {
    "@type": "Offer";
    name: string;
    price: string;
    priceCurrency: "USD";
    url: string;
  }[];
};

function liveDisciplines(g: Pick<GymDetail, "styles">): string[] {
  return g.styles.filter((s) => LIVE_STYLES.includes(s)).map((s) => STYLE_LABEL[s]);
}

function series(parts: string[]): string {
  if (parts.length <= 1) return parts[0] ?? "";
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`;
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}

/** Truthful one-line summary from the gym name, city/state, and listed live disciplines. */
export function gymJsonLdDescription(g: Pick<GymDetail, "name" | "city" | "state" | "styles">): string {
  const location = [g.city, g.state].filter(Boolean).join(", ");
  const disciplines = series(liveDisciplines(g));
  const where = location ? ` in ${location}` : "";
  return disciplines ? `${g.name}${where}. Listed disciplines: ${disciplines}.` : `${g.name}${where}.`;
}

function offerPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

function publishedOffers(g: Pick<GymDetail, "prices">, url: string): NonNullable<GymJsonLd["makesOffer"]> {
  return g.prices.flatMap((p) => {
    if (p.amount_cents == null || !Number.isFinite(p.amount_cents) || p.amount_cents < 0) return [];
    return [{
      "@type": "Offer" as const,
      name: PRICE_LABEL[p.kind],
      price: offerPrice(p.amount_cents),
      priceCurrency: "USD" as const,
      url,
    }];
  });
}

export function gymJsonLd(
  g: GymDetail,
  opts: { siteUrl: string; sameAs: string[]; trial: number | null },
): GymJsonLd {
  const url = `${opts.siteUrl}/gym/${g.slug}`;
  const sport = liveDisciplines(g);
  const offers = publishedOffers(g, url);
  return {
    "@context": "https://schema.org",
    "@type": ["SportsActivityLocation", "LocalBusiness"],
    name: g.name,
    image: g.photos.length ? g.photos.map((p) => new URL(photoUrl(p.storage_path), opts.siteUrl).href) : undefined,
    url,
    sameAs: opts.sameAs.length ? opts.sameAs : undefined,
    mainEntityOfPage: url,
    telephone: g.phone ?? undefined,
    address: g.address
      ? { "@type": "PostalAddress", streetAddress: g.address, addressLocality: g.city, addressRegion: g.state, addressCountry: "US" }
      : undefined,
    geo: g.lat != null && g.lng != null ? { "@type": "GeoCoordinates", latitude: g.lat, longitude: g.lng } : undefined,
    priceRange: opts.trial != null ? `${money(opts.trial)} trial` : g.drop_in_cents != null ? `${money(g.drop_in_cents)} drop-in` : undefined,
    description: gymJsonLdDescription(g),
    sport: sport.length ? sport : undefined,
    makesOffer: offers.length ? offers : undefined,
  };
}
