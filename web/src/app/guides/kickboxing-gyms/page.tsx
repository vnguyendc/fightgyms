import Link from "next/link";
import DirectoryState from "@/components/DirectoryState";
import { getAllGyms, getPlaces } from "@/lib/data";
import { money } from "@/lib/format";
import {
  SELECTION_RULE,
  kickboxingFaqs,
  kickboxingGuide,
  kickboxingGuideDescription,
  type KickboxingGymRow,
  type MoneyStats,
} from "@/lib/kickboxing-guide";
import { SITE, breadcrumbJsonLd, jsonLd as serializeJsonLd, pageMetadata, runtimePolicy } from "@/lib/site";

export const revalidate = 3600;

const TITLE = "Kickboxing Gyms in NY, NJ, PA, MD, VA & DC";

export async function generateMetadata() {
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = kickboxingGuide(gyms, places);
  return pageMetadata("/guides/kickboxing-gyms", TITLE, kickboxingGuideDescription(guide), guide.kickboxingCount > 0);
}

function moneyNote(stats: MoneyStats, empty: string): string {
  if (!stats.count || stats.median == null) return empty;
  return `${stats.count} published price${stats.count === 1 ? "" : "s"}`;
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

function trialLabel(row: KickboxingGymRow): string | null {
  if (row.trialCents == null) return null;
  return row.trialCents === 0 ? "Free trial" : `${money(row.trialCents)} intro`;
}

function GymKickboxingList({ rows }: { rows: KickboxingGymRow[] }) {
  if (!rows.length) return <p className="mt-2 text-sm text-muted">None listed.</p>;
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {rows.map((row) => {
        const trial = trialLabel(row);
        return (
          <li key={row.gym.slug}>
            <Link href={`/gym/${row.gym.slug}`} className="hover:text-accent">{row.gym.name}</Link>
            {row.place && row.cityHref && (
              <>
                {" · "}
                <Link href={row.cityHref} className="text-muted hover:text-ink">{row.place.city}, {row.place.state}</Link>
              </>
            )}
            {row.disciplines && <span className="text-muted"> · {row.disciplines}</span>}
            {trial && <span className="text-muted"> · {trial}</span>}
            {row.monthlyCents != null && <span className="text-muted"> · {money(row.monthlyCents)}/mo</span>}
            {row.dropInCents != null && <span className="text-muted"> · {money(row.dropInCents)} drop-in</span>}
            {row.extraTags.map((tag) => (
              <span key={tag} className="text-muted"> · {tag}</span>
            ))}
          </li>
        );
      })}
    </ul>
  );
}

export default async function KickboxingGymsGuide() {
  const unavailable = runtimePolicy().mode === "unavailable";
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = kickboxingGuide(gyms, places);
  const faqs = kickboxingFaqs(guide);
  const description = kickboxingGuideDescription(guide);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "Kickboxing gyms", path: "/guides/kickboxing-gyms" },
  ];
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description,
    url: `${SITE.url}/guides/kickboxing-gyms`,
    mainEntityOfPage: `${SITE.url}/guides/kickboxing-gyms`,
    author: { "@type": "Organization", name: SITE.name, url: SITE.url },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
  };
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: TITLE,
    numberOfItems: guide.kickboxingGyms.length,
    itemListElement: guide.kickboxingGyms.map((row, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE.url}/gym/${row.gym.slug}`,
      name: row.gym.name,
    })),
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
      {!unavailable && guide.kickboxingCount > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link>
        {" / "}
        <Link href="/guides" className="hover:text-ink">Guides</Link>
        {" / "}
        Kickboxing gyms
      </nav>
      <p className="text-accent font-mono text-sm mb-3">guides · kickboxing</p>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-3xl">{TITLE}</h1>
      <p className="mt-4 text-muted max-w-3xl">
        {guide.gyms
          ? `Among ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"}, ${guide.kickboxingCount} ${guide.kickboxingCount === 1 ? "lists" : "list"} Kickboxing. ${guide.bothCount} of those also ${guide.bothCount === 1 ? "lists" : "list"} Muay Thai. ${guide.muayThaiOnlyCount} ${guide.muayThaiOnlyCount === 1 ? "lists" : "list"} Muay Thai without Kickboxing and ${guide.muayThaiOnlyCount === 1 ? "is" : "are"} left off this page. ${guide.kickboxingTrialCount} kickboxing ${guide.kickboxingTrialCount === 1 ? "gym publishes" : "gyms publish"} a free trial or paid intro. ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly.`
          : "These lists are computed from listed gyms whose styles include Kickboxing."}
        {" "}
        {SELECTION_RULE} Confirm current classes, gear, and trial offers with the gym before you visit.
      </p>

      {unavailable && <DirectoryState />}

      {!unavailable && guide.gyms === 0 && (
        <p className="mt-8 text-muted">No public gym listings are available to summarize yet.</p>
      )}

      {!unavailable && guide.gyms > 0 && (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Kickboxing summary">
            <StatCard label="Gyms analyzed" value={String(guide.gyms)} note="public Muay Thai and kickboxing listings" />
            <StatCard
              label="Gyms that list kickboxing"
              value={String(guide.kickboxingCount)}
              note={guide.kickboxingCount ? `${guide.bothCount} also list Muay Thai` : "none list kickboxing"}
            />
            <StatCard
              label="Kickboxing gyms with a free or intro trial"
              value={String(guide.kickboxingTrialCount)}
              note={guide.kickboxingTrialCount ? `${guide.kickboxingFreeCount} free · ${guide.kickboxingPaidCount} paid intro` : "none published"}
            />
            <StatCard
              label="Kickboxing gyms that are beginner-friendly"
              value={String(guide.beginnerCount)}
              note={guide.kidsCount || guide.womensCount || guide.fightTeamCount ? `${guide.kidsCount} kids · ${guide.womensCount} women's · ${guide.fightTeamCount} fight team` : "kids, women's, and fight-team tags counted separately"}
            />
          </section>

          {(guide.monthly.median != null || guide.dropIn.median != null) && (
            <section className="mt-3 grid gap-3 sm:grid-cols-2" aria-label="Kickboxing prices">
              <StatCard
                label="Median monthly membership"
                value={guide.monthly.median != null ? money(guide.monthly.median) : "—"}
                note={moneyNote(guide.monthly, "none published")}
              />
              <StatCard
                label="Median drop-in class"
                value={guide.dropIn.median != null ? money(guide.dropIn.median) : "—"}
                note={moneyNote(guide.dropIn, "none published")}
              />
            </section>
          )}

          {guide.states.length > 0 && (
            <section className="mt-12" aria-labelledby="state-kickboxing">
              <h2 id="state-kickboxing" className="text-xl font-semibold">Kickboxing gyms by state</h2>
              <p className="mt-1 text-sm text-muted">Counts use gyms whose listing includes Kickboxing in that state. Jump to a state list, or open the state directory.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3 font-medium">State</th>
                      <th className="py-2 pr-3 font-medium">Gyms</th>
                      <th className="py-2 pr-3 font-medium">Kickboxing</th>
                      <th className="py-2 font-medium">Kickboxing + free trial</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.states.map((row) => (
                      <tr key={row.state} className="border-b border-line">
                        <td className="py-2 pr-3">
                          {row.kickboxingCount ? <a href={`#${row.jumpId}`} className="hover:text-accent">{row.name}</a> : row.name}
                          {" · "}
                          <Link href={row.href} className="text-muted hover:text-ink">gyms</Link>
                        </td>
                        <td className="py-2 pr-3">{row.gyms}</td>
                        <td className="py-2 pr-3">{row.kickboxingCount || "—"}</td>
                        <td className="py-2">{row.kickboxingFreeCount || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {guide.states.filter((row) => row.kickboxingCount).map((row) => (
            <section key={row.state} id={row.jumpId} className="mt-12 max-w-3xl" aria-labelledby={`${row.jumpId}-heading`}>
              <h2 id={`${row.jumpId}-heading`} className="text-xl font-semibold">
                {row.name} kickboxing gyms
              </h2>
              <p className="mt-1 text-sm text-muted">
                <Link href={row.href} className="underline hover:text-ink">{row.name} gyms</Link>
                {" · "}
                {row.kickboxingCount} kickboxing
                {" · "}
                {row.kickboxingFreeCount} free trial{row.kickboxingFreeCount === 1 ? "" : "s"}
              </p>
              {row.cities.map((city) => (
                <div key={city.slug} id={city.jumpId} className="mt-6">
                  <h3 className="font-medium">
                    {city.href ? <Link href={city.href} className="hover:text-accent">{city.city}, {city.state}</Link> : `${city.city}${city.state ? `, ${city.state}` : ""}`}
                    <span className="text-muted font-normal"> · {city.gyms.length}</span>
                  </h3>
                  <GymKickboxingList rows={city.gyms} />
                </div>
              ))}
            </section>
          ))}
        </>
      )}

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold">How this kickboxing list is chosen</h2>
        <ul className="mt-3 space-y-3 text-muted list-disc pl-5">
          <li>{SELECTION_RULE}</li>
          <li>City pages list every live Muay Thai or kickboxing gym in that city. This guide keeps only listings that include Kickboxing, then groups them by state and city.</li>
          <li>Wear athletic clothes and bring water. Ask whether hand wraps and gloves are required or loaned for a first visit.</li>
          <li>Use a published free trial or paid intro to check coaching, class size, and schedule before you sign a membership. Ask what the offer includes.</li>
        </ul>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Related guides</h2>
        <p className="mt-3 text-muted">
          After you pick a gym, compare published trial offers and membership prices.{" "}
          <Link href="/guides/mma-gyms" className="text-ink underline hover:text-accent">MMA gyms</Link>
          {" · "}
          <Link href="/guides/free-trial-gyms" className="text-ink underline hover:text-accent">Free trial classes</Link>
          {" · "}
          <Link href="/guides/muay-thai-cost" className="text-ink underline hover:text-accent">Muay Thai and kickboxing prices</Link>
          {" · "}
          <Link href="/guides/beginner-muay-thai-gyms" className="text-ink underline hover:text-accent">Beginner-friendly gyms</Link>
          {" · "}
          <Link href="/guides/womens-muay-thai-gyms" className="text-ink underline hover:text-accent">Women&apos;s classes</Link>
          {" · "}
          <Link href="/guides" className="text-ink underline hover:text-accent">All guides</Link>
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Methodology and accuracy</h2>
        <p className="mt-3 text-muted">
          Every figure on this page is computed live from public listings in the {SITE.name} directory.
          A gym is counted as a kickboxing gym only when Kickboxing is one of its listed styles. Muay Thai-only listings stay in the directory total and are left off the kickboxing lists.
          Beginner-friendly, fight team, kids, and women&apos;s counts use tags on those kickboxing listings. Free trials are published $0 intros. Paid intros are published trial amounts above $0.
          Monthly and drop-in medians include only amounts greater than zero among gyms that list Kickboxing. Sample listings are never included.
        </p>
        <p className="mt-3 text-muted">
          Directory pages refresh about once an hour. Confirm current classes, trial availability, and membership terms with the gym before visiting.
        </p>
      </section>

      {!unavailable && guide.gyms > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Questions about kickboxing gyms</h2>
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
          If your kickboxing classes or trial offer are not listed yet,{" "}
          <Link href="/claim" className="text-ink underline">claim the gym and publish them</Link>
          {" · "}
          <Link href="/for-gyms" className="text-ink underline">Featured listings</Link>
        </p>
      </section>
    </div>
  );
}
