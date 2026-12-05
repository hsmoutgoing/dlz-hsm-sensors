import 'server-only';
import { AssistantHttpError } from './assistant-input';
import { CatalogueError } from './store';

export function requireAssistantOrigin(request: Request) {
  const origin = request.headers.get('origin');
  let accepted = false;
  try { accepted = !!origin && new URL(origin).origin === origin && new URL(origin).host === request.headers.get('host'); } catch { /* malformed origin */ }
  if (!accepted || request.headers.get('sec-fetch-site') === 'cross-site') {
    throw new CatalogueError('forbidden', '请通过本站后台使用产品助手。');
  }
}

export function assistantJson(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function assistantError(error: unknown) {
  if (error instanceof CatalogueError || error instanceof AssistantHttpError) {
    return assistantJson({ error: error.message }, error.status);
  }
  return assistantJson({ error: '产品助手暂时不可用。请刷新并核对草稿后再试。' }, 503);
}
