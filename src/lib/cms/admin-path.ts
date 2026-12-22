import type { CmsDocType } from "./types";

const tabs: Record<CmsDocType, string> = {
  page_home: "home", chrome_theme: "chrome", chrome_header: "chrome", chrome_footer: "chrome",
  page_campaign: "campaign", partner: "campaign", area: "sectors", industry: "sectors",
  product_line: "products", article: "newsroom",
};

export function cmsEditorPath(docType: CmsDocType, docKey: string) {
  return "/admin/cms?" + new URLSearchParams({ tab: tabs[docType], doc: docKey });
}
