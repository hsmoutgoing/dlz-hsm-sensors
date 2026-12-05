import type { CatalogueContent } from './types';

export type CatalogueChange = {
  key: string;
  label: string;
  group?: string;
  kind: 'text' | 'summary' | 'image' | 'spec-entry' | 'group-title' | 'spec-label';
  before?: string;
  after?: string;
};

const fields = {
  name: { label: '产品名称', kind: 'text' },
  summary: { label: '产品简介', kind: 'summary' },
  image: { label: '主图', kind: 'image' },
  imageAlt: { label: '主图替代文字', kind: 'text' },
} as const;

function byIdentity<T extends {id?: string}>(items: T[], name: (item: T) => string) {
  return new Map(items.map((item) => [item.id ? `id:${item.id}` : `name:${name(item)}`, item]));
}

function reviewOrder<T>(before: Map<string, T>, after: Map<string, T>) {
  return new Set([...after.keys(), ...before.keys()]);
}

export function catalogueChanges(before: CatalogueContent, after: CatalogueContent): CatalogueChange[] {
  const changes: CatalogueChange[] = [];
  function add(key: string[], label: string, oldValue: string | undefined, newValue: string | undefined,
    kind: CatalogueChange['kind'] = 'text', group?: string) {
    if (oldValue !== newValue) {
      changes.push({ key: JSON.stringify(key), label, kind, group, before: oldValue, after: newValue });
    }
  }
  function addOrder<T>(key: string[], label: string, oldItems: Map<string, T>, newItems: Map<string, T>, name: (item: T) => string, group?: string) {
    const oldOrder = [...oldItems.keys()].filter((id) => newItems.has(id));
    const newOrder = [...newItems.keys()].filter((id) => oldItems.has(id));
    if (oldOrder.some((id, index) => id !== newOrder[index])) {
      const display = (order: string[], items: Map<string, T>) => order.map((id, index) => `${index + 1}. ${name(items.get(id)!)}`).join('\n');
      add(key, label, display(oldOrder, oldItems), display(newOrder, newItems), 'summary', group);
    }
  }

  const oldGroups = byIdentity(before.specs, (group) => group.title);
  const newGroups = byIdentity(after.specs, (group) => group.title);
  for (const id of reviewOrder(oldGroups, newGroups)) {
    const oldGroup = oldGroups.get(id);
    const newGroup = newGroups.get(id);
    const title = newGroup?.title ?? oldGroup!.title;
    add(['group', id], '参数组名称', oldGroup?.title, newGroup?.title, 'group-title');
    const oldRows = byIdentity(oldGroup?.rows ?? [], (row) => row.label);
    const newRows = byIdentity(newGroup?.rows ?? [], (row) => row.label);
    for (const rowId of reviewOrder(oldRows, newRows)) {
      const oldRow = oldRows.get(rowId);
      const newRow = newRows.get(rowId);
      const label = newRow?.label ?? oldRow!.label;
      if (!oldRow || !newRow) {
        add(['entry', id, rowId], label, oldRow?.value, newRow?.value, 'spec-entry', title);
      } else {
        add(['label', id, rowId], '参数名称', oldRow.label, newRow.label, 'spec-label', title);
        add(['value', id, rowId], label, oldRow.value, newRow.value, 'text', title);
      }
    }
    addOrder(['order', id], '参数顺序', oldRows, newRows, (row) => row.label, title);
  }
  addOrder(['group-order'], '参数分组顺序', oldGroups, newGroups, (group) => group.title);

  for (const field of Object.keys(fields) as (keyof typeof fields)[]) {
    const { label, kind } = fields[field];
    add([field], label, before[field], after[field], kind);
  }
  return changes;
}
