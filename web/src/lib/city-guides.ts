/** Hand-written neighborhood guides for the largest city pages. Gym slugs that are no longer listed are skipped at render. */
export type GuideArea = { name: string; blurb: string; gyms: string[] };
export type CityGuide = { meta: string; intro: string[]; areas: GuideArea[] };

export const CITY_GUIDES: Record<string, CityGuide> = {
  "brooklyn-ny": {
    meta: "Brooklyn Muay Thai, kickboxing, MMA and BJJ gyms by neighborhood: Williamsburg, Bushwick, Downtown Brooklyn, Park Slope, Bay Ridge and Sheepshead Bay.",
    intro: [
      "Brooklyn's fight gyms cluster in a few pockets rather than spreading evenly across the borough. North Brooklyn (Williamsburg, Greenpoint and Bushwick) has the densest mix of dedicated Muay Thai and MMA rooms, while Downtown Brooklyn and the waterfront by the bridges are easiest to reach from Manhattan.",
      "South Brooklyn is a different scene: Gravesend, Sheepshead Bay, Brighton Beach and Bay Ridge have long-running neighborhood gyms that are a long ride from the north end of the borough. Pick by commute first. Training three times a week only works if the gym is on your way home.",
    ],
    areas: [
      { name: "Williamsburg & Greenpoint", blurb: "Three gyms within a short walk of each other on the north side, from Dobbin Street in Greenpoint down to South 3rd Street.", gyms: ["williamsburg-mma-brooklyn-ny", "kings-combat-williamsburg-brooklyn-ny", "unlimited-martial-arts-academy-of-brooklyn-brooklyn-ny"] },
      { name: "Bushwick & Bed-Stuy", blurb: "Warehouse-district gyms around Ingraham Street, Gardner Avenue, Knickerbocker Avenue and DeKalb Avenue.", gyms: ["diamondheart-brooklyn-ny", "the-dojo-nyc-brooklyn-ny", "striking-101-brooklyn-ny", "chops-chops-mma-brooklyn-ny"] },
      { name: "Downtown Brooklyn, DUMBO & Park Slope", blurb: "The closest Brooklyn options for anyone commuting from Lower Manhattan, including two gyms on the DUMBO and Brooklyn Bridge Park waterfront.", gyms: ["warriors-nation-mma-brooklyn-ny", "gregor-gracie-jiu-jitsu-brooklyn-ny", "brooklyn-martial-arts-brooklyn-ny", "park-slope-muay-thai-brooklyn-ny"] },
      { name: "South Brooklyn: Gravesend, Sheepshead Bay & Bay Ridge", blurb: "Neighborhood gyms along Coney Island Avenue, Ocean Parkway, Sheepshead Bay Road and Third Avenue in Bay Ridge.", gyms: ["lions-fight-brooklyn-ny", "next-generation-muay-thai-brooklyn-ny", "brooklyn-strong-gym-brooklyn-ny", "renzo-gracie-bay-ridge-brooklyn-ny"] },
    ],
  },
  "new-york-ny": {
    meta: "Manhattan Muay Thai, kickboxing, boxing and MMA gyms by neighborhood: Chinatown and the Lower East Side, Union Square, Midtown and the Upper East Side.",
    intro: [
      "Manhattan's listings are concentrated below 40th Street. Chinatown, the Lower East Side and the Financial District hold the biggest cluster of Muay Thai rooms, a second group sits between Union Square and the East Village, and Midtown West has gyms within walking distance of Penn Station.",
      "Above 40th Street the options thin out to a couple of gyms on the Upper East Side and in East Harlem. If you live uptown, it is worth comparing those against a direct subway ride downtown, since many Manhattan gyms run early-morning and lunchtime classes for people training around a work day.",
    ],
    areas: [
      { name: "Chinatown, Lower East Side & Financial District", blurb: "Five gyms between Pell Street, Lafayette Street, Ludlow Street, Delancey Street and Fulton Street.", gyms: ["chinatown-fight-club-new-york-ny", "five-points-academy-new-york-ny", "two-bridges-muay-thai-new-york-ny", "workshop-nyc-new-york-ny", "square-circle-new-york-new-york-ny"] },
      { name: "Union Square & East Village", blurb: "Three gyms within a few blocks of 14th Street, on East 14th, East 12th and First Avenue.", gyms: ["andersons-martial-arts-academy-new-york-ny", "zombie-muay-thai-new-york-ny", "training-zone-nyc-new-york-ny"] },
      { name: "Midtown & Murray Hill", blurb: "Gyms around Penn Station and the Garment District on West 29th, 35th and 36th Streets, plus one on Madison Avenue in Murray Hill.", gyms: ["church-street-boxing-gym-new-york-ny", "evolution-muay-thai-new-york-ny", "hinds-combat-midtown-west-new-york-ny", "ronin-athletics-new-york-ny"] },
      { name: "Upper East Side & East Harlem", blurb: "The uptown options, on East 86th Street and on Third Avenue in East Harlem.", gyms: ["modern-martial-arts-nyc-new-york-ny", "next-evolution-martial-arts-new-york-ny"] },
    ],
  },
  "philadelphia-pa": {
    meta: "Philadelphia Muay Thai, kickboxing, MMA and BJJ gyms by neighborhood: Fishtown, Northern Liberties, Old City, South Philly, Manayunk and Germantown.",
    intro: [
      "Most of Philadelphia's listed fight gyms sit just north and east of Center City, in Northern Liberties, Fishtown, Olde Kensington and the River Wards. That stretch has dedicated Muay Thai rooms alongside jiu-jitsu academies, so it is the place to compare several gyms in one evening.",
      "Outside that cluster, South Philly and Old City each have a couple of options, and Northwest Philadelphia (Manayunk, Germantown and Mount Airy) has its own set of gyms that are far more practical for people living out that way than a drive into the city.",
    ],
    areas: [
      { name: "Northern Liberties, Fishtown & Kensington", blurb: "Gyms on Frankford Avenue, North Front Street, Hamilton Street, North American Street and North Howard Street.", gyms: ["balance-studios-fishtown-philadelphia-pa", "heavy-hitters-thai-boxing-philadelphia-pa", "broad-street-kickboxing-philadelphia-pa", "logic-jiu-jitsu-philadelphia-pa", "burning-spirits-muay-thai-philadelphia-pa"] },
      { name: "Old City & South Philly", blurb: "One gym on South 2nd Street in Old City and two further south, on Alter Street and South Juniper Street.", gyms: ["the-jiu-jitsu-company-philadelphia-pa", "commando-krav-maga-and-diamond-mixed-martial-arts-academy-philadelphia-pa", "juniper-muay-thai-philadelphia-pa"] },
      { name: "Northwest: Manayunk, Germantown & Mount Airy", blurb: "Gyms on Main Street in Manayunk, Wayne Avenue and Germantown Avenue.", gyms: ["philadelphia-striking-academy-philadelphia-pa", "the-garden-mma-philadelphia-pa", "north-star-mixed-martial-arts-philadelphia-pa"] },
      { name: "Bridesburg", blurb: "A river-ward option on Orthodox Street in Northeast Philadelphia.", gyms: ["stay-fly-muay-thai-philadelphia-pa"] },
    ],
  },
  "arlington-va": {
    meta: "Arlington, VA Muay Thai, MMA, BJJ and boxing gyms by area: Ballston and the Wilson Boulevard corridor, Columbia Pike, Shirlington and Potomac Yard.",
    intro: [
      "Arlington's gyms split into two clear groups. North Arlington's are around Ballston, along Wilson Boulevard and Fairfax Drive near the Orange and Silver Metro lines, which makes them easy to reach after work from Rosslyn, Clarendon or downtown DC.",
      "South Arlington's are along Columbia Pike and South Walter Reed Drive, where several gyms share a few blocks, with another in Shirlington and a boxing studio at Potomac Yard on the Alexandria line. Families should note the separate youth location listed below.",
    ],
    areas: [
      { name: "Ballston & Wilson Boulevard", blurb: "Three gyms within a few blocks of each other on North Quincy Street, Wilson Boulevard and Fairfax Drive.", gyms: ["district-martial-arts-mma-gym-arlington-va", "leo-dalla-brazilian-jiu-jitsu-arlington-va", "urban-boxing-ballston-arlington-va"] },
      { name: "Columbia Pike & Shirlington", blurb: "Gyms on Columbia Pike, South Walter Reed Drive and South Edgewood Street, plus one off South Arlington Mill Drive in Shirlington.", gyms: ["pentagon-mixed-martial-arts-muay-thai-bjj-performance-center-arlington-va", "pentagon-mixed-martial-arts-muay-thai-bjj-youth-center-arlington-va", "teddy-s-fitness-boxing-arlington-va", "title-boxing-club-arlington-arlington-va", "kogaion-academy-brazilian-jiu-jitsu-judo-arlington-va"] },
      { name: "Potomac Yard", blurb: "A boxing studio on Potomac Avenue at the southern edge of Arlington.", gyms: ["urban-boxing-potomac-yard-arlington-arlington-va"] },
    ],
  },
  "washington-dc": {
    meta: "Washington, DC Muay Thai, BJJ, MMA and boxing gyms by neighborhood: Foggy Bottom, the U Street area, Capitol Hill, Navy Yard and Northeast DC.",
    intro: [
      "DC's listed fight gyms are spread across the city rather than clustered: one in Foggy Bottom, one off Florida Avenue near U Street, two on the Capitol Hill and Navy Yard side, and one in Northeast DC. BETA Academy runs both a Northwest and a Capitol Hill location, so you can compare a full Muay Thai and jiu-jitsu program at either end of town.",
      "Many people who work in DC also train just across the river. Arlington's Ballston and Columbia Pike gyms are a short Metro or drive away and are worth including in your shortlist. See the nearby cities below.",
    ],
    areas: [
      { name: "Northwest: Foggy Bottom & U Street area", blurb: "A boxing studio on 24th Street NW and a Muay Thai, jiu-jitsu and MMA academy on Florida Avenue NW.", gyms: ["urban-boxing-foggy-bottom-washington-dc", "beta-academy-brazilian-jiu-jitsu-muay-thai-mma-washington-dc"] },
      { name: "Capitol Hill & Navy Yard", blurb: "Gyms on F Street NE and K Street SE, a short walk from the Capitol and the ballpark respectively.", gyms: ["beta-academy-capitol-hill-muay-thai-and-brazilian-jiu-jitsu-washington-dc", "urban-boxing-navy-yard-washington-dc"] },
      { name: "Northeast DC", blurb: "A boxing gym on South Dakota Avenue NE.", gyms: ["strike-studio-dc-boxing-gym-washington-dc"] },
    ],
  },
  "long-island-city-ny": {
    meta: "Long Island City Muay Thai, kickboxing, boxing, MMA and BJJ gyms by area: Court Square and Queensboro Plaza, Dutch Kills and Hunters Point.",
    intro: [
      "Long Island City has five listed fight gyms packed into one zip code, 11101, which makes it one of the easiest places in New York to visit several gyms in a single evening. Most sit within a few blocks of Court Square and Queensboro Plaza, where the 7, E, M, G, N and W trains meet, one stop from Midtown Manhattan.",
      "The rest are a short walk away: one in Dutch Kills on 31st Street and one near the Hunters Point waterfront on 5th Street. If you live in Astoria, Sunnyside or Midtown East, LIC is often a quicker commute than training in Manhattan. See the nearby Queens cities below too.",
    ],
    areas: [
      { name: "Court Square & Queensboro Plaza", blurb: "Three gyms on 41st Avenue, 23rd Street and Queens Boulevard, all close to the Queensboro Plaza and Court Square stations.", gyms: ["long-island-mma-long-island-city-ny", "hinds-combat-sports-long-island-city-ny", "supreme-team-boxing-long-island-city-ny"] },
      { name: "Dutch Kills", blurb: "A dedicated Muay Thai gym on the second floor of a building on 31st Street.", gyms: ["raktan-muay-thai-long-island-city-ny"] },
      { name: "Hunters Point", blurb: "A kickboxing and jiu-jitsu gym on 5th Street, near the East River waterfront.", gyms: ["pack-house-kickboxing-bjj-fitness-long-island-city-ny"] },
    ],
  },
  "columbia-md": {
    meta: "Columbia, MD Muay Thai, BJJ, MMA and boxing gyms by area: Red Branch Road, east Columbia off Guilford and Berger Road, and Downtown Columbia.",
    intro: [
      "Columbia's five listed gyms are in three pockets, all inside Howard County and within a short drive of Route 29 or I-95. Two are neighbors on Red Branch Road, a light-industrial strip where jiu-jitsu, MMA and boxing share the same few blocks.",
      "East Columbia has two more on Guilford Road and Berger Road, convenient for anyone coming from Jessup, Savage or the I-95 corridor. A boxing studio in Downtown Columbia rounds out the list. Laurel, Elkridge and Ellicott City are close enough to add to a shortlist. See the nearby cities below.",
    ],
    areas: [
      { name: "Red Branch Road", blurb: "Two gyms a few doors apart on Red Branch Road: an MMA and jiu-jitsu academy and a boxing and fitness gym.", gyms: ["ground-control-mma-columbia-columbia-md", "elite-boxing-fitness-columbia-md"] },
      { name: "East Columbia: Guilford Road & Berger Road", blurb: "A Thai boxing gym on Guilford Road and a Gracie Jiu-Jitsu and Muay Thai academy on Berger Road.", gyms: ["maryland-thai-boxing-columbia-md", "rising-tide-academy-columbia-gracie-jiu-jitsu-muay-thai-columbia-md"] },
      { name: "Downtown Columbia", blurb: "A boxing studio on Twin Rivers Road.", gyms: ["title-boxing-club-columbia-m-flats-columbia-md"] },
    ],
  },
  "rockville-md": {
    meta: "Rockville, MD MMA, Brazilian Jiu-Jitsu, Muay Thai and boxing gyms by area: south Rockville near Randolph Road, and Traville off Shady Grove Road.",
    intro: [
      "Three of Rockville's four listed gyms are in the 20852 zip code in south Rockville, on Randolph Road, Wyaconda Road and Rock Creek Mill Road. That puts them within a short drive of North Bethesda, Kensington and Wheaton, and makes it practical to try more than one before you sign up.",
      "The fourth is a boxing studio out at Traville on the west side, closer to Shady Grove, Gaithersburg and North Potomac. Montgomery County has more options in Bethesda, Gaithersburg, Olney and Silver Spring. See the nearby cities below.",
    ],
    areas: [
      { name: "South Rockville: Randolph Road & Wyaconda Road", blurb: "An MMA gym on Randolph Road, a jiu-jitsu academy on Wyaconda Road and a long-running jiu-jitsu academy on Rock Creek Mill Road.", gyms: ["rising-tide-moco-mma-rockville-md", "theory-jiu-jitsu-rockville-md", "yamasaki-academy-rockville-md"] },
      { name: "Traville & Shady Grove", blurb: "A boxing studio on Traville Gateway Drive.", gyms: ["title-boxing-club-rockville-rockville-md"] },
    ],
  },
  "herndon-va": {
    meta: "Herndon, VA Muay Thai and MMA gyms by area: Sunset Park Drive, Herndon Parkway and Centreville Road near Dulles.",
    intro: [
      "Herndon has an unusual concentration of Muay Thai for a town its size. Two gyms sit next door to each other on Sunset Park Drive, a third is on Herndon Parkway, and a fourth is on Centreville Road on the south side of town toward Dulles.",
      "That makes Herndon a practical training base for anyone living or working in Reston, Sterling, Chantilly or the Dulles corridor. Sterling and Chantilly have their own gyms listed too. See the nearby cities below.",
    ],
    areas: [
      { name: "Sunset Park Drive", blurb: "Two neighbors at 281 and 297 Sunset Park Drive: a Muay Thai gym and an MMA and fitness gym.", gyms: ["mantis-muay-thai-herndon-va", "pinnacle-mma-and-fitness-herndon-va"] },
      { name: "Herndon Parkway", blurb: "A Muay Thai gym in an office park on Herndon Parkway.", gyms: ["bang-muay-thai-bmt-herndon-va"] },
      { name: "Centreville Road (20171)", blurb: "A Muay Thai gym on Centreville Road, on the Dulles side of Herndon.", gyms: ["carabao-muay-thai-llc-herndon-va"] },
    ],
  },
  "falls-church-va": {
    meta: "Falls Church, VA Muay Thai, MMA and BJJ gyms by area: Seven Corners and East Broad Street, and Pimmit Hills on Leesburg Pike toward Tysons.",
    intro: [
      "Falls Church's four listed gyms split between two areas a few miles apart. Two are near Seven Corners, one on East Broad Street and one in the Seven Corners Center, which are handy for Arlington, Bailey's Crossroads and anyone coming out Route 50 or Route 7 from DC.",
      "The other two are in the 22043 zip code by Pimmit Hills, on Pimmit Drive and Leesburg Pike, a short drive from Tysons and McLean. Arlington's Ballston and Columbia Pike gyms are also close by. See the nearby cities below.",
    ],
    areas: [
      { name: "Seven Corners & East Broad Street", blurb: "A striking gym on East Broad Street and a Muay Thai gym in the Seven Corners Center.", gyms: ["strikelab-falls-church-va", "the-littlegiant-muay-thai-falls-church-va"] },
      { name: "Pimmit Hills & Leesburg Pike", blurb: "Two MMA gyms on Pimmit Drive and Leesburg Pike, toward Tysons.", gyms: ["kaizen-mma-falls-church-falls-church-va", "wolf-mma-falls-church-va"] },
    ],
  },
  "alexandria-va": {
    meta: "Alexandria, VA Muay Thai and boxing gyms by area: Old Town and the Eisenhower area, and the West End on Duke Street.",
    intro: [
      "Alexandria's listed gyms are in two parts of the city. Two are in the 22314 zip code on the south edge of Old Town, a boxing gym on Hooffs Run Drive and a Muay Thai gym on South Dove Street, both a short drive or ride from the King Street and Eisenhower Avenue Metro stations.",
      "The third is a Muay Thai academy on Duke Street in the West End, which is easier to reach from Fairfax, Annandale and Springfield. Arlington's Potomac Yard and Columbia Pike gyms are only a few minutes north. See the nearby cities below.",
    ],
    areas: [
      { name: "Old Town & Eisenhower", blurb: "A boxing gym on Hooffs Run Drive and a Muay Thai gym on South Dove Street.", gyms: ["strike-studio-alexandria-boxing-gym-alexandria-va", "atlas-muay-thai-alexandria-va"] },
      { name: "West End: Duke Street", blurb: "A Muay Thai academy on Duke Street.", gyms: ["1up-muaythai-academy-alexandria-va"] },
    ],
  },
  "jersey-city-nj": {
    meta: "Jersey City Muay Thai, kickboxing and boxing gyms: a striking gym by Newport and Hamilton Park and a Muay Thai gym in the Heights on Kennedy Boulevard.",
    intro: [
      "Jersey City has two listed fight gyms at opposite ends of town. CULTR Fight Club is on 15th Street near Newport and Hamilton Park, a short walk from the Newport PATH station for anyone commuting from Manhattan or Hoboken.",
      "JC Muay Thai is up in the Heights on Kennedy Boulevard, closer to Union City and North Bergen. North Bergen and the rest of Hudson and Bergen County have more gyms listed. See the nearby cities below.",
    ],
    areas: [
      { name: "Newport & Hamilton Park", blurb: "A Muay Thai, kickboxing, boxing and jiu-jitsu gym on 15th Street.", gyms: ["cultr-fight-club-jersey-city-nj"] },
      { name: "The Heights", blurb: "A Muay Thai gym on Kennedy Boulevard.", gyms: ["jc-muay-thai-jersey-city-nj"] },
    ],
  },
};

/** Places that have a hand-written neighborhood guide, in guide order; cities with no listed gyms are left out. */
export function guidedPlaces<T extends { slug: string }>(places: T[], counts?: Map<string, number>): T[] {
  const bySlug = new Map(places.map((p) => [p.slug, p]));
  return Object.keys(CITY_GUIDES).flatMap((slug) => {
    const place = bySlug.get(slug);
    return place && (!counts || counts.get(slug)) ? [place] : [];
  });
}
