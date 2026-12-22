"use client";

import { App } from "antd";
import { useCallback, useEffect, useState } from "react";
import type { CmsFieldDiff } from "@/lib/cms/diff";
import type { CmsCommand, CmsDocumentDetail } from "@/lib/cms/types";
import { useAdminDirty, useCmsAssistantTarget } from "@/components/admin-workspace";

export function useCmsDocument<T extends object>(
  docKey: string | null,
  initialDoc?: CmsDocumentDetail | null,
  initialDiff?: CmsFieldDiff[],
) {
  const { message } = App.useApp();
  const hasSeed = Boolean(initialDoc && initialDoc.docKey === docKey);
  const seedBase = hasSeed
    ? (initialDoc!.submitted?.payload ??
      initialDoc!.draft?.payload ??
      initialDoc!.published?.payload ??
      null)
    : null;

  const [doc, setDoc] = useState<CmsDocumentDetail | null>(
    hasSeed ? initialDoc! : null,
  );
  const [diff, setDiff] = useState<CmsFieldDiff[]>(
    hasSeed ? (initialDiff ?? []) : [],
  );
  const [value, setValue] = useState<T | null>(
    seedBase ? (structuredClone(seedBase) as T) : null,
  );
  const [dirty, setDirty] = useState(false);
  useAdminDirty(dirty);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(1);
  const [lastPurgeNote, setLastPurgeNote] = useState<string | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    if (!docKey) {
      setDoc(null);
      setValue(null);
      setDiff([]);
      setDirty(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/admin/cms/api/documents/${encodeURIComponent(docKey)}`,
        { cache: "no-store", signal },
      );
      const json = (await res.json()) as {
        ok?: boolean;
        document?: CmsDocumentDetail;
        diff?: CmsFieldDiff[];
        error?: string;
      };
      if (signal?.aborted) return;
      if (!res.ok || !json.ok || !json.document) {
        message.error(json.error || "加载内容失败");
        return;
      }
      setDoc(json.document);
      setDiff(json.diff ?? []);
      const base =
        json.document.submitted?.payload ??
        json.document.draft?.payload ??
        json.document.published?.payload ??
        null;
      setValue(base ? (structuredClone(base) as T) : null);
      setDirty(false);
      setPreviewNonce(previous => previous + 1);
    } catch {
      if (!signal?.aborted) message.error("加载内容失败，请检查网络后重试");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [docKey, message]);

  useCmsAssistantTarget(doc && doc.docKey === docKey ? { key: doc.docKey, title: doc.title, head: doc.head,
    blocked: dirty || loading || busy || Boolean(doc.submitted || doc.archived || doc.scheduledAt), reload: load } : undefined);

  useEffect(() => {
    if (hasSeed) return;
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, hasSeed]);

  const updateLocal = useCallback((updater: (prev: T) => T) => {
    setValue((prev) => (prev ? updater(prev) : prev));
    setDirty(true);
  }, []);

  const runCommand = useCallback(
    async (
      command: CmsCommand,
      successText?: string,
    ): Promise<CmsDocumentDetail | null> => {
      if (!docKey) return null;
      setBusy(true);
      try {
        const res = await fetch(
          `/admin/cms/api/documents/${encodeURIComponent(docKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(command),
          },
        );
        const json = (await res.json()) as {
          ok?: boolean;
          document?: CmsDocumentDetail;
          diff?: CmsFieldDiff[];
          revalidatedTags?: string[];
          cloudflarePurge?: {
            attempted: boolean;
            ok: boolean;
            purgedCount: number;
            error?: string;
          };
          error?: string;
        };
        if (!res.ok || !json.ok || !json.document) {
          message.error(json.error || "操作失败，请重试");
          return null;
        }
        setDoc(json.document);
        setDiff(json.diff ?? []);
        const base =
          json.document.submitted?.payload ??
          json.document.draft?.payload ??
          json.document.published?.payload ??
          null;
        setValue(base ? (structuredClone(base) as T) : null);
        setDirty(false);
        setPreviewNonce((n) => n + 1);
        if (successText) {
          message.success(successText);
        }

        if (json.revalidatedTags && json.revalidatedTags.length > 0) {
          const cf = json.cloudflarePurge;
          if (cf?.attempted && cf.ok) {
            setLastPurgeNote(`已上线并刷新全球 CDN 缓存（${cf.purgedCount} 页）`);
          } else {
            setLastPurgeNote("已上线，网站内容已即时生效");
          }
        }
        return json.document;
      } catch {
        message.error("未收到确认，核对最新版本后再试。未保存内容已保留。");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [docKey, message],
  );

  return {
    doc: doc?.docKey === docKey ? doc : null,
    diff,
    value,
    dirty,
    loading,
    busy,
    previewNonce,
    lastPurgeNote,
    reload: load,
    updateLocal,
    runCommand,
    bumpPreview: () => setPreviewNonce((n) => n + 1),
  };
}
