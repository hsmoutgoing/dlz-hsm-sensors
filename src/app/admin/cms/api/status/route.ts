import { NextResponse } from "next/server";
import {
  CMS_SANDBOX_ROLE_COOKIE,
  getCmsSessionInfo,
  isCmsLocalSandboxAllowed,
} from "@/lib/cms/auth";
import { getCloudflareStackStatus } from "@/lib/cms/cloudflare-edge";
import { getCmsDatabaseMode } from "@/lib/cms/database";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getCmsSessionInfo();
  if (!session.actor) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const cloudflare = getCloudflareStackStatus(getCmsDatabaseMode());
  return NextResponse.json({
    ok: true,
    session,
    cloudflare,
  });
}

/**
 * Local-only RBAC role switcher (editor <-> publisher) so teams can verify
 * the full submit -> review -> publish / reject flow without cloud credentials.
 */
export async function POST(request: Request) {
  if (!isCmsLocalSandboxAllowed()) {
    return NextResponse.json(
      { ok: false, error: "Role sandbox is disabled in production." },
      { status: 403 },
    );
  }
  let body: { role?: unknown };
  try {
    body = (await request.json()) as { role?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  const role = body.role === "editor" ? "editor" : "publisher";
  const res = NextResponse.json({ ok: true, role });
  res.cookies.set({
    name: CMS_SANDBOX_ROLE_COOKIE,
    value: role,
    httpOnly: true,
    sameSite: "strict",
    path: "/admin",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
