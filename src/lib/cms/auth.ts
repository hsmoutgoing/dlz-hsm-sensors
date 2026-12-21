import 'server-only';
import { getCatalogueActor } from '@/lib/catalogue-access/session';
import type { CmsActor } from './types';

/** Both local and managed roles come exclusively from the signed-in account. */
export async function getCmsActor(): Promise<CmsActor | null> {
  const actor = await getCatalogueActor();
  return actor ? { ...actor, source: 'human' } : null;
}
