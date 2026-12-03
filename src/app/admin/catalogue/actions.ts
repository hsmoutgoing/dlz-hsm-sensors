'use server';

import { revalidatePath } from 'next/cache';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { catalogueCommand, CatalogueError } from '@/lib/catalogue/store';
import type { CatalogueCommand, CatalogueState } from '@/lib/catalogue/types';

export async function changeCatalogue(command: CatalogueCommand): Promise<{state:CatalogueState} | {error:string; conflict?:boolean}> {
  const actor = await getCatalogueActor();
  if (!actor) return {error:'登录已过期，请重新登录后操作。'};
  let state: CatalogueState;
  try {
    state = await catalogueCommand(actor, command);
  } catch (error) {
    if (error instanceof CatalogueError) {
      const messages: Record<string,string> = {
        disabled:'产品后台未配置。', forbidden:'此账号不能执行此操作。', invalid:'内容或操作不符合要求，请检查字段和当前状态。',
        conflict:'版本已变化。请打开最新版本，确认内容后再操作。', not_found:'找不到所选版本或图片。',
      };
      return {error:messages[error.code] ?? '操作失败，请重试。', conflict:error.code==='conflict'};
    }
    console.error('Catalogue mutation failed', error instanceof Error ? error.name : 'Unknown error');
    return {error:'无法保存，请检查本地数据库后重试。'};
  }
  if (command.action==='publish'||command.action==='rollback') {
    revalidatePath('/preview/hws10');
    revalidatePath('/products/level/hws10-float-level-switch');
    revalidatePath('/products/level');
    revalidatePath('/products');
  }
  return {state};
}
