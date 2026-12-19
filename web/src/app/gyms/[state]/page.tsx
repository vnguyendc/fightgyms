import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import StatePage from "@/components/StatePage";
import { getAllGyms, getPlaces } from "@/lib/data";
import { cityPath, isStateHub, listingIndexable, pageMetadata, parseStateSlug, statePath } from "@/lib/site";
import { gymsInState, placesInState, stateListingDescription } from "@/lib/states";
import { stateName } from "@/lib/format";

export const revalidate = 3600;
export const dynamicParams = true;

async function stateListing(slug: string) {
  const state = parseStateSlug(slug);
  if (!state) notFound();
  const [places, gyms] = await Promise.all([getPlaces(), getAllGyms()]);
  const localPlaces = placesInState(places, state);
  if (!localPlaces.length) notFound();
  if (!isStateHub(localPlaces, state)) permanentRedirect(cityPath(localPlaces[0]));
  const localGyms = gymsInState(gyms, localPlaces, state);
  if (!localGyms.length) notFound();
  return { state, places: localPlaces, gyms: localGyms };
}

export async function generateStaticParams() {
  const places = await getPlaces();
  return [...new Set(places.map((p) => p.state))]
    .filter((state) => isStateHub(places, state))
    .map((state) => ({ state: state.toLowerCase() }));
}

export async function generateMetadata({ params }: PageProps<"/gyms/[state]">): Promise<Metadata> {
  const { state } = await params;
  const listing = await stateListing(state);
  return pageMetadata(
    statePath(listing.state),
    `Muay Thai & Kickboxing Gyms in ${stateName(listing.state)}`,
    stateListingDescription(listing.state, listing.places, listing.gyms),
    true,
    listingIndexable(listing.gyms),
  );
}

export default async function Page({ params }: PageProps<"/gyms/[state]">) {
  const { state } = await params;
  const listing = await stateListing(state);
  return <StatePage state={listing.state} places={listing.places} gyms={listing.gyms} />;
}
