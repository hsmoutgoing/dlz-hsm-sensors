"use client";

import { useEffect, useRef, useState } from "react";
import type { ProductView } from "@/lib/product-media";
import type { ViewerHandle } from "./product-viewer-scene";

const levels = ["Below the reed", "At the reed", "Above the reed"] as const;
const button = "rounded border border-ink-300 bg-white px-3 py-2 text-sm font-medium text-ink-900 hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600";

export function ProductViewer({ view, model }: { view: ProductView; model: string }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [level, setLevel] = useState(0);
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<ViewerHandle | null>(null);
  const schematic = view.kind === "reed-switch";

  useEffect(() => {
    if (!open || !host.current) return;
    const element = host.current;
    let active = true;
    import("./product-viewer-scene").then(({ mountViewer }) => {
      if (active) api.current = mountViewer(element, view, (result) => { if (active) setState(result); });
    }).catch(() => { if (active) setState("failed"); });
    return () => { active = false; api.current?.dispose(); api.current = null; };
  }, [open, view]);

  function toggle() {
    if (!open) { setState("loading"); setLevel(0); }
    setOpen(!open);
  }

  return (
    <div lang="en" className="mt-5 border-t border-ink-200 pt-5">
      <h3 className="text-lg font-semibold text-ink-900">{schematic ? "Follow the float" : `${model} model view`}</h3>
      <p className="my-3 max-w-prose text-sm leading-relaxed text-ink-700">{schematic
        ? "A magnetic float rides the guide rod. At the marked position its magnet closes a sealed reed contact; away from that position the contact is open. This schematic shows one set-point, not dimensional CAD."
        : `${view.description} Revision: ${view.revision}. Visual reference only; not dimensional CAD.`}</p>
      <button type="button" className={button} aria-expanded={open} onClick={toggle}>{open ? "Close 3D view" : schematic ? "Open interactive 3D schematic" : "Open 3D model"}</button>
      {open && <div className="mt-4">
        <div ref={host} aria-hidden="true" className={state === "failed" ? "hidden" : "h-80 w-full overflow-hidden rounded bg-[#edf4f6]"} />
        <p role="status" className="mt-2 text-sm text-ink-700">{state === "failed"
          ? "The 3D view is unavailable. The catalogue image and description remain available."
          : state === "loading" ? "Loading 3D view…" : "Drag to orbit, or use the view buttons."}</p>
        {state === "ready" && <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={button} onClick={() => api.current?.turn(-1)}>Rotate left</button>
          <button type="button" className={button} onClick={() => api.current?.turn(1)}>Rotate right</button>
          <button type="button" className={button} onClick={() => api.current?.reset()}>Reset view</button>
        </div>}
        {schematic && <fieldset className="mt-4"><legend className="text-sm font-semibold">Liquid surface</legend>
          <div className="mt-2 flex flex-wrap gap-2">{levels.map((label, i) => <button type="button" key={label} aria-pressed={i === level} className={`${button} aria-pressed:border-brand-700 aria-pressed:bg-brand-50`} onClick={() => { setLevel(i); api.current?.level(i); }} disabled={state === "loading"}>{label}</button>)}</div>
          <p aria-live="polite" className="mt-3 text-sm text-ink-700">{["Contact open: the float is below the marked reed.", "Contact closed: the float magnet is aligned with the reed.", "Contact open: the float has passed above the reed."][level]}</p>
        </fieldset>}
      </div>}
    </div>
  );
}
