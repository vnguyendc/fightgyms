import { SITE } from "./site";

/** The badge artwork always says FindFightGyms, whatever SITE.name is set to. */
export const BADGE_BRAND = "FindFightGyms";
export const BADGE_PATH = "/badge/listed.svg";
export const BADGE_DARK_PATH = "/badge/listed-dark.svg";
export const BADGE_WIDTH = 180;
export const BADGE_HEIGHT = 48;

/** A slug from the query string is looked up only if it looks like one. */
export function badgeSlug(value: string | string[] | undefined): string | null {
  const slug = Array.isArray(value) ? value[0] : value;
  return slug && /^[a-z0-9][a-z0-9-]{0,159}$/.test(slug) ? slug : null;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Copy-paste HTML: a plain followed link to the gym's page (or the homepage) wrapping the badge image. */
export function badgeSnippet(gym: { slug: string; name: string } | null, dark = false, origin = SITE.url): string {
  const href = gym ? `${origin}/gym/${encodeURIComponent(gym.slug)}` : `${origin}/`;
  const alt = gym ? `${gym.name} on ${BADGE_BRAND}` : `Listed on ${BADGE_BRAND}`;
  const src = `${origin}${dark ? BADGE_DARK_PATH : BADGE_PATH}`;
  return `<a href="${escapeAttr(href)}"><img src="${escapeAttr(src)}" width="${BADGE_WIDTH}" height="${BADGE_HEIGHT}" alt="${escapeAttr(alt)}"></a>`;
}
