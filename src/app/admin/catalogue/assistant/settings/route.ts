import { getCatalogueActor } from '@/lib/catalogue-access/session';
import { assistantError, assistantJson, requireAssistantOrigin } from '@/lib/catalogue/assistant-http';
import { AssistantHttpError, boundedBody } from '@/lib/catalogue/assistant-input';
import { testAssistantProvider } from '@/lib/catalogue/assistant-provider';
import { AI_PROTOCOL_INFO } from '@/lib/catalogue/assistant-types';
import { assistantSettings, prepareAssistantSettings, settingsInput } from '@/lib/catalogue/assistant-settings';
import { CatalogueError } from '@/lib/catalogue/store';

export const runtime = 'nodejs';

export async function GET() {
  try {
    if (!await getCatalogueActor()) throw new CatalogueError('forbidden', '请先登录产品目录。');
    return assistantJson(await assistantSettings());
  } catch (error) { return assistantError(error); }
}

export async function POST(request: Request) {
  try {
    requireAssistantOrigin(request);
    if ((await getCatalogueActor())?.role !== 'publisher') throw new CatalogueError('forbidden', '只有管理员可以更改 AI 连接设置。');
    if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) throw new AssistantHttpError(415, '请通过设置界面保存连接。');
    const body = await boundedBody(request, 8192);
    let input;
    try { input = settingsInput.parse(JSON.parse(new TextDecoder().decode(body))); }
    catch { throw new CatalogueError('invalid', '请检查 API 地址、模型和 API Key 的格式。'); }
    const next = await prepareAssistantSettings(input);
    try { await testAssistantProvider(next.config, request.signal); }
    catch { throw new AssistantHttpError(502, `${AI_PROTOCOL_INFO[input.protocol].label} 测试失败，原设置未更改。请核对服务商支持的协议、API 地址、模型、Key 和余额。`); }
    return assistantJson(await next.save());
  } catch (error) { return assistantError(error); }
}
