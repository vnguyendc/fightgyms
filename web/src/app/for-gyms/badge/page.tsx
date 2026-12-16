import type { Metadata } from "next";
import Link from "next/link";
import CopyButton from "@/components/CopyButton";
import { BADGE_BRAND, BADGE_DARK_PATH, BADGE_HEIGHT, BADGE_PATH, BADGE_WIDTH, badgeSlug, badgeSnippet } from "@/lib/badge";
import { getGymCard } from "@/lib/data";
import { SITE, pageMetadata } from "@/lib/site";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const DESCRIPTION = `A free "Listed on ${BADGE_BRAND}" badge for any gym listed on ${SITE.name}. Copy the HTML into your website footer and it links to your gym's page.`;

async function gymFor(searchParams: Props["searchParams"]) {
  const params = await searchParams;
  const requested = params.gym !== undefined;
  const slug = badgeSlug(params.gym);
  const gym = slug ? await getGymCard(slug).catch(() => null) : null;
  return { requested, gym: gym ? { slug: gym.slug, name: gym.name } : null };
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const requested = Object.keys(await searchParams).length > 0;
  // canonical stays /for-gyms/badge; a prefilled copy for one gym is not indexed.
  return pageMetadata("/for-gyms/badge", `${BADGE_BRAND} badge for your gym website`, DESCRIPTION, true, !requested);
}

function SnippetBlock({ label, snippet, id }: { label: string; snippet: string; id: string }) {
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">{label}</label>
        <CopyButton text={snippet} />
      </div>
      <textarea id={id} readOnly value={snippet} rows={3} spellCheck={false}
        className="mt-2 w-full rounded-md border border-line bg-panel p-3 font-mono text-xs text-ink" />
    </div>
  );
}

export default async function BadgePage({ searchParams }: Props) {
  const { requested, gym } = await gymFor(searchParams);
  const light = badgeSnippet(gym);
  const dark = badgeSnippet(gym, true);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm text-muted"><Link href="/for-gyms" className="underline">For gym owners</Link></p>
      <h1 className="mt-2 text-3xl md:text-4xl font-semibold tracking-tight">A free badge for your gym’s website</h1>
      <p className="mt-4 text-muted">
        Any gym listed on {SITE.name} can add a small “Listed on {BADGE_BRAND}” badge to its own website. It is free, there is nothing to sign up for, and you do not need to claim the gym first. Most gyms put it in the site footer.
      </p>
      <p className="mt-3 text-muted">
        The badge links to your gym’s page here, so people who see it can check your listed details, location and classes.
      </p>

      <h2 className="mt-10 text-xl font-semibold">Preview</h2>
      <div className="mt-4 flex flex-wrap gap-4">
        <div className="rounded-lg bg-white p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- the exact static file gyms will embed */}
          <img src={BADGE_PATH} width={BADGE_WIDTH} height={BADGE_HEIGHT} alt={`Listed on ${BADGE_BRAND} badge, light version`} />
        </div>
        <div className="rounded-lg border border-line bg-bg p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- the exact static file gyms will embed */}
          <img src={BADGE_DARK_PATH} width={BADGE_WIDTH} height={BADGE_HEIGHT} alt={`Listed on ${BADGE_BRAND} badge, dark version`} />
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold">{gym ? `Code for ${gym.name}` : "Copy the code"}</h2>
      {gym ? (
        <p className="mt-3 text-muted">This code links to <Link href={`/gym/${gym.slug}`} className="underline">{gym.name}’s page</Link>. Paste it into your website’s footer or any page, wherever you can add HTML.</p>
      ) : (
        <p className="mt-3 text-muted">
          {requested ? "We could not find that gym in the directory, so this code links to the homepage. " : "This general code links to the homepage. "}
          To link straight to your gym’s page, open your gym on {SITE.name} and follow the badge link in the owner box, or <Link href="/search" className="underline">find your gym</Link> and replace the address in the code with your gym’s page address.
        </p>
      )}
      <SnippetBlock id="badge-light" label="Light badge (for light backgrounds)" snippet={light} />
      <SnippetBlock id="badge-dark" label="Dark badge (for dark backgrounds)" snippet={dark} />

      <h2 className="mt-10 text-xl font-semibold">Good to know</h2>
      <ul className="mt-3 space-y-2 text-muted list-disc pl-5">
        <li>The badge is a small image file served from {SITE.name}. Please keep the link and the image as they are.</li>
        <li>It does not change your position in our listings, and it is not a Featured listing.</li>
        <li>It is not an endorsement or a review of the gym.</li>
        <li>If your gym closes or leaves the directory, just remove the code from your site.</li>
      </ul>
      <p className="mt-6 text-sm text-muted">
        Not listed yet? <Link href="/claim" className="underline">Sign in to add your gym</Link>.
      </p>
    </div>
  );
}
