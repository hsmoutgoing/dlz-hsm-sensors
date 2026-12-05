import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getCatalogueDatabase } from './database';
import { AI_PROTOCOL_INFO, AI_PROTOCOLS, DEFAULT_AI_MODEL, DEFAULT_AI_PROTOCOL, type AssistantProtocol, type AssistantSettings } from './assistant-types';
import { CatalogueError } from './store';

type StoredConnection = { version: string; base_url: string; model: string; encrypted_key: string; protocol: AssistantProtocol };

export const settingsInput = z.object({
  version: z.string().uuid().nullable(),
  protocol: z.enum(AI_PROTOCOLS),
  baseUrl: z.string().trim().min(1).max(250),
  model: z.string().trim().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/),
  apiKey: z.string().trim().max(512).regex(/^[!-~]*$/),
}).strict();

export function approvedAssistantUrl(value: string, protocol: AssistantProtocol, allowed = process.env.CATALOGUE_AI_ALLOWED_ORIGINS ?? '') {
  const url = new URL(value);
  const { origin, endpoint } = AI_PROTOCOL_INFO[protocol];
  const approved = [origin, ...allowed.split(',').map(entry => entry.trim())];
  // The requested Moonup preview is opt-in at send time and never a default production destination.
  if (process.env.NODE_ENV === 'development' && protocol !== DEFAULT_AI_PROTOCOL) approved.push('https://moonup.dev');
  if (url.protocol !== 'https:' || !approved.includes(url.origin) || url.username || url.password || url.search || url.hash
    || !/^\/[a-zA-Z0-9/_-]*$/.test(url.pathname)) throw new Error('Unapproved endpoint');
  let path = url.pathname.replace(/\/+$/, '');
  if (path.endsWith(`/v1${endpoint}`)) path = path.slice(0, -endpoint.length);
  if (Object.values(AI_PROTOCOL_INFO).some(info => path.endsWith(`/v1${info.endpoint}`))) throw new Error('Protocol does not match URL');
  return url.origin + (protocol === DEFAULT_AI_PROTOCOL ? path.replace(/\/v1$/, '') : path.endsWith('/v1') ? path : `${path}/v1`);
}

function encryptionKey() {
  const secret = process.env.CATALOGUE_AI_CONFIG_SECRET?.trim();
  if (secret && /^[a-fA-F0-9]{64}$/.test(secret)) return Buffer.from(secret, 'hex');
  const devSecret = process.env.NODE_ENV === 'development' && process.env.CATALOGUE_LOCAL_SESSION_SECRET;
  return !secret && devSecret && devSecret.length >= 32
    ? createHash('sha256').update('catalogue-ai:local-config:v1\0' + devSecret).digest() : null;
}

const cipherVersion = 'v2.';
const context = (protocol: AssistantProtocol, baseUrl: string) => Buffer.from(`${protocol}\0${baseUrl}`);

function encrypt(apiKey: string, key: Buffer, protocol: AssistantProtocol, baseUrl: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(context(protocol, baseUrl));
  const bytes = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
  return cipherVersion + Buffer.concat([nonce, cipher.getAuthTag(), bytes]).toString('base64url');
}

function decrypt(stored: StoredConnection, key: Buffer) {
  const current = stored.encrypted_key.startsWith(cipherVersion);
  if (!current && stored.protocol !== DEFAULT_AI_PROTOCOL) throw new Error('Legacy key cannot be used for this protocol');
  const bytes = Buffer.from(current ? stored.encrypted_key.slice(cipherVersion.length) : stored.encrypted_key, 'base64url');
  const cipher = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  cipher.setAAD(current ? context(stored.protocol, stored.base_url) : Buffer.from(stored.base_url));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8');
}

async function connection() {
  const db = await getCatalogueDatabase();
  if (!db) throw new CatalogueError('disabled', '产品目录未启用。');
  const [stored] = await db.query<StoredConnection>(`SELECT version, base_url, model, encrypted_key, protocol
    FROM catalogue_p0.assistant_connection WHERE singleton`);
  return { db, stored };
}

export async function assistantSettings(): Promise<AssistantSettings> {
  const { stored } = await connection();
  const canConfigure = encryptionKey() !== null;
  return { configured: !!stored && canConfigure, canConfigure, version: stored?.version ?? null,
    protocol: stored?.protocol ?? DEFAULT_AI_PROTOCOL,
    baseUrl: stored?.base_url ?? AI_PROTOCOL_INFO[DEFAULT_AI_PROTOCOL].origin, model: stored?.model ?? DEFAULT_AI_MODEL };
}

export async function prepareAssistantSettings(input: z.infer<typeof settingsInput>) {
  const key = encryptionKey();
  if (!key) throw new CatalogueError('disabled', '尚未在服务器配置 AI 密钥加密。');
  const { protocol, model } = input;
  let baseUrl: string;
  try { baseUrl = approvedAssistantUrl(input.baseUrl, protocol); }
  catch { throw new CatalogueError('invalid', '请检查 API 地址是否与所选协议匹配。自定义 HTTPS 域名须在服务器允许列表内。'); }
  const { db, stored } = await connection();
  if (input.version !== (stored?.version ?? null)) throw new CatalogueError('conflict', 'AI 设置已变化，请重新打开设置。');
  if (!input.apiKey && (!stored || baseUrl !== stored.base_url || protocol !== stored.protocol)) {
    throw new CatalogueError('invalid', '首次配置或更换协议、API 地址时，请重新输入对应的 API Key。');
  }
  let apiKey: string;
  try { apiKey = input.apiKey || decrypt(stored!, key); }
  catch { throw new CatalogueError('invalid', '无法解密旧 API Key，请填入新的 Key。'); }
  return { config: { baseUrl, model, protocol, apiKey }, async save() {
    const version = randomUUID();
    const encryptedKey = encrypt(apiKey, key, protocol, baseUrl);
    const rows = stored
      ? await db.query<{version: string}>(`UPDATE catalogue_p0.assistant_connection SET version = $1, base_url = $2, model = $3, encrypted_key = $4, protocol = $5
          WHERE singleton AND version = $6 RETURNING version`, [version, baseUrl, model, encryptedKey, protocol, input.version])
      : await db.query<{version: string}>(`INSERT INTO catalogue_p0.assistant_connection (version, base_url, model, encrypted_key, protocol)
          VALUES ($1, $2, $3, $4, $5) ON CONFLICT (singleton) DO NOTHING RETURNING version`, [version, baseUrl, model, encryptedKey, protocol]);
    if (!rows.length) throw new CatalogueError('conflict', 'AI 设置已变化，请重新打开设置。');
    return { configured: true, canConfigure: true, version, baseUrl, model, protocol } satisfies AssistantSettings;
  } };
}

export async function loadAssistantConnection(version: string) {
  const { stored } = await connection();
  const key = encryptionKey();
  if (!stored || !key) throw new CatalogueError('disabled', '请先配置 AI 连接。');
  if (stored.version !== version) throw new CatalogueError('conflict', 'AI 设置已变化，请重新打开助手并检查发送地址。');
  let baseUrl: string;
  try { baseUrl = approvedAssistantUrl(stored.base_url, stored.protocol); }
  catch { throw new CatalogueError('disabled', '已保存的 API 地址不在服务器允许列表内，或与协议不匹配。'); }
  try { return { baseUrl, model: stored.model, protocol: stored.protocol, apiKey: decrypt(stored, key) }; }
  catch { throw new CatalogueError('disabled', '无法解密已保存的 API Key，请重新配置。'); }
}
