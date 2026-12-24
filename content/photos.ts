// Real photographs (CLAUDE.md: real photography only, with alt text). Files live in
// public/photos, resized to at most 2000px with all metadata (including location)
// removed; run `pnpm photos` after adding or replacing one. A plain string elsewhere in content is a placeholder subject that renders
// as [TBC: photo of ...] until a photo is added here. Village photos come from
// nomadsikkim.org (11 Dec 2026), with Nomad Sikkim's own alt text.

export type RealPhoto = {
  src: string;
  alt: string;
  /** Shown under the photo. */
  credit?: string;
  /** Focal point for crops (CSS object-position). */
  position?: string;
};

const NOMAD_SIKKIM = "Photo: Nomad Sikkim";
export type PhotoRef = string | RealPhoto;

export const photos = {
  foundersMeetup: {
    src: "/photos/founders-meetup-gangtok.jpg",
    alt: "Founders talking and taking notes around a café table at a RASTA meetup in Gangtok",
  },
  coffeeMeetup: {
    src: "/photos/entrepreneurs-coffee-meetup.jpg",
    alt: "Founders and team members together at the Entrepreneurs Coffee Meetup in Gangtok",
  },
  chaiPeCharcha: {
    src: "/photos/chai-pe-charcha-dc-gangtok.jpg",
    alt: "Startup founders around a long table with the District Collector of Gangtok in his conference room",
  },
  yaktenDidis: {
    src: "/photos/yakten-didis-village-gate.jpg",
    alt: "The didis of Yakten at the village gate, under the sign reading India's first digital nomad village",
    credit: NOMAD_SIKKIM,
    position: "50% 58%",
  },
  gumpadaraFamilies: {
    src: "/photos/gumpadara-host-families.jpg",
    alt: "Host families of Gumpadara standing together on the grass in morning mist",
    credit: NOMAD_SIKKIM,
  },
  reyMonastery: {
    src: "/photos/rey-monastery.jpg",
    alt: "The monastery above Rey, gold roofs against forested slopes with mist rising through the trees",
    credit: NOMAD_SIKKIM,
  },
  reyFields: {
    src: "/photos/rey-harvest-fields.jpg",
    alt: "Harvest in the fields below Rey, villagers carrying bundles of straw past polyhouses and prayer flags",
    credit: NOMAD_SIKKIM,
    position: "50% 72%",
  },
  reyStream: {
    src: "/photos/rey-forest-stream.jpg",
    alt: "A clear stream running over mossy boulders through the forest below Rey",
    credit: NOMAD_SIKKIM,
  },
} as const satisfies Record<string, RealPhoto>;

/** Props for <Photo>: a real photo, or a placeholder subject. */
export function photoProps(ref: PhotoRef): {
  subject: string;
  src?: string;
  credit?: string;
  position?: string;
} {
  if (typeof ref === "string") return { subject: ref };
  return { subject: ref.alt, src: ref.src, credit: ref.credit, position: ref.position };
}
