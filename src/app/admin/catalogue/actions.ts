'use server';

import { revalidatePath } from 'next/cache';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { catalogueCommand, CatalogueError, createCatalogueProduct, readCatalogue, readCatalogueEntries } from '@/lib/catalogue/store';
import { catalogueForEditing } from '@/lib/catalogue/localized-content';
import { emptyCatalogueContent, type CatalogueCommand, type CatalogueCreate, type CatalogueEntry, type CatalogueState } from '@/lib/catalogue/types';

function failure(error: unknown) {
  if (error instanceof CatalogueError) {
    const message = /\p{Script=Han}/u.test(error.message) ? error.message : {
      disabled: '产品库未配置。', forbidden: '此账号不能执行此操作。', invalid: '内容不符合要求，请检查字段。',
      conflict: '版本已变化，请打开最新版本后再操作。', not_found: '找不到所选产品或版本。',
    }[error.code];
    return { error: message, conflict: error.code === 'conflict' };
  }
  console.error('Catalogue operation failed', error instanceof Error ? error.name : 'Unknown error');
  return { error: '无法完成操作，请检查数据库后重试。' };
}

export async function openCatalogueProduct(sku: string): Promise<{ state: CatalogueState } | { error: string; conflict?: boolean }> {
  if (!await getCatalogueActor()) return { error: '登录已过期，请重新登录。' };
  try { return { state: catalogueForEditing(await readCatalogue(sku)) }; }
  catch (error) { return failure(error); }
}

export async function refreshCatalogueLibrary(): Promise<{ inventory: CatalogueEntry[] } | { error: string; conflict?: boolean }> {
  if (!await getCatalogueActor()) return { error: '登录已过期，请重新登录。' };
  try { return { inventory: await readCatalogueEntries() }; }
  catch (error) { return failure(error); }
}

type ProductResult = { state: CatalogueState } | { error: string; conflict?: boolean };

export async function addCatalogueProduct(identity: Pick<CatalogueCreate, 'model' | 'category'>): Promise<ProductResult> {
  const actor = await getCatalogueActor();
  if (!actor) return { error: '登录已过期，请重新登录。' };
  try { return { state: catalogueForEditing(await createCatalogueProduct(actor, { ...identity, content: emptyCatalogueContent })) }; }
  catch (error) { return failure(error); }
}

export async function changeCatalogue(command: CatalogueCommand): Promise<ProductResult> {
  const actor = await getCatalogueActor();
  if (!actor) return { error: '登录已过期，请重新登录后操作。', conflict: false };
  if (!command?.sku) return { error: '请先打开要操作的产品。', conflict: false };
  try {
    const state = await catalogueCommand(actor, command);
    if (['publish', 'rollback', 'list', 'unlist', 'archive', 'restore'].includes(command.action)) {
      revalidatePath('/', 'layout');
      revalidatePath('/sitemap.xml');
    }
    return { state: catalogueForEditing(state) };
  } catch (error) { return failure(error); }
}
