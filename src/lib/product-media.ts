export interface CatalogueFilm {
  title: string;
  src: `/media/${string}.mp4`;
  poster: string;
  captions: `/media/${string}.vtt`;
  language: string;
  languageName: string;
  transcript: readonly string[];
}

export type ProductView = { kind: "reed-switch" } | {
  kind: "model";
  src: `/media/${string}.glb`;
  description: string;
  revision: string;
};

type ProductMedia = { view?: ProductView; film?: CatalogueFilm };

export const catalogueFilm: CatalogueFilm = {
  title: "Four instruments from the HSM catalogue",
  src: "/media/catalogue/measurement-introduction.mp4",
  poster: "/media/catalogue/measurement-introduction.jpg",
  captions: "/media/catalogue/measurement-introduction.en.vtt",
  language: "en",
  languageName: "English",
  transcript: [
    "HSM10 · Flow. Moving liquid carries heat away from the probe. The switch detects the change without a paddle.",
    "HWS10 · Point level. A magnetic float follows the liquid surface. As it passes a reed inside the rod, the contact closes.",
    "HPS10 · Continuous level. A submerged probe measures the pressure of the liquid above it. For a known density, that pressure gives the level.",
    "PCC100 · Pressure. The controller displays pressure locally. Relay outputs let the control system act on set-points.",
  ],
};

// Assign only existing media confirmed to show the exact model.
const mediaBySlug: Readonly<Partial<Record<string, ProductMedia>>> = {
  'hws10-float-level-switch': { view: { kind: 'reed-switch' }, film: catalogueFilm },
};

export function getProductMedia(slug: string): ProductMedia | undefined {
  return Object.hasOwn(mediaBySlug, slug) ? mediaBySlug[slug] : undefined;
}
