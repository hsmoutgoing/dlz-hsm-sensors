"use client";

import { message } from "antd";
import { useCallback, useEffect, useState } from "react";
import type { CmsFieldDiff } from "@/lib/cms/diff";
import type { CmsCommand, CmsDocumentDetail } from "@/lib/cms/types";

export function useCmsDocument<T extends object>(
  docKey: string | null,
  initialDoc?: CmsDocumentDetail | null,
  initialDiff?: CmsFieldDiff[],
) {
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
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(1);
  const [lastPurgeNote, setLastPurgeNote] = useState<string | null>(null);

  const load = useCallback(async () => {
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
        { cache: "no-store" },
      );
      const json = (await res.json()) as {
        ok?: boolean;
        document?: CmsDocumentDetail;
        diff?: CmsFieldDiff[];
        error?: string;
      };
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
    } finally {
      setLoading(false);
    }
  }, [docKey]);

  useEffect(() => {
    if (hasSeed) return;
    load();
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
          if (res.status === 409) {
            await load();
          }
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
      } finally {
        setBusy(false);
      }
    },
    [docKey, load],
  );

  return {
    doc,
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
