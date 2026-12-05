import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { editWithAssistant } from '@/lib/catalogue/assistant-draft';
import { assistantError, assistantJson, requireAssistantOrigin } from '@/lib/catalogue/assistant-http';
import { readAssistantInput } from '@/lib/catalogue/assistant-input';
import { CatalogueError } from '@/lib/catalogue/store';

export const runtime = 'nodejs';
export const maxDuration = 90;

export async function POST(request: Request) {
  try {
    requireAssistantOrigin(request);
    const actor = await getCatalogueActor();
    if (!actor) throw new CatalogueError('forbidden', '请先登录产品目录。');
    const input = await readAssistantInput(request);
    return assistantJson(await editWithAssistant(actor, input, AbortSignal.any([request.signal, AbortSignal.timeout(65_000)])));
  } catch (error) { return assistantError(error); }
}
