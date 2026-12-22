"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AssistantDrawer, type ProductAssistantTarget } from "@/app/admin/catalogue/assistant-drawer";
import type { CatalogueState } from "@/lib/catalogue/types";

type ProductRegistration = {
  target?: ProductAssistantTarget;
  onSaved: (sku: string, state?: CatalogueState) => void;
  onUncertain: (sku?: string) => void;
};
export type CmsAssistantTarget = { key: string; title: string; head: string; blocked: boolean; reload: () => Promise<void> };
const Workspace = createContext<{
  guards: Map<symbol, boolean>;
  setProduct: (record: ProductRegistration | undefined) => void;
  setCms: (name: string, record?: CmsAssistantTarget) => void;
  confirm: () => boolean;
} | null>(null);

export function AdminWorkspace({ children, assistant, publisher }: { children: ReactNode; assistant: boolean; publisher: boolean }) {
  const guards = useRef(new Map<symbol, boolean>()).current;
  const [product, setProduct] = useState<ProductRegistration>();
  const [documents, setDocuments] = useState<Record<string, CmsAssistantTarget>>({});
  const setCms = useCallback((name: string, record?: CmsAssistantTarget) => {
    setDocuments(previous => {
      if (record) return { ...previous, [name]: record };
      if (!previous[name]) return previous;
      const next = { ...previous };
      delete next[name];
      return next;
    });
  }, []);
  const confirm = () => ![...guards.values()].some(Boolean) || window.confirm("有未保存的修改。确定离开当前内容？");
  useEffect(() => {
    function protect(event: BeforeUnloadEvent) {
      if (![...guards.values()].some(Boolean)) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [guards]);
  return <Workspace.Provider value={{ guards, setProduct, setCms, confirm }}>
    {children}
    {assistant && <AssistantDrawer publisher={publisher} target={product?.target} cmsTargets={Object.values(documents)}
      onSaved={(sku, state) => product?.onSaved(sku, state)} onUncertain={sku => product?.onUncertain(sku)} />}
  </Workspace.Provider>;
}

export function useAdminLeave() {
  return useContext(Workspace)?.confirm ?? (() => true);
}

export function useAdminDirty(dirty: boolean) {
  const guards = useContext(Workspace)?.guards;
  const id = useRef(Symbol());
  useEffect(() => {
    const marker = id.current;
    guards?.set(marker, dirty);
    return () => { guards?.delete(marker); };
  }, [guards, dirty]);
}

export function RegisterProductAssistant(props: ProductRegistration) {
  const setProduct = useContext(Workspace)?.setProduct;
  const callbacks = useRef(props);
  callbacks.current = props;
  const { sku, model, head, blockedReason } = props.target ?? {};
  useEffect(() => {
    setProduct?.({ target: sku && head && model ? { sku, model, head, blockedReason: blockedReason ?? "" } : undefined,
      onSaved: (key, state) => callbacks.current.onSaved(key, state), onUncertain: key => callbacks.current.onUncertain(key) });
    return () => setProduct?.(undefined);
  }, [setProduct, sku, model, head, blockedReason]);
  return null;
}

export function useCmsAssistantTarget(record: CmsAssistantTarget | undefined) {
  const setCms = useContext(Workspace)?.setCms;
  const current = useRef(record);
  current.current = record;
  const { key, title, head, blocked } = record ?? {};
  useEffect(() => {
    if (!key || !title || !head || !setCms) return;
    setCms(key, { key, title, head, blocked: Boolean(blocked), reload: async () => {
      if (current.current?.key === key && !current.current.blocked) await current.current.reload();
    } });
    return () => setCms(key);
  }, [setCms, key, title, head, blocked]);
}
