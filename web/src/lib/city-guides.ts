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
};
