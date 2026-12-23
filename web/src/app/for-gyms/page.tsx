import Link from "next/link";
import GymCard from "@/components/GymCard";
import { getAllGyms } from "@/lib/data";
import { directoryCoverage, type DirectoryCoverage } from "@/lib/directory-coverage";
import { checkoutConfig } from "@/lib/featured";
import { money } from "@/lib/format";
import { featuredToday } from "@/lib/geo";
import { FOUNDING_PRICE_CENTS, foundingMailto, salesEmail, salesPaymentLink } from "@/lib/sales";
import { SITE, breadcrumbJsonLd, jsonLd as serializeJsonLd, pageMetadata, runtimePolicy } from "@/lib/site";
import { featuredPriceLabel } from "@/lib/stripe";
import type { GymCard as GymCardT } from "@/lib/types";

export const revalidate = 3600;

const PRICE = money(FOUNDING_PRICE_CENTS);
const MONTHLY = money(Math.round(FOUNDING_PRICE_CENTS / 12));
const TRAIL = [{ name: "Home", path: "/" }, { name: "For gym owners", path: "/for-gyms" }];

type CoverageView = { mode: "live" | "demo" | "unavailable"; stats: DirectoryCoverage | null };
type Faq = { question: string; answer: string };

export async function generateMetadata() {
  return pageMetadata("/for-gyms", "For gym owners",
    `A founding featured listing on ${SITE.name} is ${PRICE} for one year: top placement on your city pages, a Featured badge, and a monthly count of clicks to your site, phone and social links.`);
}

async function loadCoverage(): Promise<CoverageView> {
  const mode = runtimePolicy().mode;
  if (mode === "unavailable") return { mode, stats: null };
  return { mode, stats: directoryCoverage(await getAllGyms()) };
}

function ownerFaqs(selfServe: boolean): Faq[] {
  return [
    {
      question: "Is claiming the same as a featured listing?",
      answer: "No. Claiming a gym is free. After we verify that you represent the gym, you can update listing details and publish trial, drop-in and monthly prices. Those prices are labeled owner-supplied and are not independently checked. A featured listing is a separate paid placement. Paying does not verify ownership.",
    },
    {
      question: "How does activation work?",
      answer: selfServe
        ? "Find your gym, open its page and press Get featured. Checkout is handled by Stripe. The Featured badge and the pin turn on as soon as the payment goes through."
        : "The badge does not turn on by itself. After payment we mark the gym featured by hand and set the last day of the year.",
    },
    {
      question: selfServe ? "What happens if I cancel?" : "What happens after 1 year?",
      answer: selfServe
        ? "If you cancel, the placement runs to the end of the period you paid for and then stops on its own. The free listing stays."
        : "When the end date passes, the Featured badge and the pin stop on their own. The free listing stays on the directory.",
    },
    {
      question: "How do monthly click counts work?",
      answer: selfServe
        ? "We count clicks on the gym’s website, phone and social links. The count is how many clicks, not who clicked."
        : "We count clicks on the gym’s website, phone and social links. The count is how many clicks, not who clicked. We can send that total to you; the site does not email it by itself.",
    },
    {
      question: "How does the free website badge work?",
      answer: `Any gym listed on ${SITE.name} can add a free “Listed on FindFightGyms” badge to its own website. It links to the gym’s page. It does not change listing position, and it is not a Featured listing. You do not need to claim the gym first.`,
    },
  ];
}

function CoverageStrip({ coverage }: { coverage: CoverageView }) {
  if (coverage.mode === "unavailable" || !coverage.stats) {
    return (
      <section className="mt-8 rounded-xl border border-line bg-panel p-5" aria-label="Directory coverage">
        <p className="text-sm text-muted">Live directory counts appear here when listings are connected. No sample numbers are shown.</p>
      </section>
    );
  }
  if (!coverage.stats.gyms) {
    return (
      <section className="mt-8 rounded-xl border border-line bg-panel p-5" aria-label="Directory coverage">
        <p className="text-sm text-muted">No gyms are listed yet. Coverage counts will show here as the directory grows.</p>
      </section>
    );
  }
  const { gyms, cities, states, trials } = coverage.stats;
  const cards = [
    { label: "Gyms listed", value: String(gyms) },
    { label: "Cities covered", value: String(cities) },
    { label: "States / DC covered", value: String(states) },
    { label: "Gyms with a free or intro trial", value: String(trials) },
  ];
  return (
    <section className="mt-8" aria-label="Directory coverage">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl border border-line p-4">
            <p className="text-sm text-muted">{card.label}</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight">{card.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">
        {coverage.mode === "demo"
          ? "These counts are from the fictional demo listings on this site, not real gyms."
          : "Counts come from the gyms currently listed. Trial counts include a published free trial or a paid intro."}
      </p>
    </section>
  );
}

const COMPARE_ROWS = [
  ["Listed on city and style pages", "Yes", "Yes, pinned at the top"],
  ["Claim the listing", "Free", "Free; featuring is separate"],
  ["Update details and prices", "Free after verification; prices labeled owner-supplied", "Same as a free listing"],
  ["Website badge", "Free", "Free"],
  ["Featured badge on cards and the gym page", "No", "Yes, while the placement is active"],
  ["Monthly click counts for website, phone and social links", "No", "Yes"],
] as const;

function Comparison({ featuredLabel, featuredPrice }: { featuredLabel: string; featuredPrice: string }) {
  const rows = [...COMPARE_ROWS, ["Price", "Free", featuredPrice] as const];
  return (
    <section className="mt-12" aria-labelledby="compare-listings">
      <h2 id="compare-listings" className="text-xl font-semibold">Free listing vs. {featuredLabel}</h2>
      <p className="mt-2 text-sm text-muted">Claiming stays free. A featured listing only adds placement, the badge, and the click count.</p>
      <div className="mt-4 grid gap-4 md:hidden">
        <div className="rounded-xl border border-line p-4">
          <h3 className="font-semibold">Free listing</h3>
          <dl className="mt-3 space-y-2 text-sm">
            {rows.map(([feature, free]) => (
              <div key={feature}>
                <dt className="text-muted">{feature}</dt>
                <dd>{free}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-xl border border-gold/50 p-4">
          <h3 className="font-semibold text-gold">{featuredLabel}</h3>
          <dl className="mt-3 space-y-2 text-sm">
            {rows.map(([feature, , featured]) => (
              <div key={feature}>
                <dt className="text-muted">{feature}</dt>
                <dd>{featured}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="mt-4 hidden overflow-x-auto rounded-xl border border-line md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-panel text-muted">
            <tr>
              <th className="px-4 py-3 font-medium"><span className="sr-only">Feature</span></th>
              <th className="px-4 py-3 font-medium">Free listing</th>
              <th className="px-4 py-3 font-medium text-gold">{featuredLabel}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([feature, free, featured]) => (
              <tr key={feature} className="border-t border-line">
                <th className="px-4 py-3 font-medium text-ink">{feature}</th>
                <td className="px-4 py-3 text-muted">{free}</td>
                <td className="px-4 py-3">{featured}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">
        The free website badge is at <Link href="/for-gyms/badge" className="underline">/for-gyms/badge</Link>.
      </p>
    </section>
  );
}

function exampleGym(partial: Partial<GymCardT> & Pick<GymCardT, "id" | "slug" | "name" | "styles">): GymCardT {
  return {
    tags: [],
    address: "100 Example St, Example City, VA 22000",
    lat: null,
    lng: null,
    website: "https://example.com",
    instagram: null,
    google_rating: null,
    google_reviews: null,
    claimed: false,
    is_sample: true,
    place_slug: "example-city-va",
    city: "Example City",
    state: "VA",
    drop_in_cents: 2500,
    monthly_cents: 15000,
    trial_cents: 0,
    class_count: 4,
    active_fighters: 0,
    pro_fighters: 0,
    photo_path: null,
    ...partial,
  };
}

function FeaturedPreview() {
  const today = featuredToday();
  const featured = exampleGym({
    id: "example-featured",
    slug: "example-featured-listing",
    name: "Example Muay Thai",
    styles: ["muay_thai", "kickboxing"],
    tags: ["beginner_friendly"],
    featured: true,
    featured_until: "2099-12-31",
    claimed: true,
  });
  const other = exampleGym({
    id: "example-other",
    slug: "example-other-listing",
    name: "Example Kickboxing",
    styles: ["kickboxing"],
    trial_cents: null,
    monthly_cents: null,
    drop_in_cents: null,
    class_count: 0,
    website: null,
  });
  return (
    <section className="mt-12" aria-labelledby="example-featured">
      <h2 id="example-featured" className="text-xl font-semibold">Example featured listing</h2>
      <p className="mt-2 text-sm text-muted">
        This is a labeled example, not a real gym. On a city page the featured gym is pinned first and shows the same Featured badge used on listing cards.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gold">Pinned first</p>
          <GymCard gym={featured} rank={1} today={today} preview />
        </div>
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Other gyms keep their order</p>
          <GymCard gym={other} rank={2} today={today} preview />
        </div>
      </div>
    </section>
  );
}

function FaqSection({ faqs }: { faqs: Faq[] }) {
  return (
    <section className="mt-12" aria-labelledby="owner-faq">
      <h2 id="owner-faq" className="text-xl font-semibold">Questions from gym owners</h2>
      <dl className="mt-4 space-y-4">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <dt className="font-medium">{faq.question}</dt>
            <dd className="mt-1 text-sm text-muted">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PageJsonLd({ description, faqs }: { description: string; faqs: Faq[] }) {
  const page = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "For gym owners",
    description,
    url: `${SITE.url}/for-gyms`,
  };
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(page) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(TRAIL)) }} />
    </>
  );
}

function OwnerLinks() {
  return (
    <>
      <p className="mt-6 text-sm text-muted">
        Already listed? <Link href="/claim" className="underline">Sign in to claim the gym</Link> or open your gym’s page and follow the owner link.
      </p>
      <p className="mt-3 text-sm text-muted">
        Free for any listed gym: <Link href="/for-gyms/badge" className="underline">a badge for your website</Link> that links to your gym’s page.
      </p>
    </>
  );
}

function FoundingCta({ mailto, paymentLink }: { mailto: string | null; paymentLink: string | null }) {
  return (
    <>
      {mailto || paymentLink ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {mailto && <a href={mailto} className="rounded-md bg-accent px-4 py-2 font-medium text-white">Email us about a founding listing</a>}
          {paymentLink && <a href={paymentLink} className="rounded-md border border-line px-4 py-2 hover:border-accent" rel="noopener noreferrer">Pay {PRICE}</a>}
        </div>
      ) : (
        <p className="mt-3 text-muted">The contact address for founding listings is not set in this environment.</p>
      )}
      {paymentLink && <p className="mt-3 text-sm text-muted">The payment button opens Stripe. We confirm the payment before the listing is marked featured.</p>}
      {mailto && <p className="mt-3 text-sm text-muted">The email opens with a short template: gym name, city and state, and the listing URL if you know it.</p>}
    </>
  );
}

export default async function ForGyms() {
  const email = salesEmail();
  const paymentLink = salesPaymentLink();
  const mailto = email ? foundingMailto(email) : null;
  const questions = email ? `mailto:${email}?subject=${encodeURIComponent("Featured listing")}` : null;
  // self-serve only when Stripe is configured, the directory is live and the price loads; otherwise the founding offer below.
  const price = checkoutConfig() && runtimePolicy().mode === "live" ? await featuredPriceLabel() : null;
  const coverage = await loadCoverage();
  if (price) return <SelfServe price={price} mailto={questions} coverage={coverage} />;
  const faqs = ownerFaqs(false);
  const description = `A founding featured listing on ${SITE.name} is ${PRICE} for one year: top placement on your city pages, a Featured badge, and a monthly count of clicks to your site, phone and social links.`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageJsonLd description={description} faqs={faqs} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link> / For gym owners
      </nav>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">For gym owners</h1>
      <p className="mt-4 max-w-3xl text-muted">
        {SITE.name} lists Muay Thai and kickboxing gyms so people can find a place to train. A founding featured listing is a paid placement for one gym, for one year.
      </p>
      <CoverageStrip coverage={coverage} />
      <p className="mt-8 text-lg">Founding price: {PRICE} for one year <span className="text-muted">(~{MONTHLY}/mo)</span>.</p>
      <FoundingCta mailto={mailto} paymentLink={paymentLink} />

      <Comparison featuredLabel="Founding Featured" featuredPrice={`${PRICE}/yr (~${MONTHLY}/mo)`} />
      <FeaturedPreview />

      <h2 className="mt-12 text-xl font-semibold">What you get</h2>
      <ul className="mt-3 max-w-3xl space-y-2 text-muted list-disc pl-5">
        <li>Your gym is pinned at the top of its city page and its Muay Thai or kickboxing page. The order of every other gym on those pages stays the same.</li>
        <li>A Featured badge on that listing and on your gym’s page, while the placement is active. When the end date passes, the badge and the pin stop on their own.</li>
        <li>Verified owners can publish the gym’s name, address, website, phone, description, and trial, drop-in and monthly prices. Those prices are labeled owner-supplied and are not independently checked.</li>
        <li>Photos and the class schedule are shown when they come from the gym. This listing does not add a separate photo or schedule editor.</li>
        <li>A monthly count of clicks on the gym’s website, phone and social links. The count is how many clicks, not who clicked. We can send that total to you; the site does not email it by itself.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">What it is not</h2>
      <ul className="mt-3 max-w-3xl space-y-2 text-muted list-disc pl-5">
        <li>It does not change search rankings on Google, and it does not promise visitors or new members.</li>
        <li>Claiming a gym is still free. A featured listing is separate, and paying does not verify ownership.</li>
        <li>The badge does not turn on by itself. After payment we mark the gym featured by hand and set the last day of the year.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">Ask for a founding listing</h2>
      <FoundingCta mailto={mailto} paymentLink={paymentLink} />
      <FaqSection faqs={faqs} />
      <OwnerLinks />
    </div>
  );
}

function SelfServe({ price, mailto, coverage }: { price: string; mailto: string | null; coverage: CoverageView }) {
  const faqs = ownerFaqs(true);
  const description = `A featured listing on ${SITE.name} is a paid placement for one gym, billed through Stripe: top placement on your city pages, a Featured badge, and a monthly count of clicks to your site, phone and social links.`;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <PageJsonLd description={description} faqs={faqs} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link> / For gym owners
      </nav>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">For gym owners</h1>
      <p className="mt-4 max-w-3xl text-muted">
        {SITE.name} lists Muay Thai and kickboxing gyms so people can find a place to train. A featured listing is a paid placement for one gym, billed through Stripe.
      </p>
      <CoverageStrip coverage={coverage} />
      <p className="mt-8 text-lg">Featured listing: {price}. Cancel any time.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href="/search" className="rounded-md bg-accent px-4 py-2 font-medium text-white">Find your gym</Link>
        <Link href="/gyms" className="rounded-md border border-line px-4 py-2 hover:border-accent">Browse by city</Link>
        {mailto && <a href={mailto} className="underline">Questions? Email us</a>}
      </div>

      <Comparison featuredLabel="Featured listing" featuredPrice={price} />
      <FeaturedPreview />

      <h2 className="mt-12 text-xl font-semibold">What you get</h2>
      <ul className="mt-3 max-w-3xl space-y-2 text-muted list-disc pl-5">
        <li>Your gym is pinned at the top of its city page and its Muay Thai or kickboxing page. The order of every other gym on those pages stays the same.</li>
        <li>A Featured badge on that listing and on your gym’s page. It turns on as soon as the payment goes through and stays on through each paid period.</li>
        <li>Verified owners can publish the gym’s name, address, website, phone, description, and trial, drop-in and monthly prices. Those prices are labeled owner-supplied and are not independently checked.</li>
        <li>A monthly count of clicks on the gym’s website, phone and social links. The count is how many clicks, not who clicked.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">What it is not</h2>
      <ul className="mt-3 max-w-3xl space-y-2 text-muted list-disc pl-5">
        <li>It does not change search rankings on Google, and it does not promise visitors or new members.</li>
        <li>Claiming a gym is still free. A featured listing is separate, and paying does not verify ownership.</li>
        <li>If you cancel, the placement runs to the end of the period you paid for and then stops on its own.</li>
      </ul>

      <h2 className="mt-10 text-xl font-semibold">Get featured</h2>
      <p className="mt-3 text-muted">
        Find your gym, open its page and press <span className="text-ink">Get featured</span>. Checkout is handled by Stripe.
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href="/search" className="rounded-md bg-accent px-4 py-2 font-medium text-white">Find your gym</Link>
        <Link href="/gyms" className="rounded-md border border-line px-4 py-2 hover:border-accent">Browse by city</Link>
        {mailto && <a href={mailto} className="underline">Questions? Email us</a>}
      </div>
      <p className="mt-6 text-sm text-muted">
        Not listed yet? <Link href="/claim" className="underline">Sign in to add your gym</Link>, then come back to feature it.
      </p>
      <p className="mt-3 text-sm text-muted">
        Free for any listed gym: <Link href="/for-gyms/badge" className="underline">a badge for your website</Link> that links to your gym’s page.
      </p>
      <FaqSection faqs={faqs} />
    </div>
  );
}
