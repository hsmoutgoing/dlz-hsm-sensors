import 'server-only';
import { products } from '../products';
import type { Query } from './database';
import { withdrawnModels } from './range';

export const rangeActor = { id: 'catalogue-range-20261225', label: '产品目录调整', role: 'publisher' };
export const additions = new Set(['hsmwz-121', 'hsmwz-211']);
const targets = products.filter(product => additions.has(product.slug) || withdrawnModels.has(product.model));

type InventoryRow = {
  sku: string;
  model: string;
  category: string | null;
  listed: boolean;
  archived: boolean;
  approved: boolean;
  submitted: boolean;
  draft: boolean;
  processed: boolean;
};

function status(row?: InventoryRow) {
  if (!row) return '库中缺失';
  if (row.archived) return '已归档';
  if (row.listed) return '在售';
  if (row.approved) return '已下架';
  if (row.submitted) return '待审核';
  return row.draft ? '草稿' : '未发布';
}

export async function inspectRange(query: Query, lock = false) {
  const rows = await query<InventoryRow>(
    `SELECT product.sku, product.model, product.category, product.listed, product.archived,
            published_id IS NOT NULL AS approved, submitted_id IS NOT NULL AS submitted,
            draft_id IS NOT NULL AS draft, EXISTS (
              SELECT 1 FROM catalogue_p0.events AS event
              WHERE event.sku = product.sku AND event.actor->>'id' = $1
                AND event.action IN ('seed', 'unlist')
            ) AS processed
     FROM catalogue_p0.products AS product ORDER BY product.sku ` + (lock ? 'FOR UPDATE OF product' : ''),
    [rangeActor.id],
  );
  const changes = targets.map(product => {
    const sku = product.slug;
    const model = product.model;
    const row = rows.find(item => item.sku === sku);
    const matching = rows.filter(item => item.model.trim().toLowerCase() === model.toLowerCase());
    const before = status(row);
    const legacy = sku === 'hsmwz-121' && row?.category === 'iot';
    const base = { sku, model, before, after: before, action: '保留', recovery: '—' };
    if (matching.some(item => item.sku !== sku)) return { ...base, action: '冲突', recovery: '核对同型号的其他 SKU' };
    if (row && (!matching.length || (!legacy && row.category !== product.category))) {
      return { ...base, action: '冲突', recovery: '核对 SKU 对应的型号与分类' };
    }
    if (additions.has(sku)) {
      return row ? base : { ...base, action: '新建', after: '草稿', recovery: '核对后归档新品' };
    }
    if (!row) return { ...base, action: '冲突', recovery: '核对原目录和目标库' };
    if (row.processed && row.listed) return { ...base, action: '保留已恢复' };
    if (!row.listed) return base;
    return { ...base, action: '下架', after: '已下架', recovery: '核对原批准版后上架' };
  });
  return { changes, total: rows.length, listed: rows.filter(row => row.listed).length };
}

export class RangeConflict extends Error {
  constructor(readonly report: Awaited<ReturnType<typeof inspectRange>>) {
    super('目录冲突，请先核对目标库');
  }
}
