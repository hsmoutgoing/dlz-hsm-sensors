"use client";

import { translate, translateLabels } from '@/lib/new-fresh/translate';
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { confirmedReceipt, inquiryAttempt, type InquiryAttempt } from "@/lib/inquiries/submission";
import type { Subject } from "@/lib/inquiries/subject";
import type { CmsSiteLocale } from "@/lib/cms/types";
import { getNewFreshUiDict } from "@/lib/new-fresh/ui-i18n";
import styles from "../new-fresh.module.css";
import subStyles from "../subpages.module.css";
import { ArrowRightIcon, CheckIcon } from "../components/icons";

const topics = [
  { id: "other", intent: "other", en: "General inquiry", zh: "一般业务咨询" },
  { id: "datasheet", intent: "datasheet", en: "Request documentation", zh: "申请产品资料" },
  { id: "pilot", intent: "quote", en: "Pilot Survey (6–30 pts)", zh: "预约现场试点勘测（6–30 点）" },
  { id: "quote", intent: "quote", en: "Product Quote / RFQ", zh: "传感器选型与报价咨询" },
  { id: "support", intent: "support", en: "Ex ia & Technical Support", zh: "防爆认证与技术方案支持" },
  { id: "custom", intent: "custom", en: "Channel & OEM Partnership", zh: "渠道集成与 OEM 定制合作" },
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
  locale = "en", options, initialSelection, initialComparison, unavailable, intent, emailAddress,
}: {
  locale?: CmsSiteLocale;
  options: Subject[];
  initialSelection: string;
  initialComparison: Subject[];
  unavailable: boolean;
  intent?: string;
  emailAddress: string;
}) {
  const ui = getNewFreshUiDict(locale);
  const isZh = locale === "zh";
  const language = isZh ? "zh" : "en";

  const [selection, setSelection] = useState(initialSelection);
  const [comparison, setComparison] = useState(initialComparison);
  const subject = options.find(item => `${item.kind}:${item.key}` === selection);
  const [topicId, setTopicId] = useState(() =>
    topics.find(topic => topic.id === intent)?.id ?? (subject?.kind === "industry" ? "pilot" : subject ? "quote" : "other")
  );
  const [quantity, setQuantity] = useState("");
  const [temporary, setTemporary] = useState(false);
  const [regionIndex, setRegionIndex] = useState(0);
  const regions = isZh ? ["中国区", "东南亚", "欧洲", "中东与非洲", "美洲"]
    : translateLabels(["China / Asia-Pacific", "Southeast Asia", "Europe", "Middle East and Africa", "Americas"], locale);
  const sending = useRef(false);
  const attempt = useRef<InquiryAttempt | null>(null);
  const [fullName, setFullName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

  const activeTopic = topics.find(topic => topic.id === topicId) ?? topics[0];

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
    if (sending.current) return;
    if (fullName.trim().length < 2 || company.trim().length === 1 || message.trim().length < 10) {
      setErrorMsg(isZh ? "姓名和所填公司名称至少 2 个字符，需求描述至少 10 个字符。"
        : translate(locale, "Use at least 2 characters for your name and company (if supplied), and 10 for your message."));
      return;
    }
    sending.current = true;
    setSubmitting(true);
    setErrorMsg(null);
    let saved = false;
    try {
      const fields = {
        name: fullName.trim(), company: company.trim() || "Individual / Direct Inquiry",
        email: email.trim(), country: regions[regionIndex], phone: phone.trim(),
        intent: activeTopic.intent, locale,
        selection: subject ? { kind: subject.kind, key: subject.key } : undefined,
        compare: comparison.length ? comparison.map(item => item.key) : undefined,
        quantity: quantity.trim(), message: `[${translate(locale, activeTopic[language])}] ${message.trim()}`,
        website: "",
      };
      attempt.current = inquiryAttempt(attempt.current, fields);
      const requestId = attempt.current.id;
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ ...fields, requestId,
          elapsedMs: Date.now() - startedAtRef.current, turnstileToken: turnstileToken || undefined }),
      });
      const json = await res.json().catch(() => null);
      const receipt = confirmedReceipt(res, json, requestId);
      if (!receipt) {
        if (res.status === 422) {
          const errors = json?.fieldErrors;
          if (errors?.selection) setErrorMsg(isZh ? "无法确认关联产品，请更换或移除后重试。" : translate(locale, "Please change or remove the selected item and retry."));
          else if (errors?.email) setErrorMsg(isZh ? "请检查电子邮箱地址。" : translate(locale, "Check your email address."));
          else if (errors?.message) setErrorMsg(isZh ? "请检查需求描述的长度。" : translate(locale, "Please check the length of your message."));
          else setErrorMsg(isZh ? "请检查姓名、公司及联系方式后重试。" : translate(locale, "Check your name, company and contact details."));
        } else if (res.status === 403) {
          setErrorMsg(isZh ? "请重新完成人机验证再提交。" : translate(locale, "Complete the security check and retry."));
        } else if (res.status === 429) {
          setErrorMsg(isZh ? "提交过快或次数过多，请稍后重试。" : translate(locale, "Please wait before trying again."));
        } else {
          setErrorMsg(isZh ? "暂时无法确认提交，填写内容已保留。请重试或发邮件联系我们。" : translate(locale, "We could not confirm receipt. Your entries are still here. Retry or email us."));
        }
        return;
      }
      saved = true;
      setTemporary(receipt.temporary);
      setSubmittedRef(requestId);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setErrorMsg(isZh ? "网络异常，未能确认提交。请检查连接后重试或发邮件联系我们。"
        : translate(locale, "Could not confirm receipt. Check your connection and retry, or email us."));
    } finally {
      sending.current = false;
      setSubmitting(false);
      if (!saved && widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
        setTurnstileToken("");
      }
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
        <h2 className={styles.cardH3}>{temporary ? (isZh ? "本地测试记录已暂存" : translate(locale, "Saved in local test memory")) : ui.contactSuccessTitle}</h2>
        <p className={styles.sectionLead} style={{ marginTop: 0 }}>
          {temporary ? (isZh ? "仅供本地验收，重启后清除。" : translate(locale, "Test only. Cleared on restart.")) : ui.contactSuccessBody} ({translate(locale, activeTopic[language])} · {fullName} ·{" "}
          <code>{submittedRef}</code>)
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
          <button
            type="button"
            className={styles.pillPrimary}
            onClick={() => {
              attempt.current = null;
              setSubmittedRef(null);
              setQuantity("");
              setSelection("");
              setTopicId("other");
              setRegionIndex(0);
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
          <Link href="/new/products" className={styles.pillOutlineLight}>
            <span>{isZh ? "继续浏览产品" : translate(locale, "Browse products")}</span>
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

      <fieldset disabled={submitting} className={subStyles.inquiryInputs}>
        <div
          className={subStyles.inquiryTopicPills}
          role="group"
          aria-label={isZh ? "咨询类型" : translate(locale, "Inquiry topic")}
        >
          {topics.map((item) => {
            const active = item.id === topicId;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                className={`${subStyles.topicPillBtn} ${
                  active ? subStyles.topicPillBtnActive : ""
                }`}
                onClick={() => setTopicId(item.id)}
              >
                {translate(locale, item[language])}
              </button>
            );
          })}
        </div>

        <div className={`${subStyles.wtbField} ${subStyles.formFieldFull}`}>
          <label htmlFor="nf-subject" className={subStyles.wtbLabel}>
            {isZh ? "关联产品或解决方案" : translate(locale, "Product or solution")}
          </label>
          <select id="nf-subject" className={subStyles.wtbSelect} value={selection}
            onChange={event => { setSelection(event.target.value); setComparison([]); }}>
            <option value="">{isZh ? "不关联产品或方案" : translate(locale, "No product or solution selected")}</option>
            {options.map(item => {
              const id = `${item.kind}:${item.key}`;
              return <option key={id} value={id}>{item.kind === "model" ? `${item.key} · ` : ""}{item.name}</option>;
            })}
          </select>
          {unavailable && <p role="status">{isZh ? "部分原关联项当前不可用，请核对本次询价型号。" : translate(locale, "Some of the original selections are unavailable. Please review the models included in your request.")}</p>}
          {subject && <button className={subStyles.clearSubject} type="button" onClick={() => { setSelection(""); setComparison([]); }}>
            {isZh ? "移除关联" : translate(locale, "Remove selection")}
          </button>}
          {comparison.length > 0 && <div className={subStyles.selectionTools}>
            <span>{isZh ? "同批询价型号" : translate(locale, "Additional models")}</span>
            {comparison.map(item => <button key={item.key} type="button" className={subStyles.cataloguePill}
              aria-label={(isZh ? "移除 " : translate(locale, "Remove ")) + item.key}
              onClick={() => setComparison(previous => previous.filter(model => model.key !== item.key))}>{item.key} ×</button>)}
          </div>}
        </div>

        <div className={subStyles.formRowTwo}>
          <div className={subStyles.wtbField}>
            <label htmlFor="nf-name" className={subStyles.wtbLabel}>
              {isZh ? "您的姓名 *" : translate(locale, "Full name *")}
            </label>
            <input
              id="nf-name" maxLength={80}
              type="text"
              required
              minLength={2}
              className={subStyles.wtbInput}
              placeholder={isZh ? "例如：张工" : translate(locale, "Alex Chen")}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>

          <div className={subStyles.wtbField}>
            <label htmlFor="nf-company" className={subStyles.wtbLabel}>
              {isZh ? "单位 / 企业名称" : translate(locale, "Company / Organization")}
            </label>
            <input
              id="nf-company" maxLength={120}
              type="text"
              className={subStyles.wtbInput}
              placeholder={isZh ? "例如：某化工/能源集团" : translate(locale, "Industrial Process Plant Ltd.")}
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
        </div>

        <div className={subStyles.formRowTwo}>
          <div className={subStyles.wtbField}>
            <label htmlFor="nf-email" className={subStyles.wtbLabel}>
              {isZh ? "工作邮箱 *" : translate(locale, "Work email *")}
            </label>
            <input
              id="nf-email" maxLength={160}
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
              {isZh ? "联系电话 / 微信" : translate(locale, "Telephone")}
            </label>
            <input
              id="nf-phone" maxLength={40}
              type="tel"
              className={subStyles.wtbInput}
              placeholder="+86 138 ..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className={subStyles.formRowTwo}>
          <div className={subStyles.wtbField}>
            <label htmlFor="nf-region" className={subStyles.wtbLabel}>{isZh ? "所在大区 / 国家" : translate(locale, "Region")}</label>
            <select id="nf-region" className={subStyles.wtbSelect} value={regionIndex}
              onChange={event => setRegionIndex(Number(event.target.value))}>
              {regions.map((region, i) => <option key={i} value={i}>{region}</option>)}
            </select>
          </div>
          <div className={subStyles.wtbField}>
            <label htmlFor="nf-quantity" className={subStyles.wtbLabel}>{isZh ? "预计采购数量" : translate(locale, "Estimated quantity")}</label>
            <input id="nf-quantity" className={subStyles.wtbInput} maxLength={60} value={quantity}
              onChange={event => setQuantity(event.target.value)} />
          </div>
        </div>

        <div className={subStyles.formFieldFull}>
          <div className={subStyles.wtbField}>
            <label htmlFor="nf-message" className={subStyles.wtbLabel}>
              {isZh
                ? "监测设备类型、测点数、防爆区域或过程仪表选型需求 *"
                : translate(locale, "Equipment list, monitoring points, Ex zone, or sensor specifications *")}
            </label>
            <textarea
              id="nf-message" maxLength={3500}
              required
              minLength={10}
              className={subStyles.formTextarea}
              placeholder={
                isZh
                  ? "请填写设备类型（如化工机泵/风机/选煤筛）、预计测点数（如 8/15/30 点试点）、防爆等级或量程接口需求..."
                  : translate(locale, "Tell us about your rotating machinery, explosion-proof zone (Zone 0/1/20), wireless protocol (4G CAT1 / LoRa), or process range...")
              }
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>
      </fieldset>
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
          {errorMsg} <a href={`mailto:${emailAddress}`}>{emailAddress}</a>
        </p>
      )}

      <button type="submit" className={styles.pillPrimary} disabled={submitting}>
        <span>{submitting ? ui.contactSubmitting : errorMsg ? (isZh ? "重新提交" : translate(locale, "Retry")) : ui.contactSubmit}</span>
        <ArrowRightIcon size={18} />
      </button>
    </form>
  );
}
