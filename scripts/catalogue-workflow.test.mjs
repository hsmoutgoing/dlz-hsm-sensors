import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createJiti } from 'jiti';
import sharp from 'sharp';

const jiti = createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
const { getCatalogueDatabase } = await jiti.import('../src/lib/catalogue/database.ts');
const { HWS10_DEFAULT_SUMMARY, CATALOGUE_MAX_IMAGE_BYTES } = await jiti.import('../src/lib/catalogue/types.ts');
const { catalogueCommand, isCatalogueEnabled, readAsset, readCatalogue, readTrialInventory, readPublishedHws10, uploadCatalogueAsset } =
  await jiti.import('../src/lib/catalogue/store.ts');
const root = fileURLToPath(new URL('..', import.meta.url));
const editor = { id: 'test-editor', label: 'Editor', role: 'editor' };
const publisher = { id: 'test-publisher', label: 'Publisher', role: 'publisher' };
const code = (name) => ({ name: 'CatalogueError', code: name });
let directory;

before(async () => {
  // Never use an inherited production URL or the shared developer database.
  delete process.env.CATALOGUE_DATABASE_URL;
  process.env.NODE_ENV = 'development';
  directory = await mkdtemp(join(tmpdir(), 'hsm-catalogue-'));
  process.env.HSM_CATALOGUE_LOCAL_DIR = directory;
});

after(async () => {
  if (!directory) return;
  const database = await getCatalogueDatabase();
  await database?.close();
  await rm(directory, { recursive: true, force: true });
});

function change(actor, state, command) {
  return catalogueCommand(actor, { expectedHead: state.head, ...command });
}

test('imports 17 published Level products and makes only HWS10 editable', async () => {
  assert.equal(isCatalogueEnabled(), true);
  const state = await readCatalogue();
  const database = await getCatalogueDatabase();
  const rows = await database.query(`SELECT p.sku, p.editable, r.content FROM catalogue_p0.products p
    JOIN catalogue_p0.revisions r ON r.sku = p.sku AND r.id = p.published_id`);
  assert.equal(rows.length, 17);
  assert.deepEqual(rows.filter((row) => row.editable).map((row) => row.sku), ['hws10-float-level-switch']);
  const inventory = await readTrialInventory();
  assert.equal(inventory.length, rows.length);
  assert.deepEqual(inventory[0], { editable: true, model: 'HWS10', sku: 'hws10-float-level-switch' });
  const remaining = inventory.slice(1).map(({ model }) => model);
  assert.deepEqual(remaining, remaining.toSorted());
  assert.equal(state.published.content.summary, HWS10_DEFAULT_SUMMARY);
  assert.equal(state.published.content.image, '/images/products/hws10-float-level-switch.jpg');
  assert.deepEqual(await readPublishedHws10(), state.published.content);
  assert.deepEqual(state.history, [state.published]);
  assert.deepEqual(state.events.map(({ action }) => action), ['seed']);
});

test('validates roles, content, asset references and reason before changing state', async () => {
  const state = await readCatalogue();
  const content = state.published.content;
  await assert.rejects(change({ ...editor, role: 'viewer' }, state, { action: 'save', content }), code('forbidden'));
  await assert.rejects(change(editor, state, { action: 'rollback', revisionId: state.published.id }), code('forbidden'));
  await assert.rejects(change(editor, state, { action: 'submit' }), code('conflict'));
  for (const bad of [
    { summary: '  ' }, { name: 'x'.repeat(121) }, { image: 'https://example.com/drawing.png' }, { specs: [] },
    { image: `/catalogue-image/${randomUUID()}` }, { summary: 'invalid\0text' },
    { specs: [{ title: 'Duplicate', rows: [{ label: 'Same', value: '1' }, { label: 'same', value: '2' }] }] },
  ]) {
    await assert.rejects(change(editor, state, { action: 'save', content: { ...content, ...bad } }), code('invalid'));
  }
  await assert.rejects(change(publisher, state, { action: 'reject', expectedSubmission: state.published.id, reason: ' ' }), code('invalid'));
  assert.deepEqual(await readCatalogue(), state);
});

test('saves immutable drafts, serializes writes, rejects stale reviews, publishes and rolls back', async () => {
  const initial = await readCatalogue();
  const original = initial.published;
  const content = { ...original.content, summary: 'Review candidate. 😀' };
  const first = await change(editor, initial, { action: 'save', content });
  assert.notEqual(first.head, initial.head);
  const saves = await Promise.allSettled([
    change(editor, first, { action: 'save', content: { ...content, summary: 'Competing tab 1.' } }),
    change(editor, first, { action: 'save', content: { ...content, summary: 'Competing tab 2.' } }),
  ]);
  assert.equal(saves.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(saves.find((result) => result.status === 'rejected').reason.code, 'conflict');
  const latest = await readCatalogue();
  assert.notEqual(latest.draft.id, first.draft.id);
  const database = await getCatalogueDatabase();
  assert.deepEqual((await database.query('SELECT content FROM catalogue_p0.revisions WHERE id = $1', [first.draft.id]))[0].content, content);
  assert.deepEqual(await readPublishedHws10(), original.content);

  const submitted = await change(editor, latest, { action: 'submit' });
  assert.deepEqual(submitted.submitted, latest.draft);
  assert.equal(submitted.draft, undefined);
  const approval = { action: 'publish', expectedSubmission: submitted.submitted.id };
  await assert.rejects(change(editor, submitted, approval), code('forbidden'));
  await assert.rejects(change(editor, submitted, { action: 'reject', expectedSubmission: submitted.submitted.id, reason: 'Check units.' }), code('forbidden'));
  for (const actor of [editor, publisher]) {
    await assert.rejects(change(actor, submitted, { action: 'save', content }), code('conflict'));
  }
  await assert.rejects(change(publisher, submitted, { ...approval, expectedSubmission: first.draft.id }), code('conflict'));
  const rejected = await change(publisher, submitted, { action: 'reject', expectedSubmission: submitted.submitted.id, reason: 'Check units.' });
  assert.equal(rejected.events[0].reason, 'Check units.');
  assert.deepEqual(rejected.draft, submitted.submitted);
  const resubmitted = await change(editor, rejected, { action: 'submit' });
  assert.equal(resubmitted.submitted.id, submitted.submitted.id);
  await assert.rejects(change(publisher, submitted, approval), code('conflict'));
  const publishes = await Promise.allSettled([change(publisher, resubmitted, approval), change(publisher, resubmitted, approval)]);
  assert.equal(publishes.filter((result) => result.status === 'fulfilled').length, 1);
  assert.equal(publishes.find((result) => result.status === 'rejected').reason.code, 'conflict');
  const live = await readCatalogue();
  assert.equal(live.published.id, submitted.submitted.id);
  assert.equal(live.events.filter(({ action }) => action === 'publish').length, 1);
  assert.deepEqual(await readPublishedHws10(), live.published.content);
  await assert.rejects(change(publisher, live, { action: 'rollback', revisionId: first.draft.id }), code('not_found'));
  const restored = await change(publisher, live, { action: 'rollback', revisionId: original.id });
  assert.deepEqual(restored.published, original);
  assert.deepEqual(restored.history, [original, live.published]);
  assert.notEqual(restored.head, initial.head);
  await assert.rejects(change(editor, initial, { action: 'save', content }), code('conflict'));
});

test('validates and re-encodes uploads; opens anonymous access only for active references', async () => {
  const initial = await readCatalogue();
  const png = await sharp({ create: { width: 5, height: 3, channels: 3, background: '#0000ff' } }).png().toBuffer();
  const image = { bytes: png, contentType: 'image/png' };
  await assert.rejects(uploadCatalogueAsset({ ...publisher, role: 'viewer' }, image), code('forbidden'));
  const editorUpload = await uploadCatalogueAsset(editor, image);
  assert.ok(await readAsset(editorUpload.id, true));
  for (const bad of [
    { bytes: Buffer.from('<svg/>'), contentType: 'image/svg+xml' },
    { ...image, bytes: Buffer.from('not an image') },
    { ...image, bytes: png.subarray(0, png.length / 2) },
    { ...image, bytes: Buffer.alloc(CATALOGUE_MAX_IMAGE_BYTES + 1) },
    { ...image, contentType: 'image/jpeg' },
  ]) await assert.rejects(uploadCatalogueAsset(editor, bad), code('invalid'));
  const uploaded = await uploadCatalogueAsset(publisher, image);
  assert.equal(uploaded.image, `/catalogue-image/${uploaded.id}`);
  assert.equal(uploaded.contentType, 'image/webp');
  assert.equal(await readAsset(uploaded.id), null);
  assert.equal(await readAsset('../not-an-id', true), null);
  const privateAsset = await readAsset(uploaded.id, true);
  assert.equal(privateAsset.contentType, 'image/webp');
  assert.equal((await sharp(privateAsset.bytes).metadata()).width, 5);
  assert.equal((await readCatalogue()).events[0].assetId, uploaded.id);
  const saved = await change(publisher, initial, { action: 'save', content: { ...initial.published.content, image: uploaded.image } });
  assert.deepEqual(saved.draft.actor, publisher);
  assert.deepEqual(await readPublishedHws10(), initial.published.content);
  await assert.rejects(change(publisher, saved, { action: 'publish', expectedSubmission: saved.draft.id }), code('conflict'));
  const submitted = await change(publisher, saved, { action: 'submit' });
  assert.deepEqual(submitted.events[0].actor, publisher);
  assert.deepEqual(await readPublishedHws10(), initial.published.content);
  assert.equal(await readAsset(uploaded.id), null);
  const published = await change(publisher, submitted, { action: 'publish', expectedSubmission: submitted.submitted.id });
  assert.ok(await readAsset(uploaded.id));
  await change(publisher, published, { action: 'rollback', revisionId: initial.published.id });
  assert.equal(await readAsset(uploaded.id), null);
  assert.ok(await readAsset(uploaded.id, true));
});

test('reopens persisted draft, published pointer and audit in a fresh process', async () => {
  // Use a separate directory: a PGlite file database belongs to one process at a time.
  const fresh = await mkdtemp(join(tmpdir(), 'hsm-catalogue-restart-'));
  try {
    const run = (source) => JSON.parse(execFileSync(process.execPath, ['--conditions=react-server', '--input-type=module', '-e', `
      import { createJiti } from 'jiti';
      import { fileURLToPath } from 'node:url';
      const loader = createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
      const { catalogueCommand, readCatalogue } = await loader.import('./src/lib/catalogue/store.ts');
      const { getCatalogueDatabase } = await loader.import('./src/lib/catalogue/database.ts');
      ${source}
      await (await getCatalogueDatabase()).close();
    `], { cwd: root, env: { ...process.env, HSM_CATALOGUE_LOCAL_DIR: fresh }, encoding: 'utf8', timeout: 15_000 }));
    const written = run(`const state = await readCatalogue();
      const next = await catalogueCommand(${JSON.stringify(editor)}, { action: 'save', expectedHead: state.head,
        content: { ...state.published.content, summary: 'Persist across process exit.' } });
      console.log(JSON.stringify(next));`);
    assert.deepEqual(run('console.log(JSON.stringify(await readCatalogue()));'), written);
  } finally {
    await rm(fresh, { recursive: true, force: true });
  }
});

test('grants only server application privileges to the private schema', async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const temporary = await mkdtemp(join(tmpdir(), 'hsm-catalogue-privileges-'));
  const db = await PGlite.create(temporary);
  try {
    await db.exec('CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role; CREATE ROLE hsm_catalogue_app;');
    await db.exec(await readFile(join(root, 'docs/catalogue-p0.sql'), 'utf8'));
    const { rows } = await db.query(`SELECT
        NOT has_schema_privilege('anon', 'catalogue_p0', 'USAGE') AS anon_denied,
        NOT has_schema_privilege('authenticated', 'catalogue_p0', 'USAGE') AS authenticated_denied,
        NOT has_table_privilege('service_role', 'catalogue_p0.revisions', 'SELECT') AS service_denied,
        has_table_privilege('hsm_catalogue_app', 'catalogue_p0.revisions', 'SELECT,INSERT') AS app_allowed,
        NOT has_table_privilege('hsm_catalogue_app', 'catalogue_p0.revisions', 'UPDATE,DELETE') AS immutable,
        has_column_privilege('hsm_catalogue_app', 'catalogue_p0.products', 'head', 'UPDATE') AS head_allowed,
        NOT has_column_privilege('hsm_catalogue_app', 'catalogue_p0.products', 'editable', 'UPDATE') AS editable_denied`);
    assert.ok(Object.values(rows[0]).every(Boolean), JSON.stringify(rows));
  } finally {
    await db.close();
    await rm(temporary, { recursive: true, force: true });
  }
});

test('is disabled in production without a URL and never masks configured connection failure', async () => {
  const run = (url) => JSON.parse(execFileSync(process.execPath, ['--conditions=react-server', '--input-type=module', '-e', `
    import { createJiti } from 'jiti';
    import { fileURLToPath } from 'node:url';
    const { isCatalogueEnabled, readPublishedHws10 } = await createJiti(import.meta.url, { alias: { 'server-only': fileURLToPath(import.meta.resolve('server-only')) } }).import('./src/lib/catalogue/store.ts');
    let published;
    try { published = await readPublishedHws10(); } catch { published = 'failed'; }
    console.log(JSON.stringify({ enabled: isCatalogueEnabled(), published }));
  `], { cwd: root, env: { ...process.env, NODE_ENV: 'production', CATALOGUE_DATABASE_URL: url }, encoding: 'utf8' }));
  assert.deepEqual(run(''), { enabled: false, published: null });
  assert.deepEqual(run('postgres://nonexistent:nonexistent@127.0.0.1:1/db'), { enabled: true, published: 'failed' });
});
