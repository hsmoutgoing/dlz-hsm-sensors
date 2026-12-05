import { createHash } from 'node:crypto';
import type { CatalogueContent } from './types';

function legacyId(...names: string[]) {
  return `legacy-${createHash('sha256').update(JSON.stringify(names)).digest('hex')}`;
}

// Project legacy revisions without rewriting history. The first edit carries
// these IDs forward; new entries get UUIDs instead of inheriting by name.
export function withCatalogueSpecIds(content: CatalogueContent): CatalogueContent {
  return {
    ...content,
    specs: content.specs.map(group => ({
      id: group.id ?? legacyId(group.title),
      title: group.title,
      rows: group.rows.map(row => ({ ...row, id: row.id ?? legacyId(row.label) })),
    })),
  };
}

export function withoutCatalogueSpecIds(specs: CatalogueContent['specs']): CatalogueContent['specs'] {
  return specs.map(({ title, rows }) => ({ title, rows: rows.map(({ label, value }) => ({ label, value })) }));
}
