"use client";
import { confirmedReceipt, inquiryAttempt, type InquiryAttempt } from "@/lib/inquiries/submission";
import { useLocale, useTranslations } from "@/lib/i18n/client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Script from "next/script";
import {
  INTENTS,
  intentLabels,
  type ContactFormValues,
  type Intent,
} from "@/lib/contact-schema";
import { categories } from "@/lib/categories";
import { site } from "@/lib/site";

const shortcutIntents = ["quote", "custom", "datasheet", "support"] as const;
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

const subscribeToHydration = () => () => {};
const readClientHydration = () => true;
const readServerHydration = () => false;

interface FieldErrors {
  [key: string]: string;
}

interface ContactFormProps {
  /** Pre-selected intent from the query string. */
  initialIntent: Intent;
  /** Model code passed from a product page, prefilled and read-only-ish. */
  initialModel?: string;
  initialCategory?: string;
  showIntentShortcuts?: boolean;
}

const emptyValues: ContactFormValues = {
  name: "",
  company: "",
  email: "",
  country: "",
  phone: "",
  intent: "quote",
  model: "",
  category: "",
  quantity: "",
  message: "",
  website: "",
};

type State = "idle" | "submitting" | "success" | "error";

export function ContactForm({ initialIntent, initialModel, initialCategory, showIntentShortcuts }: ContactFormProps) {
  const tx = useTranslations();
  const isHydrated = useSyncExternalStore(subscribeToHydration, readClientHydration, readServerHydration);
  const initialValues: ContactFormValues = {
    ...emptyValues,
    intent: initialIntent,
    model: initialModel ?? "",
    category: initialCategory ?? "",
  };

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<State>("idle");
  const [formError, setFormError] = useState("");
  const isZh = useLocale() === "zh";
  const attempt = useRef<InquiryAttempt | null>(null);
  const [temporary, setTemporary] = useState(false);
  const [reference, setReference] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const mountedAt = useRef<number>(0);
  const errorSummary = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);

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
    mountedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (state !== "success") {
      mountTurnstile();
    }
  }, [state]);

  useEffect(() => {
    setValues((prev) => ({ ...prev, intent: initialIntent }));
  }, [initialIntent]);

  function update<K extends keyof ContactFormValues>(key: K, value: ContactFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key as string]) return prev;
      const next = { ...prev };
      delete next[key as string];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "submitting") return;

    setState("submitting");
    setFormError("");
    setErrors({});

    try {
      attempt.current = inquiryAttempt(attempt.current, values);
      const requestId = attempt.current.id;
      const response = await fetch("/api/inquiries", {
        signal: AbortSignal.timeout(30_000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          requestId,
          elapsedMs: Date.now() - (mountedAt.current || Date.now()),
          turnstileToken: turnstileToken || undefined,
        }),
      });

      const payload: unknown = await response.json().catch(() => null);

      const receipt = confirmedReceipt(response, payload, requestId);
      if (!receipt) {
        const data = payload as { error?: string; fieldErrors?: FieldErrors } | null;
        if (data?.fieldErrors) {
          setErrors(data.fieldErrors);
          // Move focus to the summary so a screen reader announces the problem.
          requestAnimationFrame(() => errorSummary.current?.focus());
        }
        setFormError(data?.error ?? "Something went wrong. Please email us directly.");
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          setTurnstileToken("");
        }
        setState("error");
        return;
      }

      setReference(receipt.reference);
      setTemporary(receipt.temporary);
      setState("success");
    } catch {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
        setTurnstileToken("");
      }
      setFormError(
        "We could not reach the server. Check your connection and try again, or email us directly.",
      );
      setState("error");
    }
  }

  if (state === "success") {
    return (
      <div className="rounded-lg border border-ink-200 bg-white p-8 sm:p-10">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M4 10.5l4 4 8-9"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h2 className="mt-5 text-2xl font-semibold tracking-tight text-ink-900">
          {temporary ? (isZh ? "本地测试记录已暂存" : "Saved in local test memory") : tx("Enquiry received")} </h2>
        {temporary ? (
          <p>{isZh ? "仅供本地验收，重启后清除。" : "Test only. Cleared on restart."}</p>
        ) : (
        <p className="mt-3 max-w-lg text-[14.5px] leading-relaxed text-ink-600">
          {tx("Thank you — your request is with our engineering team. We will reply to")} {tx(" ")} 
          <span className="font-medium text-ink-900">{values.email}</span> {tx("with a model recommendation and a price.")} </p>
        )}
        {reference && (
          <p className="mt-5 rounded border border-ink-200 bg-ink-50 px-4 py-3 font-mono text-[12px] text-ink-600">
            {tx("Reference:")} <span className="text-ink-900">{reference.slice(0, 8)}</span>
          </p>
        )}
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/products"
            className="rounded border border-ink-300 px-5 py-3 text-[14px] font-medium text-ink-800 transition-colors hover:border-ink-400 hover:bg-ink-50"
          >
            {tx("Continue browsing")} </Link>
          <button
            type="button"
            onClick={() => {
              attempt.current = null;
              setValues(initialValues);
              setReference("");
              setTurnstileToken("");
              widgetIdRef.current = null;
              setState("idle");
              mountedAt.current = Date.now();
            }}
            className="rounded px-5 py-3 text-[14px] font-medium text-brand-600 transition-colors hover:text-brand-700"
          >
            {tx("Send another enquiry")} </button>
        </div>
      </div>
    );
  }

  const form = (
    <form method="post" action="/api/inquiries" onSubmit={handleSubmit} noValidate hidden={!isHydrated} className="rounded-lg border border-ink-200 bg-white">
      {formError && (
        <div
          ref={errorSummary}
          tabIndex={-1}
          role="alert"
          className="border-b border-signal-400/40 bg-signal-400/10 px-6 py-4 text-[13.5px] leading-relaxed text-ink-900"
        >
          {tx(formError)}
        </div>
      )}

      <div className="space-y-5 p-6 sm:p-8">
        {/* Intent */}
        <fieldset>
          <legend className="text-[12.5px] font-medium text-ink-800">
            {tx("What do you need?")} </legend>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {INTENTS.map((intent) => (
              <label
                key={intent}
                className={
                  values.intent === intent
                    ? "cursor-pointer rounded border border-brand-600 bg-brand-600 px-3 py-1.5 text-[12.5px] font-medium text-white"
                    : "cursor-pointer rounded border border-ink-300 bg-white px-3 py-1.5 text-[12.5px] text-ink-600 transition-colors hover:border-brand-400 hover:text-brand-700"
                }
              >
                <input
                  type="radio"
                  name="intent"
                  value={intent}
                  checked={values.intent === intent}
                  onChange={() => update("intent", intent)}
                  className="sr-only"
                />
                {tx(intentLabels[intent])}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label={tx("Name")} 
            name="name"
            required
            value={values.name}
            error={errors.name}
            autoComplete="name"
            onChange={(v) => update("name", v)}
          />
          <Field
            label={tx("Company")} 
            name="company"
            required
            value={values.company}
            error={errors.company}
            autoComplete="organization"
            onChange={(v) => update("company", v)}
          />
          <Field
            label={tx("Work email")} 
            name="email"
            type="email"
            required
            value={values.email}
            error={errors.email}
            autoComplete="email"
            onChange={(v) => update("email", v)}
          />
          <Field
            label={tx("Phone / WhatsApp")} 
            name="phone"
            type="tel"
            value={values.phone ?? ""}
            error={errors.phone}
            autoComplete="tel"
            onChange={(v) => update("phone", v)}
          />
          <Field
            label={tx("Country")} 
            name="country"
            value={values.country ?? ""}
            error={errors.country}
            autoComplete="country-name"
            onChange={(v) => update("country", v)}
          />
          <Field
            label={tx("Quantity required")} 
            name="quantity"
            value={values.quantity ?? ""}
            error={errors.quantity}
            placeholder={tx("e.g. 5 pcs, or 1 sample")} 
            onChange={(v) => update("quantity", v)}
          />
          <Field
            label={tx("Model reference")} 
            name="model"
            value={values.model ?? ""}
            error={errors.model}
            placeholder={tx("e.g. HSM10")} 
            onChange={(v) => update("model", v)}
          />
          <label className="block">
            <span className="text-[12.5px] font-medium text-ink-800">{tx("Product family")} </span>
            <select
              name="category"
              value={values.category ?? ""}
              onChange={(e) => update("category", e.target.value)}
              className="mt-1.5 w-full rounded border border-ink-300 bg-white px-3 py-2.5 text-[13.5px] text-ink-900 focus:border-brand-500 focus:outline-none"
            >
              <option value="">{tx("Not sure / other")} </option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {tx(c.name)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block">
          <span className="text-[12.5px] font-medium text-ink-800">
            {tx("Process conditions or message")} <span className="ml-1 text-signal-500" aria-hidden="true">
              *
            </span>
          </span>
          <textarea
            name="message"
            required
            rows={6}
            value={values.message}
            onChange={(e) => update("message", e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "message-error" : "message-hint"}
            placeholder={tx("Medium, temperature, pressure, pipe or vessel size, and the signal your control system accepts. A drawing or photo of the existing installation helps.")} 
            className={`mt-1.5 w-full resize-y rounded border px-3 py-2.5 text-[13.5px] leading-relaxed text-ink-900 placeholder:text-ink-400 focus:outline-none ${
              errors.message
                ? "border-red-500 focus:border-red-500"
                : "border-ink-300 focus:border-brand-500"
            }`}
          />
          {errors.message ? (
            <span id="message-error" className="mt-1.5 block text-[12px] text-red-600">
              {tx(errors.message)}
            </span>
          ) : (
            <span id="message-hint" className="mt-1.5 block text-[12px] text-ink-500">
              {tx("The more of this you can give, the more precise the answer.")} </span>
          )}
        </label>

        {/* Honeypot — visually hidden, never announced */}
        <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
          <label>
            {tx("Website")} <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={values.website ?? ""}
              onChange={(e) => update("website", e.target.value)}
            />
          </label>
        </div>

        {TURNSTILE_SITE_KEY && (
          <div>
            <Script
              src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
              strategy="afterInteractive"
              onLoad={mountTurnstile}
            />
            <div ref={widgetRef} />
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-ink-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-sm text-[12px] leading-relaxed text-ink-500">
            {tx("We use your details only to answer this enquiry. See the")} {tx(" ")} 
            <Link href="/privacy" className="underline underline-offset-2 hover:text-brand-600">
              {tx("privacy notice")} </Link>
            .
          </p>
          <button
            type="submit"
            disabled={state === "submitting"}
            className="shrink-0 rounded bg-brand-600 px-6 py-3.5 text-[14.5px] font-medium text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {tx(state === "submitting" ? "Sending…" : "Send enquiry")}
          </button>
        </div>
      </div>
    </form>
  );

  return (
    <>
      {!isHydrated && (
        <p className="rounded-lg border border-ink-200 bg-white p-6">
          <a className="font-medium text-brand-700 underline underline-offset-4" href={`mailto:${site.contact.email}`}>
            {tx("Email an engineer")} · {site.contact.email}
          </a>
        </p>
      )}
      {showIntentShortcuts && (
        <nav aria-label={tx("What do you need?")} className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-brand-700 underline-offset-4">
          {shortcutIntents.map((intent) => (
            <Link
              key={intent}
              href={{
                pathname: "/contact",
                query: initialModel ? { intent, model: initialModel } : { intent },
                hash: "enquiry",
              }}
              aria-disabled={state === "submitting" || undefined}
              onNavigate={(event) => {
                if (state === "submitting") {
                  event.preventDefault();
                  return;
                }
                update("intent", intent);
              }}
              className="py-2 underline aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
            >
              {tx(intent === "custom" ? "Custom engineering" : intentLabels[intent])}
            </Link>
          ))}
        </nav>
      )}
      {form}
    </>
  );
}

interface FieldProps {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  autoComplete?: string;
}

function Field({
  label,
  name,
  value,
  onChange,
  error,
  type = "text",
  required = false,
  placeholder,
  autoComplete,
}: FieldProps) {
  const tx = useTranslations();

  return (
    <label className="block">
      <span className="text-[12.5px] font-medium text-ink-800">
        {tx(label)}
        {required && (
          <span className="ml-1 text-signal-500" aria-hidden="true">
            *
          </span>
        )}
        {required && <span className="sr-only"> {tx("(required)")} </span>}
      </span>
      <input
        type={type}
        name={name}
        value={value}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`mt-1.5 w-full rounded border px-3 py-2.5 text-[13.5px] text-ink-900 placeholder:text-ink-400 focus:outline-none ${
          error ? "border-red-500 focus:border-red-500" : "border-ink-300 focus:border-brand-500"
        }`}
      />
      {error && (
        <span id={`${name}-error`} className="mt-1.5 block text-[12px] text-red-600">
          {tx(error)}
        </span>
      )}
    </label>
  );
}
