import Link from "next/link";
import DirectoryState from "@/components/DirectoryState";
import { getAllGyms, getPlaces } from "@/lib/data";
import { money } from "@/lib/format";
import { SITE, breadcrumbJsonLd, jsonLd as serializeJsonLd, pageMetadata, runtimePolicy } from "@/lib/site";
import { trialFaqs, trialGuide, type MoneyStats, type TrialGymRow } from "@/lib/trial-guide";

export const revalidate = 3600;

const TITLE = "Free Muay Thai & Kickboxing Trial Classes in NY, NJ, PA, MD, VA & DC";
const DESCRIPTION =
  "Which listed Muay Thai and kickboxing gyms in New York, New Jersey, Pennsylvania, Maryland, Virginia, and DC publish a free trial or a paid intro class, from prices gyms list on FightGyms.";

export async function generateMetadata() {
  const gyms = await getAllGyms();
  return pageMetadata("/guides/free-trial-gyms", TITLE, DESCRIPTION, gyms.length > 0);
}

function paidNote(paid: MoneyStats): string {
  if (!paid.count || paid.median == null) return "none published";
  const range = paid.min != null && paid.max != null
    ? paid.min === paid.max ? money(paid.min) : `${money(paid.min)}–${money(paid.max)}`
    : "";
  return [`median ${money(paid.median)}`, range, `${paid.count} published price${paid.count === 1 ? "" : "s"}`].filter(Boolean).join(" · ");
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

function trialLabel(row: TrialGymRow): string {
  return row.trialCents === 0 ? "Free trial" : `${money(row.trialCents)} intro`;
}

function GymTrialList({ rows }: { rows: TrialGymRow[] }) {
  if (!rows.length) return <p className="mt-2 text-sm text-muted">None listed.</p>;
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {rows.map((row) => (
        <li key={row.gym.slug}>
          <Link href={`/gym/${row.gym.slug}`} className="hover:text-accent">{row.gym.name}</Link>
          {row.place && row.cityHref && (
            <>
              {" · "}
              <Link href={row.cityHref} className="text-muted hover:text-ink">{row.place.city}, {row.place.state}</Link>
            </>
          )}
          <span className="text-muted"> · {trialLabel(row)}</span>
          {row.disciplines && <span className="text-muted"> · {row.disciplines}</span>}
        </li>
      ))}
    </ul>
  );
}

export default async function FreeTrialGymsGuide() {
  const unavailable = runtimePolicy().mode === "unavailable";
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = trialGuide(gyms, places);
  const faqs = trialFaqs(guide);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "Free trial classes", path: "/guides/free-trial-gyms" },
  ];
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: TITLE,
    description: DESCRIPTION,
    url: `${SITE.url}/guides/free-trial-gyms`,
    mainEntityOfPage: `${SITE.url}/guides/free-trial-gyms`,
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
        Free trial classes
      </nav>
      <p className="text-accent font-mono text-sm mb-3">guides · trials</p>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-3xl">{TITLE}</h1>
      <p className="mt-4 text-muted max-w-3xl">
        These lists are computed from trial and intro prices that listed Muay Thai and kickboxing gyms publish.
        A free trial is a published $0 intro. A paid intro is a published trial price above $0.
        Gyms that do not publish a trial price are left out of those lists. Confirm the current offer with the gym before you visit.
      </p>

      {unavailable && <DirectoryState />}

      {!unavailable && guide.gyms === 0 && (
        <p className="mt-8 text-muted">No public gym listings are available to summarize yet.</p>
      )}

      {!unavailable && guide.gyms > 0 && (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Trial summary">
            <StatCard label="Gyms analyzed" value={String(guide.gyms)} note="public Muay Thai and kickboxing listings" />
            <StatCard
              label="Gyms with a free trial"
              value={String(guide.freeCount)}
              note={guide.freeCount ? "published $0 intro or trial" : "none published"}
            />
            <StatCard
              label="Gyms with a paid intro"
              value={String(guide.paid.count)}
              note={paidNote(guide.paid)}
            />
          </section>

          {guide.states.length > 0 && (
            <section className="mt-12" aria-labelledby="state-trials">
              <h2 id="state-trials" className="text-xl font-semibold">Trials by state</h2>
              <p className="mt-1 text-sm text-muted">Counts use only gyms in that state that publish a trial price. Jump to a state list, or open the state directory.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3 font-medium">State</th>
                      <th className="py-2 pr-3 font-medium">Gyms</th>
                      <th className="py-2 pr-3 font-medium">Free trials</th>
                      <th className="py-2 pr-3 font-medium">Paid intros</th>
                      <th className="py-2 font-medium">Paid intro median</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.states.map((row) => (
                      <tr key={row.state} className="border-b border-line">
                        <td className="py-2 pr-3">
                          <a href={`#${row.jumpId}`} className="hover:text-accent">{row.name}</a>
                          {" · "}
                          <Link href={row.href} className="text-muted hover:text-ink">gyms</Link>
                        </td>
                        <td className="py-2 pr-3">{row.gyms}</td>
                        <td className="py-2 pr-3">{row.freeCount || "—"}</td>
                        <td className="py-2 pr-3">{row.paidCount || "—"}</td>
                        <td className="py-2">{row.paid.median != null ? money(row.paid.median) : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {guide.states.filter((row) => row.freeCount || row.paidCount).map((row) => (
            <section key={row.state} id={row.jumpId} className="mt-12 max-w-3xl" aria-labelledby={`${row.jumpId}-heading`}>
              <h2 id={`${row.jumpId}-heading`} className="text-xl font-semibold">
                {row.name} trial classes
              </h2>
              <p className="mt-1 text-sm text-muted">
                <Link href={row.href} className="underline hover:text-ink">{row.name} gyms</Link>
                {" · "}
                {row.freeCount} free trial{row.freeCount === 1 ? "" : "s"}
                {" · "}
                {row.paidCount} paid intro{row.paidCount === 1 ? "" : "s"}
              </p>
              <h3 className="mt-5 font-medium">Free trials</h3>
              <GymTrialList rows={row.freeGyms} />
              <h3 className="mt-5 font-medium">Paid intros</h3>
              <GymTrialList rows={row.paidGyms} />
            </section>
          ))}
        </>
      )}

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold">What to expect at your first trial class</h2>
        <p className="mt-3 text-muted">
          A first class is usually a coached fundamentals session: stance, footwork, basic punches and kicks, and pad work.
          Beginners often train with the main group or in a dedicated intro class. Ask whether you will spar; many gyms keep first visits off sparring.
        </p>
        <p className="mt-3 text-muted">
          Arrive a few minutes early, wear athletic clothes, and bring water. Confirm whether wraps and gloves are loaned or required.
          After class, ask what membership includes before you sign. The lists on this page show published trial prices, not a booking.
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Compare trial prices with membership costs</h2>
        <p className="mt-3 text-muted">
          A free or paid intro is only the first visit. Monthly membership, drop-in, and contract terms decide what training costs after that.{" "}
          <Link href="/guides/muay-thai-cost" className="text-ink underline hover:text-accent">See published Muay Thai and kickboxing prices</Link>.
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
          Every figure on this page is computed live from verified published trial prices in the {SITE.name} directory.
          Free trials are published $0 intros. Paid intros are published trial amounts above $0. Sample listings are never included.
          Gyms that do not publish a trial price are counted in “gyms analyzed” and left out of the free and paid lists.
        </p>
        <p className="mt-3 text-muted">
          Directory pages refresh about once an hour. Confirm current classes, trial availability, and membership terms with the gym before visiting.
        </p>
      </section>

      {!unavailable && guide.gyms > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Questions about free trials and intro classes</h2>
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
          If your trial or intro offer is not listed yet,{" "}
          <Link href="/claim" className="text-ink underline">claim the gym and publish it</Link>
          {" · "}
          <Link href="/for-gyms" className="text-ink underline">Featured listings</Link>
        </p>
      </section>
    </div>
  );
}
