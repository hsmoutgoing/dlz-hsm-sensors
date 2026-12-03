export type CatalogueRole = "editor" | "publisher";

export type CatalogueActor = { id: string; label: string; role: CatalogueRole };

export type CatalogueContent = {
  name: string;
  summary: string;
  specs: { title: string; rows: { label: string; value: string }[] }[];
  image: string;
  imageAlt: string;
};

export const HWS10_DEFAULT_SUMMARY =
  "Specify up to four switch heights along one guide rod. A magnetic float operates the sealed contacts as the liquid rises or falls. No instrument supply is required.";
export const CATALOGUE_MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export function privateCatalogueImage(image: string): string {
  return image.startsWith('/catalogue-image/')
    ? `/admin/catalogue/asset/${image.slice('/catalogue-image/'.length)}`
    : image;
}

export type CatalogueRevision = {
  id: string;
  content: CatalogueContent;
  createdAt: string;
  actor: CatalogueActor;
};

export type CatalogueEvent = {
  id: string;
  action: "seed" | "save" | "submit" | "publish" | "reject" | "rollback" | "upload";
  revisionId: string | null;
  assetId: string | null;
  actor: CatalogueActor;
  reason: string | null;
  createdAt: string;
};

export type CatalogueState = {
  /** Opaque compare-and-swap token; changes on every workflow transition. */
  head: string;
  published: CatalogueRevision;
  draft?: CatalogueRevision;
  submitted?: CatalogueRevision;
  history: CatalogueRevision[];
  events: CatalogueEvent[];
};

type ExpectedState = { expectedHead: string };
export type CatalogueCommand = ExpectedState & (
  | { action: "save"; content: CatalogueContent }
  | { action: "submit" }
  | { action: "publish"; expectedSubmission: string }
  | { action: "reject"; expectedSubmission: string; reason: string }
  | { action: "rollback"; revisionId: string }
);
