import 'server-only';

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { CatalogueActor } from '@/lib/catalogue/types';

export const managedSessionSeconds = 15 * 60;
export const challengeSeconds = 2 * 60;

type Config = { authUrl: string; publishableKey: string; cookieKey: Buffer };
type VerifiedIdentity = { actor: CatalogueActor; aal2: boolean; totpFactorIds: string[] };
type Purpose = 'session' | 'mfa';
type Grant = { token: string; expiresAt: number };
type Challenge = Grant & { factorId: string; challengeId: string; subject: string };

const uuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

function object(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function jwtClaims(jwt: string): Record<string, unknown> | null {
  const segments = jwt.split('.');
  if (segments.length !== 3 || !segments.every((part) => /^[\w-]+$/.test(part))) return null;
  try {
    return object(JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8')));
  } catch {
    return null;
  }
}

export function managedConfig(): Config | null {
  if (process.env.NODE_ENV !== 'production' || process.env.CATALOGUE_AUTH_ENABLED !== 'true') return null;
  const url = process.env.CATALOGUE_AUTH_SUPABASE_URL;
  const publishableKey = process.env.CATALOGUE_AUTH_SUPABASE_KEY;
  const key = process.env.CATALOGUE_AUTH_SESSION_SECRET;
  if (!url || !publishableKey || !key || !/^[\da-f]{64}$/i.test(key)) return null;
  // Accept only public keys, never a Supabase secret key or service-role JWT.
  if (!/^sb_publishable_[\w-]+$/.test(publishableKey) && jwtClaims(publishableKey)?.role !== 'anon') return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password
      || parsed.pathname !== '/' || parsed.search || parsed.hash) return null;
    return { authUrl: `${parsed.origin}/auth/v1`, publishableKey, cookieKey: Buffer.from(key, 'hex') };
  } catch {
    return null;
  }
}

async function authRequest(config: Config, path: string, token?: string, body?: object): Promise<Response | null> {
  try {
    return await fetch(`${config.authUrl}${path}`, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      headers: {
        apikey: config.publishableKey,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    });
  } catch {
    return null;
  }
}

async function json(response: Response | null) {
  return response?.ok ? object(await response.json().catch(() => null)) : null;
}

function expiresAt(claims: Record<string, unknown>, limit: number): number {
  return typeof claims.exp === 'number' && Number.isSafeInteger(claims.exp)
    ? Math.min(claims.exp * 1000, Date.now() + limit * 1000)
    : 0;
}

async function verifyIdentity(config: Config, token: string): Promise<VerifiedIdentity | null> {
  const claims = jwtClaims(token);
  if (!claims || expiresAt(claims, managedSessionSeconds) <= Date.now()) return null;

  // /user validates the exact bearer token with GoTrue. Only use its live app
  // metadata for authorization; the now-verified token supplies its session AAL.
  const user = await json(await authRequest(config, '/user', token));
  const role = object(user?.app_metadata)?.catalogue_role;
  if (!user || typeof user.id !== 'string' || !uuid.test(user.id) || user.id !== claims.sub
    || typeof user.email_confirmed_at !== 'string' || user.is_anonymous === true || user.deleted_at
    || (typeof user.banned_until === 'string' && Date.parse(user.banned_until) > Date.now())
    || (role !== 'editor' && role !== 'publisher')) return null;
  const totpFactorIds = (Array.isArray(user.factors) ? user.factors : []).flatMap((entry) => {
    const factor = object(entry);
    return factor?.status === 'verified' && factor.factor_type === 'totp'
      && typeof factor.id === 'string' && uuid.test(factor.id) ? [factor.id] : [];
  });
  return {
    actor: { id: user.id, label: typeof user.email === 'string' ? user.email : user.id, role },
    aal2: claims.aal === 'aal2',
    totpFactorIds,
  };
}

function readGrant(value: unknown, limit: number): Grant | null {
  const token = object(value)?.access_token;
  if (typeof token !== 'string' || token.length > 2700) return null;
  const claims = jwtClaims(token);
  if (!claims) return null;
  const expiry = expiresAt(claims, limit);
  return expiry > Date.now() ? { token, expiresAt: expiry } : null;
}

function aad(config: Config, purpose: Purpose) {
  return Buffer.from(`hsm:catalogue:${purpose}:v1:${config.authUrl}`);
}

export function sealManaged(config: Config, purpose: Purpose, grant: Grant | Challenge): string | null {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', config.cookieKey, iv);
  cipher.setAAD(aad(config, purpose));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(grant), 'utf8'), cipher.final()]);
  const cookie = Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64url');
  return cookie.length <= 3800 ? cookie : null;
}

function openManaged(config: Config, purpose: Purpose, cookie: string | undefined): (Grant & Record<string, unknown>) | null {
  if (!cookie || cookie.length > 3800 || !/^[\w-]+$/.test(cookie)) return null;
  try {
    const raw = Buffer.from(cookie, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', config.cookieKey, raw.subarray(0, 12));
    decipher.setAAD(aad(config, purpose));
    decipher.setAuthTag(raw.subarray(12, 28));
    const grant = object(JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8')));
    if (!grant || typeof grant.token !== 'string' || typeof grant.expiresAt !== 'number' || grant.expiresAt <= Date.now()) return null;
    return { ...grant, token: grant.token, expiresAt: grant.expiresAt };
  } catch {
    return null;
  }
}

export function readManagedChallenge(config: Config, cookie: string | undefined): Challenge | null {
  const value = openManaged(config, 'mfa', cookie);
  if (!value) return null;
  const { factorId, challengeId, subject } = value;
  return typeof factorId === 'string' && uuid.test(factorId)
    && typeof challengeId === 'string' && uuid.test(challengeId)
    && typeof subject === 'string' && uuid.test(subject)
    ? { ...value, factorId, challengeId, subject } : null;
}

export async function readManagedActor(config: Config, cookie: string | undefined): Promise<CatalogueActor | null> {
  const grant = openManaged(config, 'session', cookie);
  if (!grant) return null;
  const identity = await verifyIdentity(config, grant.token);
  return identity && (identity.actor.role === 'editor' || (identity.aal2 && identity.totpFactorIds.length > 0))
    && grant.expiresAt > Date.now() ? identity.actor : null;
}

export async function signInManaged(config: Config, email: string, password: string): Promise<
  | { status: 'signed-in'; grant: Grant }
  | { status: 'challenge'; grant: Challenge }
  | { status: 'denied' | 'unavailable' | 'limited' | 'no-factor' }
> {
  const response = await authRequest(config, '/token?grant_type=password', undefined, { email, password });
  if (!response || response.status >= 500) return { status: 'unavailable' };
  if (response.status === 429) return { status: 'limited' };
  const grant = readGrant(await json(response), managedSessionSeconds);
  if (!grant) return { status: 'denied' };
  const identity = await verifyIdentity(config, grant.token);
  if (!identity) return { status: 'denied' };
  if (identity.actor.role === 'editor') return { status: 'signed-in', grant };

  const factorId = identity.totpFactorIds[0];
  if (!factorId) return { status: 'no-factor' };
  const challenge = await authRequest(config, `/factors/${factorId}/challenge`, grant.token, {});
  if (challenge?.status === 429) return { status: 'limited' };
  const challengeBody = await json(challenge);
  const challengeId = challengeBody?.id;
  if (typeof challengeId !== 'string' || !uuid.test(challengeId)) return { status: 'unavailable' };
  const providerExpiry = typeof challengeBody?.expires_at === 'number' ? challengeBody.expires_at * 1000 : Infinity;
  const expiry = Math.min(grant.expiresAt, Date.now() + challengeSeconds * 1000, providerExpiry);
  if (expiry <= Date.now()) return { status: 'unavailable' };
  return { status: 'challenge', grant: { ...grant, expiresAt: expiry, factorId, challengeId, subject: identity.actor.id } };
}

export async function completeManagedChallenge(config: Config, pending: Challenge, code: string): Promise<
  | { status: 'signed-in'; grant: Grant }
  | { status: 'denied' | 'limited' | 'unavailable' }
> {
  const response = await authRequest(config, `/factors/${pending.factorId}/verify`, pending.token, {
    challenge_id: pending.challengeId,
    code,
  });
  if (!response || response.status >= 500) return { status: 'unavailable' };
  if (response.status === 429) return { status: 'limited' };
  const grant = readGrant(await json(response), managedSessionSeconds);
  if (!grant) return { status: 'denied' };
  const identity = await verifyIdentity(config, grant.token);
  return identity?.actor.id === pending.subject && identity.actor.role === 'publisher'
    && identity.aal2 && identity.totpFactorIds.includes(pending.factorId)
    ? { status: 'signed-in', grant }
    : { status: 'denied' };
}

export async function revokeManagedSession(config: Config, session: string | undefined, pending: string | undefined) {
  const grant = openManaged(config, 'session', session) ?? readManagedChallenge(config, pending);
  if (grant) await authRequest(config, '/logout?scope=local', grant.token, {});
}
