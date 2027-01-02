import Link from "next/link";
import DirectoryState from "@/components/DirectoryState";
import { getAllGyms, getPlaces } from "@/lib/data";
import { money } from "@/lib/format";
import {
  GUIDE_PATH,
  GUIDE_TITLE,
  SELECTION_RULE,
  mmaFaqs,
  mmaGuide,
  mmaGuideDescription,
  type MmaGymRow,
  type MoneyStats,
} from "@/lib/mma-guide";
import { SITE, breadcrumbJsonLd, jsonLd as serializeJsonLd, pageMetadata, runtimePolicy } from "@/lib/site";

export const revalidate = 3600;

export async function generateMetadata() {
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = mmaGuide(gyms, places);
  return pageMetadata(GUIDE_PATH, GUIDE_TITLE, mmaGuideDescription(guide), guide.mmaCount > 0);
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

function trialLabel(row: MmaGymRow): string | null {
  if (row.trialCents == null) return null;
  return row.trialCents === 0 ? "Free trial" : `${money(row.trialCents)} intro`;
}

function cityLabel(row: MmaGymRow): string {
  if (row.place) return `${row.place.city}, ${row.place.state}`;
  return [row.gym.city, row.gym.state].filter(Boolean).join(", ");
}

function GymMmaList({ rows }: { rows: MmaGymRow[] }) {
  if (!rows.length) return <p className="mt-2 text-sm text-muted">None listed.</p>;
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {rows.map((row) => {
        const trial = trialLabel(row);
        const city = cityLabel(row);
        return (
          <li key={row.gym.slug}>
            <Link href={`/gym/${row.gym.slug}`} className="hover:text-accent">{row.gym.name}</Link>
            {city && row.cityHref ? (
              <>
                {" · "}
                <Link href={row.cityHref} className="text-muted hover:text-ink">{city}</Link>
              </>
            ) : city ? (
              <span className="text-muted"> · {city}</span>
            ) : null}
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

export default async function MmaGymsGuide() {
  const unavailable = runtimePolicy().mode === "unavailable";
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = mmaGuide(gyms, places);
  const faqs = mmaFaqs(guide);
  const description = mmaGuideDescription(guide);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "MMA gyms", path: GUIDE_PATH },
  ];
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: GUIDE_TITLE,
    description,
    url: `${SITE.url}${GUIDE_PATH}`,
    mainEntityOfPage: `${SITE.url}${GUIDE_PATH}`,
    author: { "@type": "Organization", name: SITE.name, url: SITE.url },
    publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
  };
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: GUIDE_TITLE,
    numberOfItems: guide.mmaGyms.length,
    itemListElement: guide.mmaGyms.map((row, i) => ({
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
      {!unavailable && guide.mmaCount > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link>
        {" / "}
        <Link href="/guides" className="hover:text-ink">Guides</Link>
        {" / "}
        MMA gyms
      </nav>
      <p className="text-accent font-mono text-sm mb-3">guides · mma</p>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-3xl">{GUIDE_TITLE}</h1>
      <p className="mt-4 text-muted max-w-3xl">
        {guide.gyms
          ? `Among ${guide.gyms} listed gym${guide.gyms === 1 ? "" : "s"}, ${guide.mmaCount} ${guide.mmaCount === 1 ? "lists" : "list"} MMA. ${guide.mmaTrialCount} MMA ${guide.mmaTrialCount === 1 ? "gym publishes" : "gyms publish"} a free trial or paid intro. ${guide.beginnerCount} ${guide.beginnerCount === 1 ? "is" : "are"} tagged beginner-friendly.`
          : "These lists are computed from listed gyms whose styles include MMA."}
        {" "}
        {SELECTION_RULE} Confirm current classes, gear, and trial offers with the gym before you visit.
      </p>

      {unavailable && <DirectoryState />}

      {!unavailable && guide.gyms === 0 && (
        <p className="mt-8 text-muted">No public gym listings are available to summarize yet.</p>
      )}

      {!unavailable && guide.gyms > 0 && (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="MMA summary">
            <StatCard label="Gyms analyzed" value={String(guide.gyms)} note="public Muay Thai and kickboxing listings" />
            <StatCard
              label="Gyms that list MMA"
              value={String(guide.mmaCount)}
              note={guide.mmaCount ? `${guide.fightTeamCount} tagged fight team` : "none list MMA"}
            />
            <StatCard
              label="MMA gyms with a free or intro trial"
              value={String(guide.mmaTrialCount)}
              note={guide.mmaTrialCount ? `${guide.mmaFreeCount} free · ${guide.mmaPaidCount} paid intro` : "none published"}
            />
            <StatCard
              label="MMA gyms that are beginner-friendly"
              value={String(guide.beginnerCount)}
              note={guide.kidsCount || guide.womensCount || guide.fightTeamCount ? `${guide.kidsCount} kids · ${guide.womensCount} women's · ${guide.fightTeamCount} fight team` : "kids, women's, and fight-team tags counted separately"}
            />
          </section>

          {(guide.monthly.median != null || guide.dropIn.median != null) && (
            <section className="mt-3 grid gap-3 sm:grid-cols-2" aria-label="MMA prices">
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

          {guide.affordableGyms.length > 0 && (
            <section className="mt-12 max-w-3xl" aria-labelledby="affordable-mma">
              <h2 id="affordable-mma" className="text-xl font-semibold">Affordable MMA gyms</h2>
              <p className="mt-1 text-sm text-muted">
                MMA gyms that publish a monthly membership, cheapest first. Amounts come only from listed prices. Confirm the current rate with the gym.
              </p>
              <GymMmaList rows={guide.affordableGyms} />
            </section>
          )}

          {guide.states.length > 0 && (
            <section className="mt-12" aria-labelledby="state-mma">
              <h2 id="state-mma" className="text-xl font-semibold">MMA gyms by state</h2>
              <p className="mt-1 text-sm text-muted">Counts use gyms whose listing includes MMA in that state. Jump to a state list, or open the state directory.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-muted">
                      <th className="py-2 pr-3 font-medium">State</th>
                      <th className="py-2 pr-3 font-medium">Gyms</th>
                      <th className="py-2 pr-3 font-medium">MMA</th>
                      <th className="py-2 font-medium">MMA + free trial</th>
                    </tr>
                  </thead>
                  <tbody>
                    {guide.states.map((row) => (
                      <tr key={row.state} className="border-b border-line">
                        <td className="py-2 pr-3">
                          {row.mmaCount ? <a href={`#${row.jumpId}`} className="hover:text-accent">{row.name}</a> : row.name}
                          {" · "}
                          <Link href={row.href} className="text-muted hover:text-ink">gyms</Link>
                        </td>
                        <td className="py-2 pr-3">{row.gyms}</td>
                        <td className="py-2 pr-3">{row.mmaCount || "—"}</td>
                        <td className="py-2">{row.mmaFreeCount || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {guide.states.filter((row) => row.mmaCount).map((row) => (
            <section key={row.state} id={row.jumpId} className="mt-12 max-w-3xl" aria-labelledby={`${row.jumpId}-heading`}>
              <h2 id={`${row.jumpId}-heading`} className="text-xl font-semibold">
                {row.name} MMA gyms
              </h2>
              <p className="mt-1 text-sm text-muted">
                <Link href={row.href} className="underline hover:text-ink">{row.name} gyms</Link>
                {" · "}
                {row.mmaCount} MMA
                {" · "}
                {row.mmaFreeCount} free trial{row.mmaFreeCount === 1 ? "" : "s"}
              </p>
              {row.cities.map((city) => (
                <div key={city.slug} id={city.jumpId} className="mt-6">
                  <h3 className="font-medium">
                    {city.href ? <Link href={city.href} className="hover:text-accent">{city.city}, {city.state}</Link> : `${city.city}${city.state ? `, ${city.state}` : ""}`}
                    <span className="text-muted font-normal"> · {city.gyms.length}</span>
                  </h3>
                  {!city.href && (
                    <p className="mt-1 text-sm text-muted">The {city.city} city page is listed in the directory and is not an indexable landing page.</p>
                  )}
                  <GymMmaList rows={city.gyms} />
                </div>
              ))}
            </section>
          ))}
        </>
      )}

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold">What to expect at an MMA gym</h2>
        <p className="mt-3 text-muted">
          Most MMA gyms train on mats, with bags or a cage or ring depending on the room. A first class is usually a coached session rather than a fight.
          You will typically warm up, drill a technique, and finish with controlled partner work. Ask the gym what a first visit includes and whether you can watch a class before joining.
        </p>
        <p className="mt-3 text-muted">
          Wear athletic clothes you can move in and bring water. Ask whether you need MMA gloves, boxing gloves, shin guards, a mouthguard, or a cup, and whether the gym loans any of that gear.
          Leave jewelry at home. If you have an injury, tell the coach before class.
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">How MMA classes are usually structured</h2>
        <p className="mt-3 text-muted">
          Mixed martial arts combines three skill sets: striking, wrestling, and Brazilian jiu-jitsu. Striking covers punches, kicks, knees, and elbows, often taught as boxing, kickboxing, or Muay Thai.
          Wrestling covers stance, shots, sprawls, and getting back up. BJJ covers guard, passing, sweeps, and submissions on the ground.
        </p>
        <p className="mt-3 text-muted">
          Many gyms run those skills as separate classes, then add MMA or sparring sessions that mix them. Beginner classes usually stay at drilling and light partner work.
          Hard sparring and live grappling are typically reserved for people the coaches know. Read the weekly timetable and ask which sessions are fundamentals.
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">How to pick an MMA gym</h2>
        <ul className="mt-3 space-y-3 text-muted list-disc pl-5">
          <li>Check that the listing includes MMA, then confirm the current timetable with the gym. A gym can also list Muay Thai, kickboxing, BJJ, or wrestling.</li>
          <li>Look for beginner or fundamentals classes if you are new. A fight-team tag means the gym describes a competition team; it does not mean every class is for fighters.</li>
          <li>Use a published free trial or paid intro to check coaching, class size, cleanliness, and whether beginners train safely. Ask what the offer includes.</li>
          <li>Compare published monthly and drop-in prices where they exist. Ask about contract length, cancellation, and extra fees before you sign.</li>
          <li>Pick a gym you can reach on the days you will actually train. Confirm parking, hours, and class times before you visit.</li>
        </ul>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Beginner tips</h2>
        <ul className="mt-3 space-y-3 text-muted list-disc pl-5">
          <li>Start with fundamentals. You do not need to spar on the first day, and a good coach will say so.</li>
          <li>Learn to fall, stand up, and keep your hands up before you chase submissions or combinations.</li>
          <li>Tap early in grappling. Communicate with training partners and match their intensity.</li>
          <li>Keep nails trimmed, shower before class, and wash your gear after. Skin infections spread quickly on mats.</li>
          <li>Give yourself a few weeks. Striking, wrestling, and BJJ each take time, and MMA is the combination of all three.</li>
        </ul>
      </section>

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold">How this MMA list is chosen</h2>
        <ul className="mt-3 space-y-3 text-muted list-disc pl-5">
          <li>{SELECTION_RULE}</li>
          <li>City pages list every live Muay Thai or kickboxing gym in that city. This guide keeps only listings that include MMA, then groups them by state and city. A city page is linked only when that page is indexable.</li>
          <li>The affordable list includes only MMA gyms with a published monthly membership greater than zero, sorted cheapest first. Gyms without a published monthly price stay in the state lists.</li>
        </ul>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Related guides</h2>
        <p className="mt-3 text-muted">
          After you pick a gym, compare published trial offers and membership prices.{" "}
          <Link href="/guides/kickboxing-gyms" className="text-ink underline hover:text-accent">Kickboxing gyms</Link>
          {" · "}
          <Link href="/guides/free-trial-gyms" className="text-ink underline hover:text-accent">Free trial classes</Link>
          {" · "}
          <Link href="/guides/muay-thai-cost" className="text-ink underline hover:text-accent">Muay Thai and kickboxing prices</Link>
          {" · "}
          <Link href="/guides/beginner-muay-thai-gyms" className="text-ink underline hover:text-accent">Beginner-friendly gyms</Link>
          {" · "}
          <Link href="/guides/womens-muay-thai-gyms" className="text-ink underline hover:text-accent">Women&apos;s classes</Link>
          {" · "}
          <Link href="/guides/delaware-county-pa-gyms" className="text-ink underline hover:text-accent">Delaware County gyms</Link>
          {" · "}
          <Link href="/guides" className="text-ink underline hover:text-accent">All guides</Link>
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Methodology and accuracy</h2>
        <p className="mt-3 text-muted">
          Every figure on this page is computed live from public listings in the {SITE.name} directory.
          A gym is counted as an MMA gym only when MMA is one of its listed styles. Listings without MMA stay in the directory total and are left off the MMA lists.
          Beginner-friendly, fight team, kids, and women&apos;s counts use tags on those MMA listings. Free trials are published $0 intros. Paid intros are published trial amounts above $0.
          Monthly and drop-in medians include only amounts greater than zero among gyms that list MMA. Sample listings are never included.
          City-page links appear only when that city page is indexable.
        </p>
        <p className="mt-3 text-muted">
          Directory pages refresh about once an hour. Confirm current classes, trial availability, and membership terms with the gym before visiting.
        </p>
      </section>

      {!unavailable && guide.gyms > 0 && faqs.length > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Questions about MMA gyms</h2>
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
          If your MMA classes or trial offer are not listed yet,{" "}
          <Link href="/claim" className="text-ink underline">claim the gym and publish them</Link>
          {" · "}
          <Link href="/for-gyms" className="text-ink underline">Featured listings</Link>
        </p>
      </section>
    </div>
  );
}
