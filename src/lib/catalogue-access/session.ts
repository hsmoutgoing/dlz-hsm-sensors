import 'server-only';

import { cookies } from 'next/headers';
import type { CatalogueActor } from '@/lib/catalogue/types';
import { checkLocalCredentials, localConfig, localSessionSeconds, newLocalSession, readLocalActor, revokeLocalSession } from './local';
import {
  completeManagedChallenge,
  managedConfig,
  readManagedActor,
  readManagedChallenge,
  revokeManagedSession,
  sealManaged,
  signInManaged,
} from './managed';

export type { CatalogueActor } from '@/lib/catalogue/types';

const localCookie = 'hsm_catalogue_local';
// __Secure distinguishes HTTPS-only cookies without requiring a site-wide path.
const managedCookie = '__Secure-hsm_catalogue_managed';
const challengeCookie = '__Secure-hsm_catalogue_mfa';
const cookieOptions = {
  path: '/admin/catalogue',
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
} as const;

type Status = 'signed-in' | 'challenge' | 'denied' | 'unavailable' | 'limited' | 'no-factor' | 'expired';

export function isCatalogueAuthConfigured(): boolean {
  return Boolean(localConfig() ?? managedConfig());
}

/** Read-only; call from the protected page, handler, or action on each request. */
export async function getCatalogueActor(): Promise<CatalogueActor | null> {
  const local = localConfig();
  if (local) return readLocalActor(local, (await cookies()).get(localCookie)?.value);
  const managed = managedConfig();
  if (managed) return readManagedActor(managed, (await cookies()).get(managedCookie)?.value);
  return null;
}

export async function catalogueSignInMode(): Promise<'local' | 'managed' | 'challenge' | 'unavailable'> {
  if (localConfig()) return 'local';
  const managed = managedConfig();
  if (!managed) return 'unavailable';
  return readManagedChallenge(managed, (await cookies()).get(challengeCookie)?.value) ? 'challenge' : 'managed';
}

/** The actor is always implied by the credentials, never by a form role. */
export async function beginCatalogueSignIn(identifier: string, password: string): Promise<Status> {
  if (!identifier || identifier.length > 254 || !password || password.length > 1024) return 'denied';
  const local = localConfig();
  if (local) {
    const result = checkLocalCredentials(local, identifier, password);
    if (!result.ok) return result.limited ? 'limited' : 'denied';
    const jar = await cookies();
    const value = newLocalSession(local, result.account, jar.get(localCookie)?.value);
    jar.set(localCookie, value, { ...cookieOptions, maxAge: localSessionSeconds });
    return 'signed-in';
  }

  const managed = managedConfig();
  if (!managed) return 'unavailable';
  if (!/^\S+@\S+$/.test(identifier)) return 'denied';
  const result = await signInManaged(managed, identifier, password);
  if (result.status !== 'signed-in' && result.status !== 'challenge') return result.status;
  const jar = await cookies();
  const challenge = result.status === 'challenge';
  const value = sealManaged(managed, challenge ? 'mfa' : 'session', result.grant);
  if (!value) return 'unavailable';
  const maxAge = Math.floor((result.grant.expiresAt - Date.now()) / 1000);
  if (maxAge < 1) return 'expired';
  if (challenge) {
    jar.set(managedCookie, '', { ...cookieOptions, maxAge: 0 });
    jar.set(challengeCookie, value, { ...cookieOptions, maxAge });
  } else {
    jar.set(challengeCookie, '', { ...cookieOptions, maxAge: 0 });
    jar.set(managedCookie, value, { ...cookieOptions, maxAge });
  }
  return result.status;
}

export async function verifyCatalogueSignIn(code: string): Promise<Status> {
  const config = managedConfig();
  if (!config) return 'unavailable';
  const jar = await cookies();
  const pending = readManagedChallenge(config, jar.get(challengeCookie)?.value);
  if (!pending) return 'expired';
  if (!/^\d{6}$/.test(code)) return 'denied';
  const result = await completeManagedChallenge(config, pending, code);
  if (result.status !== 'signed-in') return result.status;
  const value = sealManaged(config, 'session', result.grant);
  if (!value) return 'unavailable';
  const maxAge = Math.floor((result.grant.expiresAt - Date.now()) / 1000);
  if (maxAge < 1) return 'expired';
  jar.set(challengeCookie, '', { ...cookieOptions, maxAge: 0 });
  jar.set(managedCookie, value, { ...cookieOptions, maxAge });
  return 'signed-in';
}

export async function endCatalogueSession(): Promise<void> {
  const jar = await cookies();
  const local = localConfig();
  if (local) revokeLocalSession(local, jar.get(localCookie)?.value);
  const managed = managedConfig();
  if (managed) await revokeManagedSession(managed, jar.get(managedCookie)?.value, jar.get(challengeCookie)?.value);

  // Expire with the same path as issuance, not the default site-wide path.
  if (process.env.NODE_ENV === 'production') {
    jar.set(managedCookie, '', { ...cookieOptions, maxAge: 0 });
    jar.set(challengeCookie, '', { ...cookieOptions, maxAge: 0 });
  } else {
    jar.set(localCookie, '', { ...cookieOptions, maxAge: 0 });
  }
}
