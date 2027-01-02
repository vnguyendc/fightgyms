import Link from "next/link";
import DirectoryState from "@/components/DirectoryState";
import { getAllGyms, getPlaces } from "@/lib/data";
import { miles, money } from "@/lib/format";
import {
  GUIDE_PATH,
  GUIDE_TITLE,
  SELECTION_RULE,
  delawareCountyFaqs,
  delawareCountyGuide,
  delawareCountyGuideDescription,
  delawareCountyIntro,
  type DelcoGymRow,
} from "@/lib/delaware-county-guide";
import { SITE, breadcrumbJsonLd, jsonLd as serializeJsonLd, pageMetadata, runtimePolicy } from "@/lib/site";

export const revalidate = 3600;

export async function generateMetadata() {
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = delawareCountyGuide(gyms, places);
  return pageMetadata(GUIDE_PATH, GUIDE_TITLE, delawareCountyGuideDescription(guide), guide.gyms > 0);
}

function trialLabel(row: DelcoGymRow): string | null {
  if (row.trialCents == null) return null;
  return row.trialCents === 0 ? "Free trial" : `${money(row.trialCents)} intro`;
}

function GymDelcoList({ rows }: { rows: DelcoGymRow[] }) {
  if (!rows.length) return <p className="mt-2 text-sm text-muted">None listed.</p>;
  return (
    <ul className="mt-3 space-y-2 text-sm">
      {rows.map((row) => {
        const trial = trialLabel(row);
        return (
          <li key={row.gym.slug}>
            <Link href={`/gym/${row.gym.slug}`} className="hover:text-accent">{row.gym.name}</Link>
            {row.cityHref ? (
              <>
                {" · "}
                <Link href={row.cityHref} className="text-muted hover:text-ink">{row.cityName}, PA</Link>
              </>
            ) : (
              <span className="text-muted"> · {row.cityName}, PA</span>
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

export default async function DelawareCountyGymsGuide() {
  const unavailable = runtimePolicy().mode === "unavailable";
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const guide = delawareCountyGuide(gyms, places);
  const faqs = delawareCountyFaqs(guide);
  const description = delawareCountyGuideDescription(guide);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: "Delaware County gyms", path: GUIDE_PATH },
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
    numberOfItems: guide.delcoGyms.length,
    itemListElement: guide.delcoGyms.map((row, i) => ({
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
      {!unavailable && guide.gyms > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(itemList) }} />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(trail)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/" className="hover:text-ink">Home</Link>
        {" / "}
        <Link href="/guides" className="hover:text-ink">Guides</Link>
        {" / "}
        Delaware County gyms
      </nav>
      <p className="text-accent font-mono text-sm mb-3">guides · delaware county</p>
      <h1 className="text-3xl md:text-4xl font-semibold tracking-tight max-w-3xl">{GUIDE_TITLE}</h1>
      <p className="mt-4 text-muted max-w-3xl">
        {delawareCountyIntro(guide)} {SELECTION_RULE}
      </p>

      {unavailable && <DirectoryState />}

      {!unavailable && guide.gyms === 0 && (
        <p className="mt-8 text-muted">No public Delaware County gym listings are available to summarize yet.</p>
      )}

      {!unavailable && guide.gyms > 0 && (
        <>
          <section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Delaware County summary">
            <div className="rounded-xl border border-line p-4">
              <p className="text-sm text-muted">Listed Delco gyms</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{guide.gyms}</p>
              <p className="mt-1 text-xs text-muted">{guide.townCount} town{guide.townCount === 1 ? "" : "s"}</p>
            </div>
            <div className="rounded-xl border border-line p-4">
              <p className="text-sm text-muted">List Muay Thai</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{guide.muayThaiCount}</p>
              <p className="mt-1 text-xs text-muted">{guide.kickboxingCount} list kickboxing</p>
            </div>
            <div className="rounded-xl border border-line p-4">
              <p className="text-sm text-muted">List BJJ or MMA</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{guide.bjjOrMmaCount}</p>
              <p className="mt-1 text-xs text-muted">{guide.bjjCount} BJJ · {guide.mmaCount} MMA</p>
            </div>
            <div className="rounded-xl border border-line p-4">
              <p className="text-sm text-muted">Beginner-friendly</p>
              <p className="mt-1 text-2xl font-semibold tracking-tight">{guide.beginnerCount}</p>
              <p className="mt-1 text-xs text-muted">{guide.fightTeamCount} fight team · {guide.pricedCount} with a listed price</p>
            </div>
          </section>

          {guide.towns.map((town) => (
            <section key={town.slug} id={town.jumpId} className="mt-12 max-w-3xl" aria-labelledby={`${town.jumpId}-heading`}>
              <h2 id={`${town.jumpId}-heading`} className="text-xl font-semibold">
                {town.href ? <Link href={town.href} className="hover:text-accent">{town.city}, PA</Link> : `${town.city}, PA`}
                <span className="text-muted font-normal"> · {town.gyms.length}</span>
              </h2>
              {!town.href && (
                <p className="mt-1 text-sm text-muted">The {town.city} town page is listed in the directory and is not an indexable landing page.</p>
              )}
              <GymDelcoList rows={town.gyms} />
            </section>
          ))}
        </>
      )}

      <section className="mt-14 max-w-3xl">
        <h2 className="text-xl font-semibold">Nearby towns we cover</h2>
        <p className="mt-3 text-muted">
          Searchers often look for a gym in Drexel Hill, Clifton Heights, Prospect Park, or Morton. This list uses the listed Delaware County gyms, and it says so plainly when a town has no listing.
        </p>
        <ul className="mt-3 space-y-3 text-muted list-disc pl-5">
          {guide.nearbyTowns.map((row) => (
            <li key={row.city}>
              {row.listedHere ? (
                <>
                  {row.city} has {row.townGyms.length} listed gym{row.townGyms.length === 1 ? "" : "s"}:{" "}
                  {row.townGyms.map((gym, i) => (
                    <span key={gym.gym.slug}>
                      <Link href={`/gym/${gym.gym.slug}`} className="text-ink underline hover:text-accent">{gym.gym.name}</Link>
                      {i < row.townGyms.length - 1 ? ", " : "."}
                    </span>
                  ))}
                </>
              ) : row.nearest.length ? (
                <>
                  No gym is listed in {row.city}. Nearest listed Delaware County {row.nearest.length === 1 ? "gym" : "gyms"}:{" "}
                  {row.nearest.map((gym, i) => (
                    <span key={gym.slug}>
                      <Link href={`/gym/${gym.slug}`} className="text-ink underline hover:text-accent">{gym.name}</Link>
                      {" in "}
                      {gym.city}
                      {gym.distanceMi != null && Number.isFinite(gym.distanceMi) ? ` (about ${miles(gym.distanceMi)})` : ""}
                      {i < row.nearest.length - 1 ? "; " : "."}
                    </span>
                  ))}
                </>
              ) : (
                <>No gym is listed in {row.city}, and no other Delaware County listing is available to point to.</>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">
          Distances are approximate straight-line miles from listing coordinates when both points have them, otherwise from an approximate town center. Confirm the drive with the gym.
        </p>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">How this Delco list is chosen</h2>
        <ul className="mt-3 space-y-3 text-muted list-disc pl-5">
          <li>{SELECTION_RULE}</li>
          <li>Town pages still list the gyms in that city. This guide groups those same listings by Delaware County town and links a town page only when that page is indexable.</li>
          <li>
            Philadelphia gyms are listed separately on{" "}
            <Link href="/gyms/pa/philadelphia" className="text-ink underline hover:text-accent">the Philadelphia city page</Link>
            . Pennsylvania listings as a whole are on{" "}
            <Link href="/gyms/pa" className="text-ink underline hover:text-accent">the Pennsylvania hub</Link>.
          </li>
        </ul>
      </section>

      <section className="mt-10 max-w-3xl">
        <h2 className="text-xl font-semibold">Related guides</h2>
        <p className="mt-3 text-muted">
          After you pick a gym, compare published trial offers and membership prices.{" "}
          <Link href="/guides/kickboxing-gyms" className="text-ink underline hover:text-accent">Kickboxing gyms</Link>
          {" · "}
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
          A gym is counted only when its Pennsylvania city matches a Delaware County municipality or postal town.
          Sample listings are never included. Town-page links appear only when that city page is indexable.
        </p>
        <p className="mt-3 text-muted">
          Directory pages refresh about once an hour. Confirm current classes, trial availability, and membership terms with the gym before visiting.
        </p>
      </section>

      {!unavailable && guide.gyms > 0 && faqs.length > 0 && (
        <section className="mt-14 max-w-3xl">
          <h2 className="text-xl font-semibold">Questions about Delaware County gyms</h2>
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
          If your Delaware County classes or trial offer are not listed yet,{" "}
          <Link href="/claim" className="text-ink underline">claim the gym and publish them</Link>
          {" · "}
          <Link href="/for-gyms" className="text-ink underline">Featured listings</Link>
        </p>
      </section>
    </div>
  );
}
