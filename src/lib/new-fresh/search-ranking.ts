import { currentModel } from '../catalogue/range';

export type SearchHit = {
  href: string;
  title: string;
  description: string;
  kind: "model" | "series" | "industry" | "article" | "document";
  terms?: string;
  models?: string[];
};

export function searchText(value: string) {
  return currentModel(value.normalize("NFKC").trim()).toLowerCase();
}

export function modelKey(value: string) {
  return searchText(value).replace(/[^a-z0-9]/g, "");
}

export function rankSearch(hits: readonly SearchHit[], value: string) {
  const query = searchText(value);
  const key = modelKey(query);
  if (!query) return [];
  const tokens = query.split(/\s+/);
  return hits.flatMap(hit => {
    const codes = hit.models?.map(modelKey) ?? [];
    const title = searchText(hit.title);
    const haystack = searchText([hit.title, hit.description, hit.terms].join(" "));
    const score = key && codes.includes(key) ? (hit.kind === "model" ? 100 : 90)
      : key && codes.some(code => code.startsWith(key)) ? 70
      : title === query ? 65 : title.includes(query) ? 55
      : tokens.every(token => haystack.includes(token)) ? 30 : 0;
    return score ? [{ hit, score }] : [];
  }).sort((left, right) => right.score - left.score || left.hit.title.localeCompare(right.hit.title))
    .map(({ hit: { terms, models, ...hit } }) => hit);
}
