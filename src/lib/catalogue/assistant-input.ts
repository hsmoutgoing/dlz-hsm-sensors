import 'server-only';
import { z } from 'zod';
import { AI_ATTACHMENT_TYPES, AI_MAX_ATTACHMENT_BYTES, AI_MAX_FILES, AI_MAX_FILE_BYTES, AI_MAX_HISTORY, AI_MAX_MESSAGE } from './assistant-types';
import type { AssistantAttachment } from './assistant-provider';
import { CatalogueError } from './store';

export class AssistantHttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function boundedBody(request: Request, max: number): Promise<ArrayBuffer> {
  const tooLarge = () => new AssistantHttpError(413, '本次发送的内容过大，请减少附件或缩短文字。');
  if (Number(request.headers.get('content-length')) > max) throw tooLarge();
  if (!request.body) throw new CatalogueError('invalid', '没有收到要发送的内容。');
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > max) { void reader.cancel().catch(() => {}); throw tooLarge(); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body.buffer;
}

const messageFields = {
  version: z.string().uuid(), text: z.string().trim().max(AI_MAX_MESSAGE),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().min(1).max(AI_MAX_MESSAGE) }).strict()).max(AI_MAX_HISTORY),
  useImage: z.boolean(),
};
const chatInput = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('edit'), sku: z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), head: z.string().uuid(), ...messageFields }).strict(),
  z.object({ mode: z.literal('create'), sku: z.null(), head: z.null(), ...messageFields }).strict(),
]);

async function checkedAttachments(entries: FormDataEntryValue[]): Promise<AssistantAttachment[]> {
  if (entries.length > AI_MAX_FILES) throw new CatalogueError('invalid', `一次最多发送 ${AI_MAX_FILES} 个附件。`);
  let total = 0;
  return Promise.all(entries.map(async (file) => {
    if (typeof file === 'string') throw new CatalogueError('invalid', '附件无效。');
    const contentType = AI_ATTACHMENT_TYPES.find(type => type === file.type);
    if (!contentType || !file.size || file.size > AI_MAX_FILE_BYTES) throw new CatalogueError('invalid', '仅支持 2 MB 以内的 PDF、JPG、PNG 或 WebP。');
    total += file.size;
    if (total > AI_MAX_ATTACHMENT_BYTES) throw new AssistantHttpError(413, '附件合计不能超过 4 MB。');
    const bytes = Buffer.from(await file.arrayBuffer());
    const matches = contentType === 'application/pdf' ? /^%PDF-[12]\.\d/.test(bytes.toString('ascii', 0, 8))
      : contentType === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : contentType === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    if (!matches) throw new CatalogueError('invalid', '附件内容与声明的文件格式不符。');
    return { name: Array.from(file.name.replace(/[\p{Cc}\p{Cf}\p{Cs}/\\]/gu, '')).slice(0, 180).join('') || '附件', contentType, bytes };
  }));
}

export async function readAssistantInput(request: Request) {
  const type = request.headers.get('content-type') ?? '';
  if (!/^multipart\/form-data\s*;/i.test(type)) throw new AssistantHttpError(415, '请通过产品助手发送消息和附件。');
  const body = await boundedBody(request, AI_MAX_ATTACHMENT_BYTES + 128 * 1024);
  let form: FormData;
  let input: z.infer<typeof chatInput>;
  try {
    form = await new Response(body, { headers: { 'content-type': type } }).formData();
    const metadata = form.get('message');
    if (typeof metadata !== 'string' || form.getAll('message').length !== 1 || [...form.keys()].some(key => key !== 'message' && key !== 'file')) throw new Error('Invalid form');
    input = chatInput.parse(JSON.parse(metadata));
  } catch { throw new CatalogueError('invalid', '消息格式有误，请重试。'); }
  const files = await checkedAttachments(form.getAll('file'));
  if (!input.text && !files.length) throw new CatalogueError('invalid', '请输入文字或添加附件。');
  if (input.useImage && !files.some(file => file.contentType.startsWith('image/'))) throw new CatalogueError('invalid', '请添加要设为主图的图片。');
  return { ...input, files };
}
