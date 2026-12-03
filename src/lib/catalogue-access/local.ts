import 'server-only';

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { CatalogueActor } from '@/lib/catalogue/types';

const accounts = {
  editor: { id: 'catalogue-local-editor', label: 'Local editor', role: 'editor' },
  publisher: { id: 'catalogue-local-publisher', label: 'Local publisher', role: 'publisher' },
} as const satisfies Record<string, CatalogueActor>;

type Account = keyof typeof accounts;
type LocalConfig = { passwords: Record<Account, Buffer>; secret: string };
type LocalSession = { account: Account; expiresAt: number };
type AttemptBucket = { failures: number; resetAt: number };

export const localSessionSeconds = 8 * 60 * 60;
const attemptWindowMs = 10 * 60 * 1000;
const maxSessions = 128;

// A dev-only registry survives module reloads, not server restarts. Revocation
// is immediate in the single local server; nothing here is a production store.
const localStateKey = Symbol.for('hsm.catalogue-access.local');
type LocalState = { sessions: Map<string, LocalSession>; attempts: Map<Account | 'all', AttemptBucket> };
const globals = globalThis as typeof globalThis & { [localStateKey]?: LocalState };

function state(): LocalState {
  return globals[localStateKey] ??= { sessions: new Map(), attempts: new Map() };
}

function digest(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function localConfig(): LocalConfig | null {
  if (process.env.NODE_ENV !== 'development') return null;
  const editor = process.env.CATALOGUE_LOCAL_EDITOR_PASSWORD;
  const publisher = process.env.CATALOGUE_LOCAL_PUBLISHER_PASSWORD;
  const secret = process.env.CATALOGUE_LOCAL_SESSION_SECRET;
  if (!editor || !publisher || !secret || editor.length < 12 || publisher.length < 12
    || editor.length > 1024 || publisher.length > 1024 || secret.length < 32) return null;
  const passwords = { editor: digest(editor), publisher: digest(publisher) };
  const secretDigest = digest(secret);
  if (timingSafeEqual(passwords.editor, passwords.publisher)
    || timingSafeEqual(secretDigest, passwords.editor)
    || timingSafeEqual(secretDigest, passwords.publisher)) return null;
  return { passwords, secret };
}

function attemptBucket(key: Account | 'all', now: number): AttemptBucket {
  const attempts = state().attempts;
  const bucket = attempts.get(key);
  if (bucket && bucket.resetAt > now) return bucket;
  const fresh = { failures: 0, resetAt: now + attemptWindowMs };
  attempts.set(key, fresh);
  return fresh;
}

export function checkLocalCredentials(config: LocalConfig, username: string, password: string):
  | { ok: true; account: Account }
  | { ok: false; limited: boolean } {
  const account = username === 'editor' || username === 'publisher' ? username : null;
  const now = Date.now();
  const global = attemptBucket('all', now);
  const personal = account ? attemptBucket(account, now) : null;
  if (global.failures >= 10 || (personal && personal.failures >= 5)) return { ok: false, limited: true };

  const matches = timingSafeEqual(digest(password), config.passwords[account ?? 'editor']);
  if (!account || !matches) {
    global.failures++;
    if (personal) personal.failures++;
    return { ok: false, limited: false };
  }
  state().attempts.delete(account);
  return { ok: true, account };
}

function signature(config: LocalConfig, nonce: string, session: LocalSession): string {
  const { account, expiresAt } = session;
  return createHmac('sha256', config.secret)
    .update(`hsm:catalogue:local:v1:${nonce}:${account}:${expiresAt}:`)
    .update(config.passwords[account])
    .digest('base64url');
}

function readEntry(config: LocalConfig, token: string | undefined) {
  if (!token || !/^[\w-]{43}\.[\w-]{43}$/.test(token)) return null;
  const [nonce, mac] = token.split('.');
  if (!nonce || !mac) return null;
  const sessions = state().sessions;
  const session = sessions.get(nonce);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(nonce);
    return null;
  }
  if (!timingSafeEqual(Buffer.from(signature(config, nonce, session)), Buffer.from(mac))) return null;
  return { nonce, account: session.account };
}

export function newLocalSession(config: LocalConfig, account: Account, previous?: string): string {
  revokeLocalSession(config, previous);
  const sessions = state().sessions;
  const now = Date.now();
  for (const [nonce, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(nonce);
  }
  if (sessions.size >= maxSessions) {
    const oldest = sessions.keys().next().value;
    if (oldest !== undefined) sessions.delete(oldest);
  }
  const nonce = randomBytes(32).toString('base64url');
  const session = { account, expiresAt: now + localSessionSeconds * 1000 };
  sessions.set(nonce, session);
  return `${nonce}.${signature(config, nonce, session)}`;
}

export function readLocalActor(config: LocalConfig, token: string | undefined): CatalogueActor | null {
  const entry = readEntry(config, token);
  return entry ? accounts[entry.account] : null;
}

export function revokeLocalSession(config: LocalConfig, token: string | undefined) {
  const entry = readEntry(config, token);
  if (entry) state().sessions.delete(entry.nonce);
}
