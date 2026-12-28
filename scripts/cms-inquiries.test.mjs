import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createJiti } from 'jiti';

// Node runs this suite in its own process. Never read a deployment config or call a provider.
const dir = await mkdtemp(join(tmpdir(), 'cms-inquiries-'));
for (const key of Object.keys(process.env)) {
  if (/^(CATALOGUE_|CMS_|CLOUDFLARE_|SUPABASE_|RESEND_|INQUIRY_|WHATSAPP_|TURNSTILE_|NEXT_PUBLIC_|VERCEL|CRON_SECRET)/.test(key)) delete process.env[key];
}
Object.assign(process.env, {
  NODE_ENV: 'test', HSM_CMS_LOCAL_DIR: join(dir, 'cms'), HSM_CATALOGUE_LOCAL_DIR: join(dir, 'catalogue'),
  HSM_CMS_R2_LOCAL_DIR: join(dir, 'media'),
});
const network = mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected external request'); });
const require = createRequire(import.meta.url);
const jar = new Map();
mock.method(require('next/headers'), 'cookies', async () => ({
  get: key => jar.get(key),
  set(key, value, options) {
    assert.equal(options.path, '/admin');
    assert.equal(options.httpOnly, true);
    if (options.maxAge === 0) jar.delete(key);
    else jar.set(key, { value });
  },
}));
mock.method(require('next/cache'), 'revalidatePath', () => {});
const jiti = createJiti(import.meta.url, { alias: {
  '@': resolve('src'), 'server-only': fileURLToPath(import.meta.resolve('server-only')),
} });
const { POST } = await jiti.import('../src/app/api/inquiries/route.ts');
const { getInquiryStore } = await jiti.import('../src/lib/inquiries/store.ts');
const { getCmsDatabase } = await jiti.import('../src/lib/cms/database.ts');
const { getCatalogueDatabase } = await jiti.import('../src/lib/catalogue/database.ts');
let cms, catalogue;
after(async () => {
  await cms?.close();
  await catalogue?.close();
  await rm(dir, { recursive: true, force: true });
  mock.restoreAll();
});

let client = 0;
async function submit(fields = {}) {
  const response = await POST(new Request('http://localhost/api/inquiries', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-real-ip': `192.0.2.${++client}` },
    body: JSON.stringify({ name: 'Test Buyer', company: 'Test Company', email: 'buyer@example.invalid',
      intent: 'quote', message: 'Please quote for delivery.', elapsedMs: 4000, ...fields }),
  }));
  return { status: response.status, body: await response.json() };
}

test('client reuses an unchanged attempt and requires a matching positive receipt', async () => {
  const { inquiryAttempt, confirmedReceipt } = await jiti.import('../src/lib/inquiries/submission.ts');
  const fields = { quantity: '12', message: 'Test inquiry' };
  const attempt = inquiryAttempt(null, fields);
  assert.equal(inquiryAttempt(attempt, { ...fields }).id, attempt.id);
  assert.notEqual(inquiryAttempt(attempt, { ...fields, quantity: '15' }).id, attempt.id);
  const receipt = { ok: true, reference: attempt.id };
  assert.equal(confirmedReceipt(new Response(null, { status: 503 }), receipt, attempt.id), null);
  for (const invalid of [null, { ok: true }, { ...receipt, ok: false }, { ...receipt, reference: 'received' }]) {
    assert.equal(confirmedReceipt(new Response(), invalid, attempt.id), null);
  }
  assert.deepEqual(confirmedReceipt(new Response(), receipt, attempt.id), { reference: attempt.id, temporary: false });
});

test('production without storage rejects submissions', async () => {
  process.env.NODE_ENV = 'production';
  try {
    assert.equal(getInquiryStore().name, 'unavailable');
    const result = await submit();
    assert.equal(result.status, 503);
    assert.equal(result.body.ok, false);
    assert.equal(network.mock.callCount(), 0);
  } finally { process.env.NODE_ENV = 'test'; }
});

test('fast submissions and incomplete verification cannot produce a receipt', async () => {
  assert.equal((await submit({ elapsedMs: 200 })).status, 429);
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'test';
  try {
    assert.equal((await submit()).status, 403);
    process.env.TURNSTILE_SECRET = crypto.randomUUID();
    assert.equal((await submit()).status, 403);
    assert.equal((await getInquiryStore().list(10)).length, 0);
  } finally {
    delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    delete process.env.TURNSTILE_SECRET;
  }
});

test('legacy contact format gets a generated reference in local memory', async () => {
  const result = await submit({ model: 'HWS20', category: 'level' });
  assert.equal(result.status, 201);
  assert.equal(result.body.temporary, true);
  const [record] = await getInquiryStore().list(1);
  assert.equal(record.id, result.body.reference);
  assert.equal(record.model, 'HWS20');
  assert.equal(record.category, 'level');
});

test('published product metadata wins; identical retries only create one record', async () => {
  process.env.NODE_ENV = 'development';
  try {
    catalogue = await getCatalogueDatabase();
    const requestId = crypto.randomUUID();
    const fields = { requestId, selection: { kind: 'model', key: 'hws20' }, locale: 'zh',
      model: 'ignored', category: 'ignored', quantity: '30' };
    assert.deepEqual(await submit(fields), { status: 201, body: { ok: true, reference: requestId, temporary: true } });
    assert.equal((await submit(fields)).status, 200);
    assert.equal((await submit({ ...fields, quantity: '50' })).status, 503);
    const rows = (await getInquiryStore().list(10)).filter(row => row.id === requestId);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].model, 'HWS20');
    assert.equal(rows[0].category, 'level');
    assert.equal(rows[0].quantity, '30');
    assert.match(rows[0].message, /^\[\/new\/products\] .*浮球/);
    await catalogue.query('UPDATE catalogue_p0.products SET listed = false WHERE model = $1', ['HWS20']);
    assert.equal((await submit({ selection: fields.selection })).status, 422);
  } finally { process.env.NODE_ENV = 'test'; }
});

test('series and industry use published CMS documents, never a fallback for missing or archived content', async () => {
  cms = await getCmsDatabase();
  assert.equal((await submit({ selection: { kind: 'series', key: 'gofa' } })).status, 422);
  for (const [kind, key, expected] of [
    ['series', 'genix', '[/new/products/genix] HSM IEM-Cloud'],
    ['industry', 'chemical', '[/new/industries/chemical] Chemical'],
  ]) {
    const result = await submit({ selection: { kind, key } });
    assert.equal(result.status, 201);
    const [record] = await getInquiryStore().list(1);
    assert.equal(record.category, kind);
    assert.ok(record.message.startsWith(expected));
    assert.equal((await submit({ selection: { kind, key: 'missing' } })).status, 422);
  }
  await cms.query('UPDATE cms_p0.documents SET listed=false, archived=true WHERE doc_key=$1', ['industry:chemical']);
  assert.equal((await submit({ selection: { kind: 'industry', key: 'chemical' } })).status, 422);
  assert.equal(network.mock.callCount(), 0);
});

test('shared local login, role checks, scheduling, status changes and logout', async () => {
  const { signInCatalogueAction, signOutCatalogueAction } = await jiti.import('../src/app/admin/catalogue/account/actions.ts');
  const { saveInquiryStatus } = await jiti.import('../src/app/admin/inquiries/actions.ts');
  const status = await jiti.import('../src/app/admin/cms/api/status/route.ts');
  const manual = await jiti.import('../src/app/admin/cms/api/publish-due/route.ts');
  const cron = await jiti.import('../src/app/api/cms/cron/publish/route.ts');
  const asset = await jiti.import('../src/app/admin/cms/api/assets/[id]/route.ts');
  const { reference } = (await submit()).body;
  process.env.NODE_ENV = 'development';
  process.env.CATALOGUE_LOCAL_SESSION_SECRET = crypto.randomUUID();
  const passwords = { editor: crypto.randomUUID(), publisher: crypto.randomUUID() };
  process.env.CATALOGUE_LOCAL_EDITOR_PASSWORD = passwords.editor;
  process.env.CATALOGUE_LOCAL_PUBLISHER_PASSWORD = passwords.publisher;
  async function login(role, next, expected) {
    const form = new FormData();
    form.set('identifier', role);
    form.set('password', passwords[role]);
    form.set('next', next);
    await assert.rejects(signInCatalogueAction({}, form), err => err.digest?.split(';')[2] === `/admin/${expected}`);
    assert.equal((await (await status.GET()).json()).session.actor.role, role);
  }
  try {
    assert.equal((await status.GET()).status, 401);
    assert.equal(status.POST, undefined);
    assert.equal((await manual.POST()).status, 401);
    assert.equal(await saveInquiryStatus(reference, 'closed'), 'unauthorized');
    await login('editor', 'cms', 'cms');
    assert.equal((await manual.POST()).status, 403);
    assert.equal(await saveInquiryStatus(reference, 'closed'), 'unauthorized');
    const change = new Request('http://localhost/admin/cms/api/assets/test', { method: 'PATCH', body: JSON.stringify({ visibility: 'public' }) });
    assert.equal((await asset.PATCH(change, { params: Promise.resolve({ id: 'test' }) })).status, 403);
    await login('editor', 'unknown', 'catalogue');
    await login('publisher', 'inquiries', 'inquiries');
    assert.equal(await saveInquiryStatus(reference, 'quoted'), 'saved');
    assert.equal((await getInquiryStore().list(1))[0].status, 'quoted');
    cms = await getCmsDatabase();
    assert.equal((await manual.POST()).status, 200);
    assert.equal((await cron.POST(new Request('http://localhost/api/cms/cron/publish'))).status, 401);
    await assert.rejects(signOutCatalogueAction(new FormData()), err => err.digest?.split(';')[2] === '/admin/catalogue/account');
    assert.equal(jar.size, 0);
    assert.equal((await status.GET()).status, 401);
    assert.equal(await saveInquiryStatus(reference, 'closed'), 'unauthorized');
  } finally { process.env.NODE_ENV = 'test'; }
});

test('PostgREST errors and malformed receipts fail; retry after notification failure never re-notifies', async t => {
  Object.assign(process.env, { NODE_ENV: 'production', SUPABASE_URL: 'https://db.invalid',
    SUPABASE_SERVICE_ROLE_KEY: crypto.randomUUID(), RESEND_API_KEY: crypto.randomUUID(),
    INQUIRY_FROM_EMAIL: 'test@example.invalid', INQUIRY_NOTIFY_EMAIL: 'sales@example.invalid' });
  t.after(() => {
    process.env.NODE_ENV = 'test';
    for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'INQUIRY_FROM_EMAIL', 'INQUIRY_NOTIFY_EMAIL']) delete process.env[key];
  });
  const requestId = crypto.randomUUID();
  const calls = [];
  let row;
  network.mock.mockImplementation(async (url, init) => {
    const { hostname, searchParams } = new URL(url);
    calls.push([hostname, init.method ?? 'GET']);
    if (hostname === 'api.resend.com') return new Response(null, { status: 502 });
    if (hostname !== 'db.invalid') throw new Error('Unexpected host');
    if (init.method !== 'POST') {
      assert.equal(searchParams.get('id'), `eq.${requestId}`);
      return Response.json([row]);
    }
    assert.equal(new Headers(init.headers).get('prefer'), 'resolution=ignore-duplicates,return=representation');
    if (calls.length === 1) return new Response(null, { status: 500 });
    if (calls.length === 2) return Response.json([{ id: crypto.randomUUID() }]);
    if (row) return Response.json([]);
    row = JSON.parse(init.body);
    return Response.json([{ id: row.id }], { status: 201 });
  });
  assert.equal((await submit({ requestId })).status, 503);
  assert.equal((await submit({ requestId })).status, 503);
  assert.deepEqual(await submit({ requestId }), { status: 201, body: { ok: true, reference: requestId, temporary: false } });
  assert.equal((await submit({ requestId })).status, 200);
  assert.equal((await submit({ requestId, quantity: '200' })).status, 503);
  assert.deepEqual(calls.filter(([host]) => host !== 'db.invalid'), [['api.resend.com', 'POST']]);
  assert.equal(calls.filter(([, method]) => method === 'GET').length, 2);
});
