import { currentModel } from '@/lib/catalogue/range';
import { NextResponse } from "next/server";
import { verifyTurnstileToken } from "@/lib/cms/cloudflare-edge";
import { contactSchema } from "@/lib/contact-schema";
import { getInquiryStore, type InquiryRecord } from "@/lib/inquiries/store";
import { resolveSubject } from "@/lib/inquiries/subject";
import { notifyNewInquiry } from "@/lib/inquiries/notify";
import { checkRateLimit } from "@/lib/inquiries/rate-limit";

export const runtime = "nodejs";

/** Minimum seconds a human plausibly needs to fill the form. */
const MIN_FILL_MS = 2500;

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  // Content-Type gate: reject anything that is not JSON before parsing.
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { ok: false, error: "Unsupported content type." },
      { status: 415 },
    );
  }

  // Body size gate — a legitimate RFQ is text, and the schema caps each
  // field, but rejecting an oversized body early avoids buffering it.
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 32_000) {
    return NextResponse.json({ ok: false, error: "Payload too large." }, { status: 413 });
  }

  const ip = clientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many submissions. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.max(limit.retryAfter, 1)) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (typeof key === "string" && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      { ok: false, error: "Please check the highlighted fields.", fieldErrors },
      { status: 422 },
    );
  }

  const data = parsed.data;

  // Honeypot: pretend success so a bot gets no signal about why it failed.
  if (data.website && data.website.length > 0) {
    return NextResponse.json({ ok: true, reference: "received" }, { status: 201 });
  }

  if (typeof data.elapsedMs === "number" && data.elapsedMs < MIN_FILL_MS) {
    return NextResponse.json({ ok: false, error: "Please wait a moment and retry." }, { status: 429, headers: { "Retry-After": "3" } });
  }

  const store = getInquiryStore();
  if (store.name === "unavailable") {
    return NextResponse.json({ ok: false, error: "Inquiry storage is unavailable. Please contact us directly." }, { status: 503 });
  }

  // Optional Cloudflare Turnstile verification (active & fail-closed whenever configured).
  const turnstileToken = (body as { turnstileToken?: unknown } | null)
    ?.turnstileToken;
  const turnstile = await verifyTurnstileToken({
    token: turnstileToken,
    remoteIp: ip,
    expectedAction: "contact",
  });
  if (!turnstile.ok) {
    return NextResponse.json(
      { ok: false, error: turnstile.error },
      { status: 403 },
    );
  }

  const subject = data.selection
    ? await resolveSubject(data.selection, data.locale ?? "en").catch(() => null)
    : null;
  if (data.selection && !subject) {
    return NextResponse.json({ ok: false, fieldErrors: { selection: "Please reselect or remove the item." } }, { status: 422 });
  }
  // Preserve the legacy table and notification templates. The source and full
  // display name accompany the message even for series that have no SKU.
  const compared = await Promise.all((data.compare ?? []).map(key => resolveSubject({ kind: "model", key }, data.locale ?? "en").catch(() => null)));
  if (compared.length && (subject?.kind !== "model" || compared.some(item => !item || item.category !== subject.category || item.key === subject.key)
    || new Set(compared.map(item => item?.key)).size !== compared.length)) {
    return NextResponse.json({ ok: false, fieldErrors: { selection: "Please reselect the compared models." } }, { status: 422 });
  }
  const message = (subject ? [subject, ...compared] : []).map(item => item && ("[" + item.source + "] " + (item.kind === "model" && compared.length ? item.key + " · " : "") + item.name))
    .filter(Boolean).concat(data.message).join("\n");
  if (message.length > 4000) {
    return NextResponse.json({ ok: false, fieldErrors: { message: "Please shorten the message." } }, { status: 422 });
  }
  const record: InquiryRecord = {
    id: data.requestId ?? crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    name: data.name,
    company: data.company,
    email: data.email,
    country: data.country ?? "",
    phone: data.phone ?? "",
    intent: data.intent,
    model: subject ? (subject.kind === "model" ? subject.key : "") : currentModel(data.model ?? ""),
    category: subject?.category ?? data.category ?? "",
    quantity: data.quantity ?? "",
    message,
    sourceIp: ip,
    userAgent: request.headers.get("user-agent") ?? "",
    status: "new",
  };

  let inserted: boolean;
  try {
    inserted = await store.create(record);
  } catch {
    console.error("[inquiry] persistence failed", { id: record.id, store: store.name });
    return NextResponse.json(
      { ok: false, error: "We could not confirm your request. Retry or contact us directly." },
      { status: 503 },
    );
  }

  // Only new, durable records should trigger an external sales notification.
  if (inserted && store.name !== "memory") {
    const notified = await notifyNewInquiry(record).catch(() => null);
    if (!notified || notified.errors.length > 0) {
      console.error("[inquiry] notification failed", { id: record.id, email: notified?.email, whatsapp: notified?.whatsapp });
    }
  }
  return NextResponse.json(
    { ok: true, reference: record.id, temporary: store.name === "memory" },
    { status: inserted ? 201 : 200, headers: { "Cache-Control": "no-store" } },
  );
}
