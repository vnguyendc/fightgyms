import Link from "next/link";
import DirectoryState from "@/components/DirectoryState";
import { getAllGyms, getPlaces } from "@/lib/data";
import { money } from "@/lib/format";
import { pricingFaqs, pricingGuide, type MoneyStats, type TrialStats } from "@/lib/pricing-stats";
import { SITE, breadcrumbJsonLd, cityPath, jsonLd as serializeJsonLd, pageMetadata, runtimePolicy } from "@/lib/site";

export const revalidate = 3600;

const TITLE = "Muay Thai & Kickboxing Class Costs in NY, NJ, PA, MD, VA & DC";
const DESCRIPTION =
  "How much Muay Thai and kickboxing classes, memberships, drop-ins, and intro trials cost across New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC, from prices gyms publish on FightGyms.";

export async function generateMetadata() {
  const gyms = await getAllGyms();
  return pageMetadata("/guides/muay-thai-cost", TITLE, DESCRIPTION, gyms.length > 0);
}

function moneyCell(stats: MoneyStats): string {
  if (!stats.count || stats.median == null) return "—";
  return money(stats.median);
}

function trialCell(trial: TrialStats): string {
  if (!trial.count) return "—";
  if (trial.freeCount && trial.paid.count) return `${trial.freeCount} free · ${trial.paid.count} paid`;
  if (trial.freeCount) return `${trial.freeCount} free`;
  return `${trial.paid.count} paid`;
}

function StatCard({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-line p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export default async function MuayThaiCostGuide() {
  const unavailable = runtimePolicy().mode === "unavailable";
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = pricingGuide(gyms, places);
  const faqs = pricingFaqs(guide);
  const { overall } = guide;
  const trail = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "Muay Thai & kickboxing pricing", path: "/guides/muay-thai-cost" },
  ];
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    url: `${SITE.url}/guides/muay-thai-cost`,
    mainEntityOfPage: `${SITE.url}/guides/muay-thai-cost`,
    author: { "@type": "Organization", name: SITE.name, url: SITE.url },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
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
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(article) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link>
        {" / "}
        <Link href="/guides" className="hover:text-ink">Guides</Link>
        {" / "}
        Pricing
      </nav>
      <p className="text-accent font-mono text-sm mb-3">guides · pricing</p>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-3xl">{TITLE}</h1>
      <p className="mt-4 text-muted max-w-3xl">
        These figures are computed from monthly, drop-in, and trial prices that listed Muay Thai and kickboxing gyms publish.
        Gyms that do not publish a price are left out of that figure. Confirm the current amount with the gym before you visit.
      </p>

      {unavailable && <DirectoryState />}

      {!unavailable && overall.gyms === 0 && (
        <p className="mt-8 text-muted">No public gym prices are available to summarize yet.</p>
      )}

      {!unavailable && overall.gyms > 0 && (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Pricing summary">
            <StatCard label="Gyms analyzed" value={String(overall.gyms)} note="public Muay Thai and kickboxing listings" />
            <StatCard
              label="Median monthly membership"
              value={overall.monthly.median != null ? money(overall.monthly.median) : "—"}
              note={overall.monthly.count ? `${overall.monthly.count} published price${overall.monthly.count === 1 ? "" : "s"}` : "none published"}
            />
            <StatCard
              label="Median drop-in class"
              value={overall.dropIn.median != null ? money(overall.dropIn.median) : "—"}
              note={overall.dropIn.count ? `${overall.dropIn.count} published price${overall.dropIn.count === 1 ? "" : "s"}` : "none published"}
            />
            <StatCard
              label="Gyms with free or intro trials"
              value={String(overall.trial.count)}
              note={overall.trial.freeCount ? `${overall.trial.freeCount} free` : overall.trial.count ? "paid intros only" : "none published"}
            />
          </section>

          {guide.states.length > 0 && (
            <section className="mt-12" aria-labelledby="state-pricing">
              <h2 id="state-pricing" className="text-xl font-semibold">Pricing by state</h2>
              <p className="mt-1 text-sm text-muted">Medians use only gyms in that state that publish the price. A dash means none listed.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3 font-medium">State</th>
                      <th className="py-2 pr-3 font-medium">Gyms</th>
                      <th className="py-2 pr-3 font-medium">Monthly median</th>
                      <th className="py-2 pr-3 font-medium">Drop-in median</th>
                      <th className="py-2 font-medium">Trials</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.states.map((row) => (
                      <tr key={row.state} className="border-b border-line">
                        <td className="py-2 pr-3">
                          <Link href={row.href} className="hover:text-accent">{row.name}</Link>
                        </td>
                        <td className="py-2 pr-3">{row.gyms}</td>
                        <td className="py-2 pr-3">{moneyCell(row.monthly)}</td>
                        <td className="py-2 pr-3">{moneyCell(row.dropIn)}</td>
                        <td className="py-2">{trialCell(row.trial)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {guide.cities.length > 0 && (
            <section className="mt-12" aria-labelledby="city-pricing">
              <h2 id="city-pricing" className="text-xl font-semibold">Pricing in major cities</h2>
              <p className="mt-1 text-sm text-muted">Cities with at least two gyms that publish a monthly, drop-in, or trial price, most priced gyms first.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3 font-medium">City</th>
                      <th className="py-2 pr-3 font-medium">Priced gyms</th>
                      <th className="py-2 pr-3 font-medium">Monthly median</th>
                      <th className="py-2 pr-3 font-medium">Drop-in median</th>
                      <th className="py-2 font-medium">Trials</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.cities.map((row) => (
                      <tr key={row.place.slug} className="border-b border-line">
                        <td className="py-2 pr-3">
                          <Link href={cityPath(row.place)} className="hover:text-accent">{row.place.city}, {row.place.state}</Link>
                        </td>
                        <td className="py-2 pr-3">{row.pricedGyms}</td>
                        <td className="py-2 pr-3">{moneyCell(row.monthly)}</td>
                        <td className="py-2 pr-3">{moneyCell(row.dropIn)}</td>
                        <td className="py-2">{trialCell(row.trial)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {guide.freeTrialGyms.length > 0 && (
            <section className="mt-12 max-w-3xl" aria-labelledby="free-trials">
              <h2 id="free-trials" className="text-xl font-semibold">Gyms with a published free trial</h2>
              <p className="mt-1 text-sm text-muted">These listings currently show a $0 intro or trial. Ask the gym whether a first class is still free before you go.</p>
              <ul className="mt-4 space-y-2 text-sm">
                {guide.freeTrialGyms.map((g) => {
                  const place = places.find((p) => p.slug === g.place_slug);
                  return (
                    <li key={g.slug}>
                      <Link href={`/gym/${g.slug}`} className="hover:text-accent">{g.name}</Link>
                      {place && (
                        <>
                          {" · "}
                          <Link href={cityPath(place)} className="text-muted hover:text-ink">{place.city}, {place.state}</Link>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {guide.monthlyGyms.length > 0 && (
            <section className="mt-12 max-w-3xl" aria-labelledby="monthly-prices">
              <h2 id="monthly-prices" className="text-xl font-semibold">Gyms with a published monthly price</h2>
              <p className="mt-1 text-sm text-muted">Lowest listed monthly membership first. Amounts are what the gym published, not a quote.</p>
              <ul className="mt-4 space-y-2 text-sm">
                {guide.monthlyGyms.map((g) => (
                  <li key={g.slug}>
                    <Link href={`/gym/${g.slug}`} className="hover:text-accent">{g.name}</Link>
                    <span className="text-muted"> · {money(g.monthly_cents)}</span>
                    {g.city && g.state && <span className="text-muted"> · {g.city}, {g.state}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold">What affects Muay Thai and kickboxing gym pricing</h2>
        <p className="mt-3 text-muted">
          The monthly number is only comparable after you know what it buys. Unlimited memberships cost more than a class pack with a weekly cap.
          Month-to-month plans usually cost more per month than a multi-month contract, and some gyms add a registration or uniform fee on top.
        </p>
        <p className="mt-3 text-muted">
          Metro rent shows up in the price: a Manhattan or downtown DC room often lists higher than a suburban gym with the same class format.
          Coaching depth matters too. A gym with dedicated fight-team coaches and smaller classes often charges more than a fitness kickboxing studio.
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Typical beginner gear costs</h2>
        <p className="mt-3 text-muted">
          These are typical retail ranges for starter gear, not gym fees. Some gyms loan gloves for a first class; others require your own.
        </p>
        <ul className="mt-3 space-y-1 text-muted list-disc pl-5">
          <li>Hand wraps: about $8–$20 a pair.</li>
          <li>16 oz training gloves: about $40–$120.</li>
          <li>Shin guards: about $30–$80.</li>
        </ul>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">How to use an intro trial</h2>
        <p className="mt-3 text-muted">
          Book the trial the gym actually offers, then use the class to check coaching, class size, and whether beginners train with the main group.
          Ask what a first visit includes, whether you need wraps or gloves, and whether the trial price is credited toward membership.
        </p>
        <p className="mt-3 text-muted">
          Before you sign, confirm the monthly amount, whether it is unlimited or a class pack, the contract length, cancellation terms, and any extra fees.
          The prices on this page are a starting comparison, not a membership offer.
        </p>
        <p className="mt-3 text-muted">
          To see which listed gyms currently publish a free trial or a paid intro,{" "}
          <Link href="/guides/free-trial-gyms" className="text-ink underline hover:text-accent">browse free trial classes by state</Link>.
          {" "}
          For gyms tagged beginner-friendly,{" "}
          <Link href="/guides/beginner-muay-thai-gyms" className="text-ink underline hover:text-accent">browse beginner-friendly gyms by state</Link>.
          {" "}
          For gyms tagged for women&apos;s classes,{" "}
          <Link href="/guides/womens-muay-thai-gyms" className="text-ink underline hover:text-accent">browse women&apos;s classes by state</Link>.
          {" "}
          For gyms whose listing includes Kickboxing,{" "}
          <Link href="/guides/kickboxing-gyms" className="text-ink underline hover:text-accent">browse kickboxing gyms by state and city</Link>.
          {" "}
          For gyms whose listing includes MMA,{" "}
          <Link href="/guides/mma-gyms" className="text-ink underline hover:text-accent">browse MMA gyms by state and city</Link>.
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Methodology and accuracy</h2>
        <p className="mt-3 text-muted">
          Every figure on this page is computed live from verified published prices in the {SITE.name} directory.
          Monthly and drop-in stats include only amounts greater than zero. Trial stats include a published free trial as $0 and keep paid intros separate.
          Sample listings are never included. Gyms that do not publish a price are counted in “gyms analyzed” and left out of that price’s median.
        </p>
        <p className="mt-3 text-muted">
          Directory pages refresh about once an hour. Confirm current classes, trial availability, and membership terms with the gym before visiting.
        </p>
      </section>

      {!unavailable && overall.gyms > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Questions about Muay Thai and kickboxing prices</h2>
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

      <section className="mt-14 max-w-3xl rounded-xl border border-line p-5">
        <h2 className="font-semibold">Gym owners</h2>
        <p className="mt-2 text-sm text-muted">
          <Link href="/claim" className="text-ink underline">Publish or update your gym’s pricing</Link>
          {" · "}
          <Link href="/for-gyms" className="text-ink underline">Featured listings</Link>
        </p>
      </section>
    </div>
  );
}
