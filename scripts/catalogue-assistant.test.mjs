import assert from 'node:assert/strict';
import { createCipheriv, randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createJiti } from 'jiti';
import sharp from 'sharp';

const jiti = createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
const { assistantSettings, approvedAssistantUrl, loadAssistantConnection, prepareAssistantSettings } = await jiti.import('../src/lib/catalogue/assistant-settings.ts');
const { editWithAssistant } = await jiti.import('../src/lib/catalogue/assistant-draft.ts');
const { readAssistantInput, boundedBody } = await jiti.import('../src/lib/catalogue/assistant-input.ts');
const { requireAssistantOrigin } = await jiti.import('../src/lib/catalogue/assistant-http.ts');
const { getCatalogueDatabase } = await jiti.import('../src/lib/catalogue/database.ts');
const { catalogueCommand, readCatalogue, readPublishedHws10, readAsset } = await jiti.import('../src/lib/catalogue/store.ts');
const { catalogueForEditing } = await jiti.import('../src/lib/catalogue/localized-content.ts');
const { AI_MAX_FILE_BYTES } = await jiti.import('../src/lib/catalogue/assistant-types.ts');
const signal = new AbortController().signal;
const editor = { id: 'test-editor', label: 'Test editor', role: 'editor' };
const model = 'claude-opus-5-5';
const protocol = 'anthropic-messages';
const apiKey = `synthetic-test-${randomUUID()}`;
const baseUrl = 'https://api.anthropic.com';
const emptyAnswer = { reply: '已核对资料。', operations: [], sources: [], mainImage: null };
let directory;
let version;

before(async () => {
  delete process.env.CATALOGUE_DATABASE_URL;
  delete process.env.CATALOGUE_AI_ALLOWED_ORIGINS;
  process.env.NODE_ENV = 'development';
  process.env.CATALOGUE_AI_CONFIG_SECRET = 'f'.repeat(64);
  directory = await mkdtemp(join(tmpdir(), 'hsm-ai-test-'));
  process.env.HSM_CATALOGUE_LOCAL_DIR = directory;
  const state = await readCatalogue();
  await catalogueCommand({ id: 'publisher', label: 'Publisher', role: 'publisher' }, { action: 'list', sku: state.sku, expectedHead: state.head });
});

after(async () => {
  if (!directory) return;
  await (await getCatalogueDatabase())?.close();
  await rm(directory, { recursive: true, force: true });
});

test('allowlists exact HTTPS origins and requires the page origin for writes', () => {
  assert.equal(approvedAssistantUrl(`${baseUrl}/v1/`, protocol), baseUrl);
  assert.equal(approvedAssistantUrl('https://ai.example.org/proxy/v1', protocol, 'https://ai.example.org'), 'https://ai.example.org/proxy');
  for (const url of ['http://api.anthropic.com', `${baseUrl}.example.org`, `${baseUrl}/?x=1`, 'https://name@api.anthropic.com', 'https://127.0.0.1/v1']) {
    assert.throws(() => approvedAssistantUrl(url, protocol));
  }
  assert.equal(approvedAssistantUrl('https://moonup.dev/v1/responses', 'openai-responses'), 'https://moonup.dev/v1');
  assert.equal(approvedAssistantUrl('https://moonup.dev', 'openai-chat'), 'https://moonup.dev/v1');
  assert.throws(() => approvedAssistantUrl('https://moonup.dev/v1/chat/completions', 'openai-responses'));
  assert.throws(() => approvedAssistantUrl('https://moonup.dev', protocol));
  assert.throws(() => approvedAssistantUrl('https://api.openai.com', protocol));
  const request = (headers) => new Request('https://site.example.org/admin/catalogue/assistant/chat', { headers });
  assert.doesNotThrow(() => requireAssistantOrigin(request({ host: 'site.example.org', origin: 'https://site.example.org' })));
  assert.throws(() => requireAssistantOrigin(request({ host: 'site.example.org', origin: 'https://remote.example.org' })), { status: 403 });
  assert.throws(() => requireAssistantOrigin(request({ host: 'site.example.org' })), { status: 403 });
});

test('encrypts and does not echo the Key; CAS prevents stale saves', async () => {
  assert.equal((await assistantSettings()).configured, false);
  const input = { version: null, baseUrl, model, apiKey, protocol };
  const one = await prepareAssistantSettings(input);
  const two = await prepareAssistantSettings(input);
  ({ version } = await one.save());
  await assert.rejects(two.save(), { status: 409 });
  const settings = await assistantSettings();
  assert.equal(settings.version, version);
  assert.equal(settings.configured, true);
  assert.ok(!JSON.stringify(settings).includes(apiKey));
  const [row] = await (await getCatalogueDatabase()).query('SELECT encrypted_key FROM catalogue_p0.assistant_connection');
  assert.ok(row.encrypted_key && !row.encrypted_key.includes(apiKey));
  assert.equal((await loadAssistantConnection(version)).apiKey, apiKey);
  // The previous release sealed keys against only the URL. Existing Claude rows still work.
  const nonce = randomBytes(12);
  const legacy = createCipheriv('aes-256-gcm', Buffer.from(process.env.CATALOGUE_AI_CONFIG_SECRET, 'hex'), nonce);
  legacy.setAAD(Buffer.from(baseUrl));
  const encrypted = Buffer.concat([legacy.update(apiKey, 'utf8'), legacy.final()]);
  await (await getCatalogueDatabase()).query('UPDATE catalogue_p0.assistant_connection SET encrypted_key = $1', [
    Buffer.concat([nonce, legacy.getAuthTag(), encrypted]).toString('base64url'),
  ]);
  assert.equal((await loadAssistantConnection(version)).apiKey, apiKey);
  await assert.rejects(loadAssistantConnection(randomUUID()), { status: 409 });
  process.env.CATALOGUE_AI_ALLOWED_ORIGINS = 'https://ai.example.org';
  await assert.rejects(prepareAssistantSettings({ ...input, version, apiKey: '', baseUrl: 'https://ai.example.org/v1' }), { status: 400 });
});

const requestWith = (metadata, files) => {
  const form = new FormData();
  form.set('message', JSON.stringify(metadata));
  files.forEach(file => form.append('file', file));
  return new Request('https://site.example.org/admin/catalogue/assistant/chat', { method: 'POST', body: form });
};
const pdf = new File(['%PDF-1.7\n%%EOF'], '规格.pdf', { type: 'application/pdf' });
function input(head, extra) { return { mode: 'edit', sku: 'hws10-float-level-switch', head, version, text: '核对产品参数', history: [], useImage: false, files: [], ...extra }; }

test('parses mixed uploads and rejects invalid signatures, size and excess files', async () => {
  const { files: _, ...metadata } = input(randomUUID());
  const parsed = await readAssistantInput(requestWith(metadata, [pdf]));
  assert.equal(parsed.text, '核对产品参数');
  assert.equal(parsed.files[0].name, '规格.pdf');
  await assert.rejects(readAssistantInput(requestWith(metadata, [new File(['not pdf'], 'wrong.pdf', { type: pdf.type })])), { status: 400 });
  await assert.rejects(readAssistantInput(requestWith(metadata, Array(5).fill(pdf))), { status: 400 });
  const huge = new File([new Uint8Array(AI_MAX_FILE_BYTES + 1)], 'big.pdf', { type: pdf.type });
  await assert.rejects(readAssistantInput(requestWith(metadata, [huge])), { status: 400 });
  await assert.rejects(readAssistantInput(requestWith({ ...metadata, useImage: true }, [pdf])), { status: 400 });
  await assert.rejects(boundedBody(new Request('https://site.example.org', { method: 'POST', body: 'long' }), 3), { status: 413 });
});

test('applies a narrow patch directly to the draft and preserves publication and identities', async () => {
  const before = catalogueForEditing(await readCatalogue());
  const original = before.published.content.specs[0].rows[0];
  const result = await editWithAssistant(editor, input(before.head, { files: [{ name: pdf.name, contentType: pdf.type, bytes: Buffer.from(await pdf.arrayBuffer()) }] }), signal, async (connection, given) => {
    assert.equal(connection.apiKey, apiKey);
    assert.equal(given.content.english, undefined);
    assert.equal(given.files[0].name, pdf.name);
    return { ...emptyAnswer, operations: [{ op: 'row', group: 0, row: 0, field: 'label', text: '测试参数名' }],
      sources: [{ field: '测试参数名', file: 0, page: 1, excerpt: '验收资料中的参数名称。' }] };
  });
  assert.ok(result.changed.length > 0);
  assert.equal(result.sources[0].file, pdf.name);
  assert.equal(result.state.events[0].actor.source, 'assistant');
  assert.equal(result.state.events[0].actor.id, editor.id);
  assert.equal(result.state.draft.content.specs[0].rows[0].id, original.id);
  assert.equal(result.state.draft.content.specs[0].rows[0].value, original.value);
  assert.equal(result.state.draft.content.specs[0].rows[0].label, '测试参数名');
  assert.equal(result.state.submitted, undefined);
  assert.deepEqual(await readPublishedHws10(), (await readCatalogue()).published.content);
  assert.equal(result.state.published.id, before.published.id);
});

test('updates a numbered draft value without contacting the provider or changing other fields', async () => {
  const before = catalogueForEditing(await readCatalogue());
  const content = structuredClone(before.draft.content);
  content.specs[0].rows[0].label = '测量范围';
  content.specs[0].rows[0].value = '2';
  const { english: _english, ...primary } = content;
  const prepared = catalogueForEditing(await catalogueCommand(editor, { action: 'save', expectedHead: before.head, content: primary }));
  const unexpectedProvider = async () => assert.fail('Explicit numeric edit should not call the provider');
  const request = input(prepared.head, { text: '把参数1的数值修改成3' });
  const result = await editWithAssistant(editor, request, signal, unexpectedProvider);
  const expected = structuredClone(prepared.draft.content);
  expected.specs[0].rows[0].value = '3';
  assert.deepEqual(result.state.draft.content, expected);
  assert.deepEqual(result.state.published, prepared.published);
  assert.equal(result.state.events[0].actor.source, 'assistant');
  assert.deepEqual(result.changed, [`${expected.specs[0].title} / 测量范围`]);
  assert.match(result.reply, /测量范围.*2 → 3/);
  await assert.rejects(editWithAssistant(editor, request, signal, unexpectedProvider), { code: 'conflict' });
  await assert.rejects(editWithAssistant(editor, { ...request, head: result.state.head, version: randomUUID() }, signal, unexpectedProvider), { code: 'conflict' });

  const unitNumber = expected.specs[0].rows.length + 1;
  const unitRequest = input(result.state.head, { text: `将参数 ${unitNumber} 的数值改为 3。` });
  const clarification = await editWithAssistant(editor, unitRequest, signal, unexpectedProvider);
  assert.match(clarification.reply, new RegExp(expected.specs[1].rows[0].label));
  assert.match(clarification.reply, /单位或范围/);
  assert.deepEqual(clarification.changed, []);
  assert.equal((await readCatalogue()).head, result.state.head);
});

test('rejects invalid operations and source indices without creating a draft or asset', async () => {
  const before = await readCatalogue();
  for (const raw of [
    { ...emptyAnswer, action: 'publish' },
    { ...emptyAnswer, operations: [{ op: 'field', field: 'image', text: 'https://example.org/image.jpg' }] },
    { ...emptyAnswer, operations: [{ op: 'row', group: 5, row: 19, field: 'value', text: '无此字段' }] },
    { ...emptyAnswer, operations: [{ op: 'field', field: 'name', text: '甲' }, { op: 'field', field: 'name', text: '乙' }] },
    { ...emptyAnswer, mainImage: { file: 0, alt: '主图' } },
    { ...emptyAnswer, sources: [{ field: '安装方式', file: 2, page: 1, excerpt: '无此文件' }] },
  ]) await assert.rejects(editWithAssistant(editor, input(before.head), signal, async () => raw), { status: 422 });
  const noChange = await editWithAssistant(editor, input(before.head), signal, async () => emptyAnswer);
  assert.equal(noChange.state, undefined);
  assert.deepEqual(await readCatalogue(), before);
});

test('replaces the main image only from an explicitly allowed upload and keeps it private', async () => {
  const before = await readCatalogue();
  const bytes = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#555555' } }).png().toBuffer();
  const png = { name: '图片.png', contentType: 'image/png', bytes };
  const answer = async () => ({ ...emptyAnswer, mainImage: { file: 0, alt: '样板图片' } });
  await assert.rejects(editWithAssistant(editor, input(before.head, { files: [png] }), signal, answer), { status: 422 });
  const { state } = await editWithAssistant(editor, input(before.head, { files: [png], useImage: true }), signal, answer);
  assert.equal(state.draft.content.imageAlt, '样板图片');
  const id = state.draft.content.image.split('/').at(-1);
  assert.equal(await readAsset(id), null);
  assert.equal((await readAsset(id, true)).contentType, 'image/webp');
  assert.equal((await readPublishedHws10()).image, before.published.content.image);
});

test('rechecks draft and connection at save, and blocks locked submissions before spending on inference', async () => {
  const before = await readCatalogue();
  const reply = { ...emptyAnswer, operations: [{ op: 'field', field: 'name', text: '不应写入' }] };
  await assert.rejects(editWithAssistant(editor, input(randomUUID()), signal, async () => assert.fail('Stale input contacted AI')), { status: 409 });
  await assert.rejects(editWithAssistant(editor, input(before.head), signal, async () => {
    const next = await prepareAssistantSettings({ version, baseUrl, model, apiKey: '', protocol });
    ({ version } = await next.save());
    return reply;
  }), { status: 409 });
  assert.deepEqual(await readCatalogue(), before);
  let submitted;
  await assert.rejects(editWithAssistant(editor, input(before.head), signal, async () => {
    submitted = await catalogueCommand(editor, { action: 'submit', expectedHead: before.head });
    return reply;
  }), { status: 409 });
  await assert.rejects(editWithAssistant(editor, input(submitted.head), signal, async () => assert.fail('Locked draft contacted AI')), { status: 409 });
  assert.deepEqual(await readCatalogue(), submitted);
});

test('pins edits to another SKU and creates a separate draft with private originals', async () => {
  const hws = await readCatalogue();
  const sku = 'hsm10-thermal-flow-switch';
  const product = await readCatalogue(sku);
  const reply = { ...emptyAnswer, operations: [{ op: 'field', field: 'summary', text: '流量开关测试简介。' }] };
  await assert.rejects(editWithAssistant(editor, input(hws.head, { sku }), signal, async () => assert.fail('Wrong SKU token')), {status:409});
  const edit = await editWithAssistant(editor, input(product.head, { sku }), signal, async (_connection, given) => {
    assert.equal(given.target.model, product.model);
    return reply;
  });
  assert.equal(edit.state.sku, sku);
  assert.equal(edit.state.draft.content.summary, '流量开关测试简介。');
  assert.deepEqual(await readCatalogue(), hws);

  const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#258482' } }).png().toBuffer();
  const files = [{ name: pdf.name, contentType: pdf.type, bytes: Buffer.from(await pdf.arrayBuffer()) },
    { name: '验收图.png', contentType: 'image/png', bytes: png }];
  const create = input(null, { mode: 'create', sku: null, useImage: true, files });
  const { files: ignored, ...meta } = create;
  assert.equal((await readAssistantInput(requestWith(meta, [pdf, new File([png], '验收图.png', { type: 'image/png' })]))).mode, 'create');
  await assert.rejects(readAssistantInput(requestWith({ ...meta, sku }, [pdf])), {status:400});
  const noIdentity = await editWithAssistant(editor, create, signal, async () => ({ ...emptyAnswer, identity: null, missing: ['型号'] }));
  assert.deepEqual(noIdentity.missing, ['型号']);
  assert.equal(noIdentity.state, undefined);
  const material = { ...reply, identity: { model: 'NEW-FLOW-01', category: 'flow' }, missing: [], mainImage: { file: 1, alt: '验收主图' } };
  await assert.rejects(editWithAssistant(editor, create, signal, async () => ({ ...material, action: 'publish' })), {status:422});
  const saved = await editWithAssistant(editor, create, signal, async (_connection, given) => {
    assert.equal(given.mode, 'create');
    assert.equal(given.target, undefined);
    assert.equal(given.content.name, '');
    return material;
  });
  assert.equal(saved.sku, 'new-flow-01');
  assert.equal(saved.state.published, undefined);
  assert.equal(saved.state.listed, false);
  assert.equal(saved.state.sources.length, 2);
  assert.equal(saved.state.events[0].actor.source, 'assistant');
  assert.ok(saved.missing.includes('已核对的英文内容'));
  const source = saved.state.sources.find(file => file.name === pdf.name);
  const { readCatalogueSource } = await jiti.import('../src/lib/catalogue/store.ts');
  assert.deepEqual(Buffer.from((await readCatalogueSource(source.id)).bytes), files[0].bytes);
  assert.equal(await readAsset(source.id), null);
  assert.equal(await readAsset(saved.state.draft.content.image.split('/').at(-1)), null);
  await assert.rejects(editWithAssistant(editor, create, signal, async () => material), {status:409});
  assert.equal((await readCatalogue(saved.sku)).head, saved.state.head);
});

test('switches the saved protocol explicitly and binds encrypted keys to it', async () => {
  const openai = { version, protocol: 'openai-responses', baseUrl: 'https://moonup.dev/v1', model: 'fixture-model', apiKey };
  const next = await prepareAssistantSettings(openai);
  const saved = await next.save();
  assert.equal(saved.protocol, openai.protocol);
  assert.equal((await assistantSettings()).protocol, openai.protocol);
  assert.equal((await loadAssistantConnection(saved.version)).apiKey, apiKey);
  await assert.rejects(loadAssistantConnection(version), { status: 409 });
  await assert.rejects(prepareAssistantSettings({ ...openai, version: saved.version, protocol: 'openai-chat', apiKey: '' }), { status: 400 });
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    assert.throws(() => approvedAssistantUrl('https://moonup.dev', 'openai-chat'));
    assert.equal(approvedAssistantUrl('https://moonup.dev', 'openai-chat', 'https://moonup.dev'), 'https://moonup.dev/v1');
  } finally { process.env.NODE_ENV = previous; }
  const db = await getCatalogueDatabase();
  await db.query("UPDATE catalogue_p0.assistant_connection SET protocol = 'openai-chat'");
  await assert.rejects(loadAssistantConnection(saved.version), { status: 503 });
});
