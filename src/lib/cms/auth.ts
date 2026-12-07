import "server-only";
import { cookies } from "next/headers";
import {
  adminCookie,
  isAdminConfigured,
  isValidSession,
} from "@/lib/inquiries/admin-auth";
import type { CmsActor, CmsRole } from "./types";

export const CMS_SANDBOX_ROLE_COOKIE = "hsm_cms_sandbox_role";

/**
 * `/admin/cms` currently runs in open-access mode (no password gate) as
 * requested by the owner, while keeping the Editor/Publisher role switcher
 * active. Set `CMS_REQUIRE_AUTH=true` (+ `ADMIN_PASSWORD`) at any time to
 * enable mandatory password sign-in without code changes.
 *
 * Existing `/admin/inquiries` and `/admin/catalogue` authentication policies
 * are completely independent and unchanged.
 */
export function isCmsAuthRequired(): boolean {
  return process.env.CMS_REQUIRE_AUTH?.trim().toLowerCase() === "true";
}

export function isCmsLocalSandboxAllowed(): boolean {
  return !isCmsAuthRequired();
}

export async function getCmsActor(): Promise<CmsActor | null> {
  const jar = await cookies();

  if (isCmsAuthRequired()) {
    if (!isAdminConfigured()) return null;
    const token = jar.get(adminCookie.name)?.value;
    if (isValidSession(token)) {
      return {
        id: "hsm-admin",
        label: "HSM 管理员",
        role: "publisher",
        source: "human",
      };
    }
    return null;
  }

  const rawRole = jar.get(CMS_SANDBOX_ROLE_COOKIE)?.value;
  const role: CmsRole = rawRole === "editor" ? "editor" : "publisher";
  return {
    id: role === "editor" ? "cms-open-editor" : "cms-open-publisher",
    label: role === "editor" ? "编辑员 (Editor)" : "发布员 (Publisher)",
    role,
    source: "human",
  };
}

export interface CmsSessionInfo {
  actor: CmsActor | null;
  sandboxMode: boolean;
  requiresAdminSignIn: boolean;
}

export async function getCmsSessionInfo(): Promise<CmsSessionInfo> {
  const actor = await getCmsActor();
  const sandboxMode = isCmsLocalSandboxAllowed();
  return {
    actor,
    sandboxMode,
    requiresAdminSignIn: !actor && isCmsAuthRequired() && isAdminConfigured(),
  };
}
