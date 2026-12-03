"use client";

import { useState } from "react";
import { useTranslations } from "@/lib/i18n/client";

/** Do not contact a third-party map provider until the visitor asks. */
export function FactoryMap({ address }: { address: string }) {
  const tx = useTranslations();
  const [open, setOpen] = useState(false);
  const query = encodeURIComponent(address);
  return (
    <div className="mt-4 border-t border-ink-200 pt-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <button type="button" aria-expanded={open} aria-controls="factory-map" onClick={() => setOpen(!open)} className="inline-flex min-h-11 items-center rounded-xs bg-brand-600 px-4 font-semibold text-white hover:bg-brand-700">
          {open ? tx("Hide map") : tx("Show Google map")}
        </button>
        <a href={`https://www.google.com/maps/search/?api=1&query=${query}`} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline underline-offset-4">{tx("Open in Google Maps")}</a>
      </div>
      <div id="factory-map">
        {open && <iframe title={tx("Factory address map")} src={`https://maps.google.com/maps?q=${query}&output=embed`} referrerPolicy="no-referrer" className="mt-4 h-64 w-full border-0" allowFullScreen />}
      </div>
    </div>
  );
}
