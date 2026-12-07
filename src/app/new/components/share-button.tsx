"use client";

import { useState } from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import subStyles from "../subpages.module.css";
import { CheckIcon, ShareIcon } from "./icons";

export function ShareArticleButton({
  locale = "en",
}: {
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const [copied, setCopied] = useState(false);

  function handleShare() {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }).catch(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      });
    } else {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <button
      type="button"
      className={subStyles.shareBtn}
      onClick={handleShare}
      aria-label={ui.copyLink}
    >
      {copied ? <CheckIcon size={18} /> : <ShareIcon size={20} />}
      <span>{copied ? ui.copied : ""}</span>
    </button>
  );
}
