import 'server-only';
import { isDeepStrictEqual } from 'node:util';
import { catalogueChanges } from './changes';
import { AssistantHttpError, type readAssistantInput } from './assistant-input';
import { applyAssistantOperations, assistantCreateResult, assistantResult, numberedValueResult } from './assistant-patch';
import { requestAssistant } from './assistant-provider';
import { loadAssistantConnection } from './assistant-settings';
import type { AssistantReply } from './assistant-types';
import { catalogueForEditing } from './localized-content';
import { CatalogueError, catalogueCommand, createCatalogueProduct, readCatalogue } from './store';
import { emptyCatalogueContent, type CatalogueActor } from './types';

type Input = Awaited<ReturnType<typeof readAssistantInput>>;

export async function editWithAssistant(actor: CatalogueActor, input: Input, signal: AbortSignal,
  provider = requestAssistant): Promise<AssistantReply> {
  const { version, files, text, history, useImage, mode } = input;
  const state = mode === 'edit' ? catalogueForEditing(await readCatalogue(input.sku)) : undefined;
  if (state && state.head !== input.head) throw new CatalogueError('conflict', '产品版本已变化。请刷新对应产品状态。');
  if (state?.archived) throw new CatalogueError('forbidden', '此产品在回收站，不能编辑。');
  if (state?.submitted) throw new CatalogueError('conflict', '待审核期间不能修改草稿。');
  const { english: _english, ...content } = (state?.draft ?? state?.published)?.content ?? { ...emptyCatalogueContent, english: undefined };
  const connection = await loadAssistantConnection(version);
  let raw: unknown = mode === 'edit' && !files.length ? numberedValueResult(content, text) : undefined;
  if (raw === undefined) {
    try {
      raw = await provider(connection, { mode, target: state && { model: state.model, category: state.category },
        content, text, history, files, useImage }, signal);
    } catch {
      throw new AssistantHttpError(502, files.length
        ? 'AI 未能处理本次请求，草稿未改动。请核对所选协议，以及网关和模型是否支持本次上传的 PDF 或图片。'
        : 'AI 未返回可用结果，草稿未改动。请检查协议、模型和连接设置。');
    }
  }
  if (signal.aborted) throw new AssistantHttpError(408, '请求已中断，草稿未改动。');
  const invalidResult = () => new AssistantHttpError(422, 'AI 返回了无法应用的改动，未写入产品库。请核对资料后重试。');
  const parsed = mode === 'create' ? assistantCreateResult.safeParse(raw) : assistantResult.safeParse(raw);
  if (!parsed.success) throw invalidResult();
  const result = parsed.data;
  const { operations, reply, mainImage } = result;
  const sources = result.sources.map(({ file, page, ...source }) => {
    const attachment = files[file];
    if (!attachment || (page !== null && attachment.contentType !== 'application/pdf')) throw invalidResult();
    return { ...source, page, file: attachment.name };
  });
  const attachment = mainImage ? files[mainImage.file] : undefined;
  if (mainImage && (!useImage || !attachment?.contentType.startsWith('image/') || operations.some(op => op.op === 'field' && op.field === 'imageAlt'))) throw invalidResult();
  let updated;
  try { updated = applyAssistantOperations(content, operations); }
  catch { throw invalidResult(); }
  if (mainImage) updated.imageAlt = mainImage.alt;
  const options = { source: 'assistant' as const, connectionVersion: version, attachment };
  let saved;
  let missing: string[] | undefined;
  try {
    if (mode === 'create') {
      // This result schema is independent of the edit schema: no generic tool or
      // action name can turn a create request into an edit or publication.
      const { identity, missing: reported } = assistantCreateResult.parse(result);
      if (!identity) return { reply, sources, changed: [], missing: reported.length ? reported : ['可确认的产品型号和分类'] };
      missing = [...new Set([...reported,
        ...(!updated.name ? ['中文名称'] : []), ...(!updated.summary ? ['中文简介'] : []),
        ...(!updated.specs.length ? ['技术参数'] : []), ...(!attachment ? ['主图'] : []), '已核对的英文内容',
      ])];
      saved = await createCatalogueProduct(actor, { ...identity, content: updated }, { ...options, files });
    } else {
      if (isDeepStrictEqual(content, updated) && !attachment) return { reply, sources, changed: [] };
      saved = await catalogueCommand(actor, { action: 'save', sku: input.sku, expectedHead: input.head, content: updated }, options);
    }
  } catch (error) {
    if (error instanceof CatalogueError && error.code === 'invalid') throw invalidResult();
    throw error;
  }
  const edited = catalogueForEditing(saved);
  const changes = catalogueChanges(content, edited.draft!.content);
  return { reply, sources, changed: changes.map(change => [change.group, change.label].filter(Boolean).join(' / ')),
    state: edited, sku: edited.sku, model: edited.model, ...(missing && { missing }) };
}
