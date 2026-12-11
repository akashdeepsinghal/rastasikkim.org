// Real photographs (CLAUDE.md: real photography only, with alt text). Files live in
// public/photos, resized to at most 2000px with all metadata (including location)
// removed. A plain string elsewhere in content is a placeholder subject that renders
// as [TBC: photo of ...] until a photo is added here.

export type RealPhoto = { src: string; alt: string };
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
} as const satisfies Record<string, RealPhoto>;

/** Props for <Photo>: a real photo, or a placeholder subject. */
export function photoProps(ref: PhotoRef): { subject: string; src?: string } {
  return typeof ref === "string" ? { subject: ref } : { subject: ref.alt, src: ref.src };
}
