import { z } from "zod";
import { assistantError, assistantJson, requireAssistantOrigin } from "@/lib/catalogue/assistant-http";
import { boundedBody } from "@/lib/catalogue/assistant-input";
import { requestCmsAssistant } from "@/lib/catalogue/assistant-provider";
import { loadAssistantConnection } from "@/lib/catalogue/assistant-settings";
import { getCmsActor } from "@/lib/cms/auth";
import { assistantCopyFields, assistantCopyTypes, copyProposal, copyTarget, prepareCopy } from "@/lib/cms/assistant-copy";
import { CmsStoreError, getCmsDocument, listCmsDocuments, writeAssistantCopy } from "@/lib/cms/store";

export const maxDuration = 90;
const command = z.discriminatedUnion("action", [
  z.object({ action: z.literal("propose"), text: z.string().trim().min(1).max(2000), version: z.string().uuid(), targets: z.array(copyTarget).min(1).max(4) }).strict(),
  z.object({ action: z.literal("apply"), proposals: z.array(copyProposal).min(1).max(4) }).strict(),
  z.object({ action: z.literal("undo"), targets: z.array(copyTarget).min(1).max(4) }).strict(),
]);

export async function GET() {
  try {
    if (!await getCmsActor()) return assistantJson({ error: "请先登录。" }, 401);
    const documents = await listCmsDocuments();
    return assistantJson({ targets: documents.filter(doc => assistantCopyTypes.has(doc.docType) && !doc.hasSubmitted && !doc.scheduledAt && (doc.hasDraft || doc.hasPublished))
      .map(doc => ({ key: doc.docKey, title: doc.title, head: doc.head })) });
  } catch { return assistantJson({ error: "暂时无法读取网站文档。" }, 503); }
}

export async function POST(request: Request) {
  try {
    requireAssistantOrigin(request);
    const actor = await getCmsActor();
    if (!actor) return assistantJson({ error: "请先登录。" }, 401);
    const text = new TextDecoder().decode(await boundedBody(request, 96_000));
    let body: unknown;
    try { body = JSON.parse(text); } catch { return assistantJson({ error: "请求格式无效。" }, 400); }
    const parsed = command.safeParse(body);
    if (!parsed.success) return assistantJson({ error: "请核对目标文档及申请内容。" }, 400);
    const data = parsed.data;
    if (data.action === "apply") return assistantJson({ revisions: await writeAssistantCopy(actor, data.proposals) });
    if (data.action === "undo") return assistantJson({ revisions: await writeAssistantCopy(actor, data.targets.map(target => ({ ...target, edits: [] })), true) });
    if (new Set(data.targets.map(target => target.key)).size !== data.targets.length) throw new CmsStoreError("不能重复选择文档。");
    const docs = await Promise.all(data.targets.map(async target => {
      const doc = await getCmsDocument(target.key);
      const base = doc?.draft ?? doc?.published;
      if (!doc || !base || doc.head !== target.head || doc.archived || doc.submitted || doc.scheduledAt || !assistantCopyTypes.has(doc.docType)) {
        throw new CmsStoreError("有文档已变化或已锁定，请刷新后重试。", 409);
      }
      return { target, doc, base };
    }));
    const connection = await loadAssistantConnection(data.version);
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(65_000)]);
    const results = await Promise.all(docs.map(async ({ target, doc, base }) => {
      const fields = assistantCopyFields(base.payload);
      const answer = await requestCmsAssistant(connection, { fields, text: data.text }, signal);
      if (!answer.edits.length) return { title: doc.title, reply: answer.reply, diff: [] };
      const proposal = copyProposal.parse({ ...target, edits: answer.edits });
      const next = prepareCopy(doc.docType, base.payload, proposal.edits);
      if (!next) throw new CmsStoreError("建议包含无效字段，未保存任何内容。", 422);
      const diff = proposal.edits.flatMap(edit => {
        const { path, sourceText } = fields[edit.field];
        return sourceText === edit.text ? [] : [{ path, change: "modified", before: sourceText, after: edit.text }];
      });
      return { title: doc.title, reply: answer.reply, diff, proposal: diff.length ? proposal : undefined };
    }));
    return assistantJson({ results });
  } catch (error) {
    if (error instanceof CmsStoreError) return assistantJson({ error: error.message }, error.status);
    return assistantError(error);
  }
}
