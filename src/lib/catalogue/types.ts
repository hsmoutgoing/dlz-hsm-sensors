import type { CategorySlug } from '../content-types';

export type CatalogueRole = "editor" | "publisher";

export type CatalogueActor = { id: string; label: string; role: CatalogueRole };

export type CatalogueContent = {
  name: string;
  summary: string;
  specs: { id?: string; title: string; rows: { id?: string; label: string; value: string }[] }[];
  image: string;
  imageAlt: string;
};

// Chinese edits keep a server-captured copy of the published English text until
// a reviewed translation workflow exists. The product image remains shared.
export type CatalogueRevisionContent = CatalogueContent & { english?: CatalogueContent };

export const HWS10_DEFAULT_SUMMARY =
  "Specify up to four switch heights along one guide rod. A magnetic float operates the sealed contacts as the liquid rises or falls. No instrument supply is required.";
export const CATALOGUE_MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const catalogueDrawingAlt = '制造商目录中的 HWS10 法兰安装图';

export function privateCatalogueImage(image: string): string {
  return image.startsWith('/catalogue-image/')
    ? `/admin/catalogue/asset/${image.slice('/catalogue-image/'.length)}`
    : image;
}

export type CatalogueRevision = {
  id: string;
  content: CatalogueRevisionContent;
  createdAt: string;
  actor: CatalogueActor;
};

export type CatalogueVisibility = 'listed' | 'unlisted' | 'unpublished' | 'archived';
export type CatalogueWorkflow = 'draft' | 'review' | 'approved';
export type CatalogueEntry = {
  sku: string; model: string; category: CategorySlug; name: string;
  visibility: CatalogueVisibility; workflow: CatalogueWorkflow;
};
export type CatalogueSource = { id: string; name: string; contentType: string; bytes: number; revisionId: string };

export type CatalogueEvent = {
  id: string;
  action: 'seed' | 'create' | 'save' | 'discard-draft' | 'submit' | 'publish' | 'reject' | 'rollback' | 'upload' | CatalogueLifecycleAction;
  revisionId: string | null;
  assetId: string | null;
  actor: CatalogueActor & { source?: 'assistant' };
  reason: string | null;
  createdAt: string;
};

export type CatalogueState = {
  /** Opaque compare-and-swap token; changes on every workflow transition. */
  head: string;
  sku: string;
  model: string;
  category: CategorySlug;
  listed: boolean;
  archived: boolean;
  imported: boolean;
  published?: CatalogueRevision;
  sources: CatalogueSource[];
  draft?: CatalogueRevision;
  submitted?: CatalogueRevision;
  history: CatalogueRevision[];
  events: CatalogueEvent[];
};

export type CatalogueLifecycleAction = 'list' | 'unlist' | 'archive' | 'restore';
export type CatalogueCreate = { model: string; category: CategorySlug; content: CatalogueContent };
export const emptyCatalogueContent: CatalogueContent = { name: '', summary: '', image: '', imageAlt: '', specs: [] };

type ExpectedState = { sku?: string; expectedHead: string };
export type CatalogueCommand = ExpectedState & (
  | { action: "save"; content: CatalogueContent; english?: CatalogueContent }
  | { action: CatalogueLifecycleAction }
  | { action: "submit" }
  | { action: "discard-draft"; expectedDraft: string }
  | { action: "publish"; expectedSubmission: string }
  | { action: "reject"; expectedSubmission: string; reason: string }
  | { action: "rollback"; revisionId: string }
);
