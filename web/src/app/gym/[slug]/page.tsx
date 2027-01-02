import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, FighterBadge } from "@/components/GymCard";
import { GymPhoto } from "@/components/GymPhoto";
import { GetFeaturedButton } from "@/components/GetFeatured";
import OutboundLink from "@/components/OutboundLink";
import { getAllGyms, getGym, getPlace, getPlaces } from "@/lib/data";
import { DOW, cleanPriceNote, fmtTime, fullAddress, miles, money, photoUrl, scheduleParts, stateName } from "@/lib/format";
import { checkoutConfig } from "@/lib/featured";
import { featuredToday, isFeatured, nearbyGymsForPage } from "@/lib/geo";
import { gymJsonLd, PRICE_LABEL } from "@/lib/gym-jsonld";
import { isDelawareCountyGym } from "@/lib/delaware-county-guide";
import { isMma } from "@/lib/mma-guide";
import { gymStatePriceLines } from "@/lib/pricing-stats";
import { featuredPriceLabel } from "@/lib/stripe";
import { SITE, breadcrumbJsonLd, cityPath, distinctStyleListing, gymBreadcrumbTrail, isStateHub, jsonLd as serializeJsonLd, gymIndexable, pageMetadata, runtimePolicy, safeExternalUrl, statePath } from "@/lib/site";
import { LIVE_STYLES, SOCIAL_LABEL, STYLE_LABEL, TAG_LABEL, type Price } from "@/lib/types";

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const gyms = await getAllGyms();
  return gyms.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/gym/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const g = await getGym(slug);
  if (!g) notFound();
  const location = [g.city, g.state].filter(Boolean).join(", ");
  const disciplines = g.styles.filter(s => LIVE_STYLES.includes(s)).map(s => STYLE_LABEL[s]).join(" and ");
  const meta = pageMetadata(`/gym/${g.slug}`, `${g.name}${location ? ` — ${location}` : ""}`,
    `${g.name}${location ? ` in ${location}` : ""}. Listed disciplines: ${disciplines}. View available gym details and confirm current classes and prices directly with the gym.`, !g.is_sample, gymIndexable(g));
  const photo = g.photos[0];
  if (!photo) return meta;
  const image = { url: new URL(photoUrl(photo.storage_path), SITE.url).href, width: photo.width ?? undefined, height: photo.height ?? undefined, alt: photo.alt ?? g.name };
  return { ...meta, openGraph: { ...meta.openGraph, images: [image] } };
}

const VERIFIED_LABEL: Record<string, string> = {
  manual: "manually checked",
  phone: "verified by phone",
  gym_claim: "owner-supplied",
  website: "from gym website",
  user_report: "reported by a member",
};

export default async function GymPage({ params }: PageProps<"/gym/[slug]">) {
  const { slug } = await params;
  const g = await getGym(slug);
  if (!g) notFound();

  const [place, all, places] = await Promise.all([g.place_slug ? getPlace(g.place_slug) : null, getAllGyms(), getPlaces()]);
  const cityHref = place ? cityPath(place) : "/gyms";
  const crumbs = gymBreadcrumbTrail(g, place, places);
  const hubState = place?.state ?? g.state;
  const stateHub = !!hubState && isStateHub(places, hubState);
  const website = safeExternalUrl(g.website);
  const live = runtimePolicy().mode === "live";
  const socials = g.socials.flatMap((s) => { const href = safeExternalUrl(s.url); return href ? [{ ...s, href }] : []; });
  const sameAs = [website, ...socials.map((s) => s.href)].filter((u): u is string => !!u);
  // Untimed rows (stored as midnight) are listed by name, never printed as "12am" on a made-up day.
  const { byDay, untimed } = scheduleParts(g.classes);
  const lastVerified = g.prices.map((p) => p.verified_at).filter(Boolean).sort().at(-1);
  const order: Price["kind"][] = ["drop_in", "trial", "class_pack", "monthly", "fighter", "private"];
  const prices = [...g.prices].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  // What a first-time visitor asks first: to try, to drop in, to join.
  const headline = (["trial", "drop_in", "monthly"] as const).flatMap((k) => prices.filter((p) => p.kind === k && p.amount_cents != null));
  const trial = g.trial_cents ?? headline.find((p) => p.kind === "trial")?.amount_cents ?? null;
  const fromWebsite = g.prices.some((p) => p.verified_by === "website") || g.photos.some((p) => p.credit === "website");
  const trust = [fromWebsite ? "Listed from the gym\u2019s website" : null, lastVerified ? `prices last verified ${lastVerified}` : null].filter(Boolean).join(" · ");
  const nearby = nearbyGymsForPage(g, all);
  const cityName = g.city ?? place?.city;
  const nearbyCrossCity = nearby.some((row) => !row.sameCity);
  const nearbyHeading = nearbyCrossCity
    ? (cityName ? `Nearby gyms near ${cityName}` : "Nearby gyms")
    : (cityName ? `Nearby gyms in ${cityName}` : "Nearby gyms");
  const statePriceLines = gymStatePriceLines(g, all, places);
  const featuredNow = isFeatured(g, featuredToday());
  const checkout = live && !g.is_sample && !featuredNow && !!checkoutConfig();
  const priceLabel = checkout ? await featuredPriceLabel() : null;
  const jsonLd = gymJsonLd(g, { siteUrl: SITE.url, sameAs, trial });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbJsonLd(crumbs)) }} />
      <nav className="text-sm text-muted mb-4">
        <Link href="/gyms" className="hover:text-ink">Gyms</Link>
        {stateHub && hubState && (
          <>
            {" / "}
            <Link href={statePath(hubState)} className="hover:text-ink">{stateName(hubState)}</Link>
          </>
        )}
        {" / "}
        <Link href={cityHref} className="hover:text-ink">{g.city}, {g.state}</Link> / {g.name}
      </nav>

      {g.is_sample && (
        <div className="mb-4 rounded-md border border-gold/50 bg-gold/10 px-3 py-2 text-sm text-gold">
          Sample listing — fictional gym used for development.
        </div>
      )}

      {g.photos.length > 0 && (
        <div className="mb-8">
          <div className="relative h-56 sm:h-72 lg:h-[420px] overflow-hidden rounded-xl border border-line bg-panel">
            <GymPhoto path={g.photos[0].storage_path} alt={g.photos[0].alt ?? g.name} sizes="(min-width: 1152px) 1152px, 100vw" priority />
          </div>
          {g.photos.length > 1 && (
            <div className="mt-2 grid grid-cols-5 gap-2">
              {g.photos.slice(1, 6).map((p) => (
                <div key={p.storage_path} className="relative aspect-video overflow-hidden rounded-md border border-line bg-panel">
                  <GymPhoto path={p.storage_path} alt={p.alt ?? g.name} sizes="(min-width: 1152px) 220px, 20vw" />
                </div>
              ))}
            </div>
          )}
          <p className="mt-1.5 text-xs text-muted">
            {g.photos.some((p) => p.credit === "gym_claim") ? "Photos provided by the gym." : "Photos from the gym\u2019s website."}
          </p>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
            {g.name}
            {g.claimed && <span className="ml-3 text-accent text-base align-middle">✓ claimed</span>}
          </h1>
          <p className="mt-2 text-muted">{fullAddress(g)}</p>
          {trust && <p className="mt-1 text-xs text-muted">{trust}</p>}
          {(g.owner_updated_at || g.prices.some(p => p.verified_by === "gym_claim")) && <p className="mt-2 text-xs text-muted">This listing includes owner-supplied facts. They are not independently checked. Confirm current details with the gym.</p>}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {featuredNow && <Badge tone="gold">Featured</Badge>}
            {g.styles.map((s) => <Badge key={s} tone="accent">{STYLE_LABEL[s] ?? s}</Badge>)}
            <FighterBadge active={g.active_fighters} pro={g.pro_fighters} />
            {g.tags.map((t) => <Badge key={t}>{TAG_LABEL[t] ?? t}</Badge>)}
            {g.affiliation && <Badge tone="gold">{g.affiliation} affiliate</Badge>}
          </div>
          {g.description && <p className="mt-5 max-w-2xl text-ink/90">{g.description}</p>}

          {/* prices */}
          <section className="mt-10">
            <div className="flex items-baseline justify-between">
              <h2 className="text-xl font-semibold">Prices</h2>
              {lastVerified && <span className="text-xs text-muted">last verified {lastVerified}</span>}
            </div>
            {g.prices.length === 0 ? (
              <p className="mt-2 text-muted text-sm">No prices listed yet. Contact the gym for current rates.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {prices.map((p) => (
                    <tr key={p.kind} className="border-t border-line">
                      <td className="py-2.5 pr-3">{PRICE_LABEL[p.kind]}</td>
                      <td className="py-2.5 pr-3 font-mono text-base">{money(p.amount_cents)}</td>
                      <td className="py-2.5 pr-3 text-muted">
                        {p.contract_months ? `${p.contract_months}-mo contract` : p.contract_months === 0 ? "month to month" : ""}
                        {p.free_trial ? " · free trial" : ""}
                        {cleanPriceNote(p.notes) ? ` · ${cleanPriceNote(p.notes)}` : ""}
                      </td>
                      <td className="py-2.5 text-right text-xs text-muted whitespace-nowrap">{VERIFIED_LABEL[p.verified_by ?? ""] ?? ""}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {statePriceLines.map((line) => (
              <p key={line.kind} className="mt-2 text-xs text-muted">
                {line.text}{" "}
                <Link href="/guides/muay-thai-cost" className="underline hover:text-ink">Compare published prices</Link>
              </p>
            ))}
          </section>

          {/* schedule */}
          <section className="mt-10">
            <h2 className="text-xl font-semibold">Class schedule</h2>
            {g.classes.length === 0 ? (
              <p className="mt-2 text-muted text-sm">No schedule yet. {website && <OutboundLink href={website} slug={g.slug} type="website" external className="underline">Check the gym&apos;s site.</OutboundLink>}</p>
            ) : (
              <>
              {byDay.size > 0 && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3, 4, 5, 6, 0].filter((d) => byDay.has(d)).map((d) => (
                  <div key={d} className="rounded-lg border border-line p-3">
                    <div className="font-mono text-xs text-muted mb-2">{DOW[d]}</div>
                    <ul className="space-y-1.5 text-sm">
                      {byDay.get(d)!.map((c, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="font-mono text-muted w-16 shrink-0">{fmtTime(c.start_time)}</span>
                          <span>
                            {c.name}
                            {c.level && c.level !== "all" && <span className="ml-1.5 text-xs text-accent">{c.level}</span>}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              )}
              {untimed.length > 0 && (
                <div className="mt-3">
                  {byDay.size > 0 && <h3 className="text-sm font-medium">More classes</h3>}
                  <ul className="mt-2 flex flex-wrap gap-1.5 text-sm">
                    {untimed.map((name) => <li key={name} className="rounded-md border border-line px-2 py-1">{name}</li>)}
                  </ul>
                  <p className="mt-2 text-xs text-muted">Class times are not listed here. {website ? <OutboundLink href={website} slug={g.slug} type="website" external className="underline">Check the gym&apos;s schedule.</OutboundLink> : "Check the gym\u2019s schedule."}</p>
                </div>
              )}
              </>
            )}
          </section>

          {/* coaches */}
          {g.coaches.length > 0 && (
            <section className="mt-10">
              <h2 className="text-xl font-semibold">Coaches</h2>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {g.coaches.map((c) => (
                  <li key={c.slug} className="rounded-lg border border-line p-3 text-sm">
                    <div className="font-medium">
                      {c.name}
                      {c.is_thai && <span className="ml-2 text-xs text-gold">🇹🇭 Thai</span>}
                    </div>
                    {c.pro_record && <div className="font-mono text-xs text-muted mt-0.5">{c.pro_record}</div>}
                    {c.lineage && <div className="text-muted mt-1">{c.lineage}</div>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* fighters */}
          {g.fighters.length > 0 && (
            <section className="mt-10">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-semibold">Fight team</h2>
                <span className="text-xs text-muted">listed records; coverage may be incomplete</span>
              </div>
              <table className="mt-3 w-full text-sm">
                <thead className="text-xs text-muted">
                  <tr><th className="text-left font-normal py-1">Fighter</th><th className="text-left font-normal">Discipline</th><th className="text-left font-normal">Level</th><th className="text-left font-normal">Weight</th><th className="text-left font-normal">Record</th><th className="text-left font-normal">Last bout</th></tr>
                </thead>
                <tbody>
                  {g.fighters.map((f) => (
                    <tr key={f.slug} className="border-t border-line">
                      <td className="py-2">{f.name}</td>
                      <td className="py-2 text-muted">{f.discipline ? STYLE_LABEL[f.discipline as keyof typeof STYLE_LABEL] ?? f.discipline : ""}</td>
                      <td className="py-2 text-muted">{f.level}</td>
                      <td className="py-2 text-muted">{f.weight_class}</td>
                      <td className="py-2 font-mono">{f.record_w}-{f.record_l}{f.record_d ? `-${f.record_d}` : ""}</td>
                      <td className="py-2 text-muted">{f.last_bout}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>

        {/* sidebar */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-line bg-panel p-4 text-sm">
            <div className="text-xs text-muted">What it costs</div>
            {headline.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {headline.map((p) => (
                  <li key={p.kind} className="flex items-baseline justify-between gap-3">
                    <span>{PRICE_LABEL[p.kind]}<span className="block text-xs text-muted">{VERIFIED_LABEL[p.verified_by ?? ""] ?? ""}</span></span>
                    <span className="font-mono text-lg">{money(p.amount_cents)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-muted">No prices listed yet. Contact the gym for current rates.</p>
            )}
            <div className="mt-4 space-y-1.5">
              {website && <OutboundLink href={website} slug={g.slug} type="website" external className="block underline hover:text-accent">Website ↗</OutboundLink>}
              {socials.map((s) => (
                <OutboundLink key={`${s.platform}:${s.href}`} href={s.href} slug={g.slug} type={s.platform} external className="block underline hover:text-accent">
                  {`${SOCIAL_LABEL[s.platform]}${s.handle ? ` @${s.handle}` : ""} ↗`}
                </OutboundLink>
              ))}
              {g.phone && <OutboundLink href={`tel:${g.phone}`} slug={g.slug} type="phone" className="block underline hover:text-accent">{g.phone}</OutboundLink>}
              {g.address && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(g) ?? g.address)}`} rel="nofollow noopener" target="_blank" className="block underline hover:text-accent">Directions ↗</a>}
            </div>
            {g.founded_year && <div className="mt-4 text-xs text-muted">Est. {g.founded_year}</div>}
          </div>
          {live && (
            <div className="rounded-xl border border-line p-4 text-sm">
              <div className="font-medium">{g.claimed ? "Claimed by the gym" : "Is this your gym?"}</div>
              <p className="text-muted mt-1">{g.claimed ? "Staff can sign in to keep this listing current." : "Claim it free. After manual verification, you can edit listing details and publish owner-supplied prices."}</p>
              <Link href={`/claim?gym=${g.slug}`} className="mt-3 inline-block underline">{g.claimed ? "Staff? Sign in →" : "Claim this gym →"}</Link>
            </div>
          )}
          <div className="rounded-xl border border-line p-4 text-sm">
            <div className="font-medium">For gym owners</div>
            {checkout ? (
              <>
                <p className="text-muted mt-1">Pin this gym at the top of its city pages with a Featured badge{priceLabel ? `, ${priceLabel}` : ""}. Paid through Stripe, cancel any time.</p>
                <GetFeaturedButton slug={g.slug} className="mt-3" />
                <Link href="/for-gyms" className="mt-2 inline-block text-xs underline">What it includes</Link>
              </>
            ) : (
              <>
                <p className="text-muted mt-1">A founding featured listing stays at the top of this city for a year and shows a Featured badge. $149.</p>
                <Link href="/for-gyms" className="mt-3 inline-block underline">See what it includes →</Link>
              </>
            )}
            <p className="mt-3 border-t border-line pt-3 text-xs text-muted">
              Own this gym? <Link href={`/for-gyms/badge?gym=${g.slug}`} className="underline">Add a free FindFightGyms badge to your website</Link>
            </p>
          </div>
          {place && (
            <div className="rounded-xl border border-line p-4 text-sm">
              <Link href={cityHref} className="block underline">All gyms in {place.city}</Link>
              {g.styles.filter((s) => LIVE_STYLES.includes(s)).map((s) => (
                <Link key={s} href={distinctStyleListing(all.filter((x) => x.place_slug === place.slug), s) ? cityPath(place, s) : cityPath(place)} className="mt-2 block underline">{STYLE_LABEL[s]} in {place.city}</Link>
              ))}
            </div>
          )}
          <div className="rounded-xl border border-line p-4 text-sm">
            <div className="font-medium">Guides</div>
            <Link href="/guides/kickboxing-gyms" className="mt-2 block underline">Kickboxing gyms</Link>
            {isMma(g) && (
              <Link href="/guides/mma-gyms" className="mt-2 block underline">MMA gyms</Link>
            )}
            {isDelawareCountyGym(g, places) && (
              <Link href="/guides/delaware-county-pa-gyms" className="mt-2 block underline">Delaware County gyms</Link>
            )}
            <Link href="/guides/muay-thai-cost" className="mt-2 block underline">
              {g.state ? `Compare ${stateName(g.state)} & regional prices` : "Muay Thai & kickboxing pricing"}
            </Link>
            <Link href="/guides/free-trial-gyms" className="mt-2 block underline">Free trial & paid intro gyms</Link>
            <Link href="/guides/beginner-muay-thai-gyms" className="mt-2 block underline">Beginner-friendly gyms</Link>
            <Link href="/guides/womens-muay-thai-gyms" className="mt-2 block underline">Women&apos;s classes</Link>
            <Link href="/guides" className="mt-2 block underline">All guides</Link>
          </div>
        </aside>
      </div>
      {nearby.length > 0 && (
        <section className="mt-12 max-w-3xl">
          <h2 className="text-xl font-semibold">{nearbyHeading}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {nearby.map(({ gym: n, distanceMi, sameCity }) => (
              <li key={n.slug} className="flex justify-between gap-3">
                <Link href={`/gym/${n.slug}`} className="underline hover:text-accent">{n.name}</Link>
                {distanceMi != null && (
                  <span className="text-muted whitespace-nowrap">
                    {!sameCity && n.city && n.state ? `${n.city}, ${n.state} · ${miles(distanceMi)}` : miles(distanceMi)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
