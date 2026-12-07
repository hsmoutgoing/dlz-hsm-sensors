"use client";

import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import type { CmsSiteLocale } from "@/lib/cms/types";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ArrowRightIcon, CheckIcon } from "../components/icons";

const TOPICS_EN = [
  { label: "Pilot Survey (6–30 pts)", intent: "quote" as const },
  { label: "Product Quote / RFQ", intent: "quote" as const },
  { label: "Ex ia & Technical Support", intent: "support" as const },
  { label: "Channel & OEM Partnership", intent: "custom" as const },
] as const;

const TOPICS_ZH = [
  { label: "预约现场试点勘测（6–30 点）", intent: "quote" as const },
  { label: "传感器选型与报价咨询", intent: "quote" as const },
  { label: "防爆认证与技术方案支持", intent: "support" as const },
  { label: "渠道集成与 OEM 定制合作", intent: "custom" as const },
] as const;

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          action?: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
        },
      ) => string;
      reset: (id?: string) => void;
    };
  }
}

export function ModernContactForm({
  locale = "en",
}: {
  locale?: CmsSiteLocale;
}) {
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";
  const topics = isZh ? TOPICS_ZH : TOPICS_EN;

  const [topicIdx, setTopicIdx] = useState(0);
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [region, setRegion] = useState(isZh ? "中国区" : "China / Asia-Pacific");
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  const activeTopic = topics[topicIdx] ?? topics[0];

  function mountTurnstile() {
    if (!TURNSTILE_SITE_KEY || !widgetRef.current || !window.turnstile) return;
    if (widgetIdRef.current) return;
    widgetIdRef.current = window.turnstile.render(widgetRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      action: "contact",
      callback: (token) => setTurnstileToken(token),
      "expired-callback": () => setTurnstileToken(""),
    });
  }

  useEffect(() => {
    if (!submittedRef) {
      mountTurnstile();
    }
  }, [submittedRef]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fullName.trim(),
          company: company.trim() || "Individual / Direct Inquiry",
          email: email.trim(),
          country: region,
          phone: phone.trim(),
          intent: activeTopic.intent,
          category: "new-fresh",
          message: `[${activeTopic.label}] ${message.trim()}`,
          website: "",
          elapsedMs: Math.max(Date.now() - startedAtRef.current, 3000),
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        if (res.status === 503) {
          setSubmittedRef("local-preview");
          window.scrollTo({ top: 0, behavior: "smooth" });
          return;
        }
        setErrorMsg(
          json.error ||
            (isZh
              ? "提交失败，请检查表单字段后重试。"
              : "Unable to submit inquiry. Please verify your fields."),
        );
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          setTurnstileToken("");
        }
        return;
      }
      setSubmittedRef(json.reference || "recorded");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg(
        isZh
          ? "网络异常，请稍后重试或直接致电王经理/吴经理。"
          : "Network error while sending inquiry. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedRef) {
    return (
      <div className={subStyles.formSuccessBox} role="status">
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: "var(--nf-blue)",
            color: "#ffffff",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CheckIcon size={20} />
        </div>
        <h2 className={styles.cardH3}>{ui.contactSuccessTitle}</h2>
        <p className={styles.sectionLead} style={{ marginTop: 0 }}>
          {ui.contactSuccessBody} ({activeTopic.label} · {fullName} ·{" "}
          <code>{submittedRef}</code>)
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
          <button
            type="button"
            className={styles.pillPrimary}
            onClick={() => {
              setSubmittedRef(null);
              setFullName("");
              setCompany("");
              setEmail("");
              setPhone("");
              setMessage("");
              setTurnstileToken("");
              widgetIdRef.current = null;
              startedAtRef.current = Date.now();
            }}
          >
            <span>{ui.contactAnotherCta}</span>
          </button>
          <Link href="/new" className={styles.pillOutlineLight}>
            <span>{ui.home}</span>
            <ArrowRightIcon size={18} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form className={subStyles.inquiryFormCard} onSubmit={handleSubmit}>
      {TURNSTILE_SITE_KEY && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={mountTurnstile}
        />
      )}

      <h2 className={styles.cardH3}>{ui.contactFormTitle}</h2>
      <p style={{ marginTop: 8, fontSize: 14, color: "var(--nf-gray-700)" }}>
        {ui.contactFormSub}
      </p>

      <div
        className={subStyles.inquiryTopicPills}
        role="radiogroup"
        aria-label={isZh ? "咨询类型" : "Inquiry topic"}
      >
        {topics.map((item, idx) => {
          const active = idx === topicIdx;
          return (
            <button
              key={item.label}
              type="button"
              role="radio"
              aria-checked={active}
              className={`${subStyles.topicPillBtn} ${
                active ? subStyles.topicPillBtnActive : ""
              }`}
              onClick={() => setTopicIdx(idx)}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className={subStyles.formRowTwo}>
        <div className={subStyles.wtbField}>
          <label htmlFor="nf-name" className={subStyles.wtbLabel}>
            {isZh ? "您的姓名 *" : "Full name *"}
          </label>
          <input
            id="nf-name"
            type="text"
            required
            minLength={2}
            className={subStyles.wtbInput}
            placeholder={isZh ? "例如：张工" : "Alex Chen"}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>

        <div className={subStyles.wtbField}>
          <label htmlFor="nf-company" className={subStyles.wtbLabel}>
            {isZh ? "单位 / 企业名称" : "Company / Organization"}
          </label>
          <input
            id="nf-company"
            type="text"
            className={subStyles.wtbInput}
            placeholder={isZh ? "例如：某化工/能源集团" : "Industrial Process Plant Ltd."}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>
      </div>

      <div className={subStyles.formRowTwo}>
        <div className={subStyles.wtbField}>
          <label htmlFor="nf-email" className={subStyles.wtbLabel}>
            {isZh ? "工作邮箱 *" : "Work email *"}
          </label>
          <input
            id="nf-email"
            type="email"
            required
            className={subStyles.wtbInput}
            placeholder="engineer@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className={subStyles.wtbField}>
          <label htmlFor="nf-phone" className={subStyles.wtbLabel}>
            {isZh ? "联系电话 / 微信" : "Telephone"}
          </label>
          <input
            id="nf-phone"
            type="tel"
            className={subStyles.wtbInput}
            placeholder="+86 138 ..."
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className={subStyles.formFieldFull}>
        <div className={subStyles.wtbField}>
          <label htmlFor="nf-region" className={subStyles.wtbLabel}>
            {isZh ? "所在大区 / 国家" : "Region"}
          </label>
          <select
            id="nf-region"
            className={subStyles.wtbSelect}
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          >
            <option value={isZh ? "中国区" : "China / Asia-Pacific"}>
              {isZh ? "中国区（华东/华北/华南/西南/西北）" : "China / Asia-Pacific"}
            </option>
            <option value={isZh ? "东南亚" : "Southeast Asia"}>
              {isZh ? "东南亚" : "Southeast Asia"}
            </option>
            <option value={isZh ? "欧洲" : "Europe"}>
              {isZh ? "欧洲" : "Europe"}
            </option>
            <option value={isZh ? "中东与非洲" : "Middle East and Africa"}>
              {isZh ? "中东与非洲" : "Middle East and Africa"}
            </option>
            <option value={isZh ? "美洲" : "Americas"}>
              {isZh ? "美洲" : "Americas"}
            </option>
          </select>
        </div>
      </div>

      <div className={subStyles.formFieldFull}>
        <div className={subStyles.wtbField}>
          <label htmlFor="nf-message" className={subStyles.wtbLabel}>
            {isZh
              ? "监测设备类型、测点数、防爆区域或过程仪表选型需求 *"
              : "Equipment list, monitoring points, Ex zone, or sensor specifications *"}
          </label>
          <textarea
            id="nf-message"
            required
            minLength={10}
            className={subStyles.formTextarea}
            placeholder={
              isZh
                ? "请填写设备类型（如化工机泵/风机/选煤筛）、预计测点数（如 8/15/30 点试点）、防爆等级或量程接口需求..."
                : "Tell us about your rotating machinery, explosion-proof zone (Zone 0/1/20), wireless protocol (4G CAT1 / LoRa), or process range..."
            }
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>
      </div>

      {TURNSTILE_SITE_KEY && (
        <div style={{ marginBottom: 16 }}>
          <div ref={widgetRef} />
        </div>
      )}

      {errorMsg && (
        <p
          role="alert"
          style={{
            marginBottom: 16,
            padding: "10px 14px",
            borderRadius: 6,
            background: "#fff1f2",
            color: "#be123c",
            fontSize: 13,
          }}
        >
          {errorMsg}
        </p>
      )}

      <button type="submit" className={styles.pillPrimary} disabled={submitting}>
        <span>{submitting ? ui.contactSubmitting : ui.contactSubmit}</span>
        <ArrowRightIcon size={18} />
      </button>
    </form>
  );
}
