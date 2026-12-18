/*
 * Where founders are based, for the admin checks "Outside Gangtok" and "Place not
 * clear" (docs/admin-handoff.md, "Checks"). The team can correct this list: add a
 * town, village or area under its district, or move one.
 *
 * A place is matched on whole words, ignoring case and punctuation. A place that
 * matches nothing, or names more than one district, shows as "Place not clear":
 * the list never guesses.
 */

/** The programme's home district. Anywhere else is "Outside Gangtok". */
export const homeDistrict = "Gangtok";

/** District -> towns, villages and areas in it. Districts as reorganised in 2021. */
export const placeDistricts: Readonly<Record<string, readonly string[]>> = {
  Gangtok: [
    "Gangtok",
    "Tadong",
    "Ranipool",
    "Singtam",
    "Rumtek",
    "Ranka",
    "Martam",
    "Khamdong",
    "Penlong",
    "Deorali",
    "Burtuk",
    "Sichey",
    "Arithang",
    "Tathangchen",
    "Syari",
    "Samdur",
    "Chandmari",
    "Development Area",
    "Lumsey",
    "5th Mile",
    "6th Mile",
    "Zero Point",
    "MG Marg",
    "Balwakhani",
    "Bojoghari",
    "Lal Bazar",
    "Lal Bazaar",
  ],
  Pakyong: [
    "Pakyong",
    "Rangpo",
    "Rhenock",
    "Rorathang",
    "Rongli",
    "Aritar",
    "Zuluk",
    "Machong",
    "Parakha",
    "Majitar",
  ],
  Namchi: [
    "Namchi",
    "South Sikkim",
    "Jorethang",
    "Ravangla",
    "Rabongla",
    "Melli",
    "Temi",
    "Yangang",
    "Namthang",
    "Sumbuk",
    "Kewzing",
    "Damthang",
  ],
  Gyalshing: ["Gyalshing", "Geyzing", "Pelling", "Yuksom", "Dentam", "Legship", "Tashiding"],
  Soreng: ["Soreng", "Daramdin", "Chakung"],
  Mangan: [
    "Mangan",
    "North Sikkim",
    "Chungthang",
    "Lachen",
    "Lachung",
    "Dzongu",
    "Phodong",
    "Kabi",
  ],
  "outside Sikkim": [
    "Siliguri",
    "Darjeeling",
    "Kalimpong",
    "Kurseong",
    "Kolkata",
    "Guwahati",
    "Delhi",
    "Bengaluru",
    "Bangalore",
    "Mumbai",
  ],
};

/** Names that cover more than one of today's districts. */
export const ambiguousPlaces: Readonly<Record<string, readonly string[]>> = {
  "East Sikkim": ["Gangtok", "Pakyong"],
  "West Sikkim": ["Gyalshing", "Soreng"],
};
