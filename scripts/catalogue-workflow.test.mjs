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
const { catalogueContentForLocale, catalogueForEditing } = await jiti.import('../src/lib/catalogue/localized-content.ts');
const { catalogueCommand, isCatalogueEnabled, readAsset, readCatalogue, readCatalogueEntries, readPublicCatalogue, createCatalogueProduct, readPublishedHws10, uploadCatalogueAsset } =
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
  return catalogueCommand(actor, { sku: state.sku, expectedHead: state.head, ...command });
}

test('keeps 68 editable products and the withdrawn HWS10 history', async () => {
  assert.equal(isCatalogueEnabled(), true);
  const state = await readCatalogue();
  const database = await getCatalogueDatabase();
  const rows = await database.query(`SELECT p.sku, p.editable, r.content FROM catalogue_p0.products p
    JOIN catalogue_p0.revisions r ON r.sku = p.sku AND r.id = p.published_id`);
  assert.equal(rows.length, 68);
  assert.ok(rows.every(row => row.editable));
  const inventory = await readCatalogueEntries();
  assert.equal(inventory.length, rows.length);
  assert.deepEqual(inventory.filter(item => item.visibility === 'unlisted').map(item => item.model).sort(),
    ["HCT40","HLS01","HPS20","HPS2088","HSM-PTZ-M","HSM1000","HSM300","HTS11","HWS10","HWT100","HWT20","HWT2088","PCC100","PCC216","PDD1020","TPT100","TPT2088"]);
  assert.equal(inventory.filter(item => item.model.startsWith('HSMUF')).length, 7);
  assert.deepEqual(inventory.filter(item => item.category === 'vibration').map(item => item.model), ['HSMWZ-121', 'HSMWZ-211']);
  assert.deepEqual(new Set((await readPublicCatalogue()).map(item => item.sku)), new Set(inventory.filter(item => item.visibility === 'listed').map(item => item.sku)));
  assert.equal(state.published.content.name, '杆式浮球液位开关');
  assert.match(state.published.content.summary, /磁性浮球/);
  assert.equal(state.published.content.specs[0].title, '测量');
  assert.equal(catalogueContentForLocale(state.published.content, 'en').summary, HWS10_DEFAULT_SUMMARY);
  assert.equal(catalogueContentForLocale(state.published.content, 'en').name, 'Rod Float Level Switch');
  assert.equal(state.published.content.image, '/images/products/hws10-float-level-switch.jpg');
  assert.equal(await readPublishedHws10(), null);
  assert.deepEqual(state.history, [state.published]);
  assert.deepEqual(state.events.map(({ action }) => action), ['seed']);
  await change(publisher, state, { action: 'list' });
  assert.deepEqual(await readPublishedHws10(), state.published.content);
});

test('an open catalogue with the previous wired category resolves both models before restart', async () => {
  const database = await getCatalogueDatabase();
  const sku = 'hsmwz-121';
  await database.query("UPDATE catalogue_p0.products SET category = 'iot' WHERE sku = $1", [sku]);
  try {
    const models = (await readPublicCatalogue()).filter(item => item.category === 'vibration');
    assert.deepEqual(models.map(item => item.sku), ['hsmwz-121', 'hsmwz-211']);
    assert.equal((await readCatalogue(sku)).category, 'vibration');
    assert.equal((await readCatalogueEntries()).find(item => item.sku === sku).category, 'vibration');
    const before = await readCatalogue(sku);
    globalThis.hsmLocalCatalogueVersions.delete('local:' + directory);
    const clients = await Promise.all([getCatalogueDatabase(), getCatalogueDatabase()]);
    assert.ok(clients.every(client => client === database));
    const upgraded = await readCatalogue(sku);
    assert.equal(upgraded.history.length, before.history.length + 1);
    assert.equal(upgraded.published.content.specs.flatMap(group => group.rows).length, 20);
    assert.equal((await readCatalogue(sku)).published.id, upgraded.published.id);
  } finally {
    await database.query("UPDATE catalogue_p0.products SET category = 'vibration' WHERE sku = $1", [sku]);
  }
});

test('discards only the selected draft and never changes the approved product', async () => {
  const initial = await readCatalogue();
  const { english: _, ...published } = catalogueForEditing(initial).published.content;
  const first = await change(editor, initial, { action: 'save', content: { ...published, summary: '测试草稿。' } });
  const deleteFirst = { action: 'discard-draft', expectedDraft: first.draft.id };
  const queued = await change(editor, first, { action: 'submit' });
  await assert.rejects(change(editor, queued, deleteFirst), code('conflict'));
  const returned = await change(publisher, queued, { action: 'reject', expectedSubmission: queued.submitted.id, reason: '测试退回' });
  const replacement = await change(editor, returned, { action: 'save', content: { ...published, summary: '新草稿。' } });
  await assert.rejects(change(editor, returned, deleteFirst), code('conflict'));
  await assert.rejects(change(editor, replacement, deleteFirst), code('conflict'));
  const removed = await change(editor, replacement, { ...deleteFirst, expectedDraft: replacement.draft.id });
  assert.equal(removed.draft, undefined);
  assert.equal(removed.listed, initial.listed);
  assert.equal(removed.archived, false);
  assert.deepEqual(removed.published, initial.published);
  assert.deepEqual(removed.history, initial.history);
  assert.deepEqual(await readPublishedHws10(), initial.published.content);
  assert.equal(removed.events[0].action, 'discard-draft');
  assert.equal(removed.events[0].revisionId, replacement.draft.id);
});

test('discarding a never-approved draft sends it to the recycle bin and preserves it for recovery', async () => {
  const draft = await createCatalogueProduct(editor, { model: 'DRAFT-BIN-01', category: 'level',
    content: { name: '液位测试产品', summary: '回收站测试。', specs: [], image: '', imageAlt: '' } });
  const command = { action: 'discard-draft', expectedDraft: draft.draft.id };
  const archived = await change(editor, draft, command);
  assert.equal(archived.archived, true);
  assert.equal(archived.listed, false);
  assert.equal(archived.published, undefined);
  assert.equal(archived.draft.id, draft.draft.id);
  assert.equal((await readCatalogueEntries()).find(item => item.sku === draft.sku).visibility, 'archived');
  assert.ok(!(await readPublicCatalogue()).some(item => item.sku === draft.sku));
  await assert.rejects(change(editor, archived, { action: 'restore' }), code('forbidden'));
  const restored = await change(publisher, archived, { action: 'restore' });
  assert.equal(restored.archived, false);
  assert.equal(restored.listed, false);
  assert.deepEqual(restored.draft, draft.draft);
  await change(publisher, restored, { action: 'archive' });
});

test('validates roles, content, asset references and reason before changing state', async () => {
  const state = await readCatalogue();
  const { english: _english, ...content } = catalogueForEditing(state).published.content;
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
  const { english: _english, ...current } = catalogueForEditing(initial).published.content;
  const content = { ...current, summary: '送审候选稿。😀' };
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
  const saved = (await database.query('SELECT content FROM catalogue_p0.revisions WHERE id = $1', [first.draft.id]))[0].content;
  assert.deepEqual(catalogueContentForLocale(saved, 'zh'), content);
  assert.deepEqual(catalogueContentForLocale(saved, 'en'), catalogueContentForLocale(original.content, 'en'));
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
  assert.notEqual(catalogueContentForLocale(live.published.content, 'zh').summary, original.content.summary);
  assert.equal(catalogueContentForLocale(live.published.content, 'en').summary, HWS10_DEFAULT_SUMMARY);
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
  const { english: _english, ...content } = catalogueForEditing(initial).published.content;
  const saved = await change(publisher, initial, { action: 'save', content: { ...content, image: uploaded.image } });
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
      const { catalogueForEditing } = await loader.import('./src/lib/catalogue/localized-content.ts');
      ${source}
      await (await getCatalogueDatabase()).close();
    `], { cwd: root, env: { ...process.env, HSM_CATALOGUE_LOCAL_DIR: fresh }, encoding: 'utf8', timeout: 15_000 }));
    const legacy = run(`const { withdrawnModels } = await loader.import('./src/lib/catalogue/range.ts');
      withdrawnModels.clear();
      console.log(JSON.stringify(await readCatalogue()));`);
    assert.equal(legacy.listed, true);
    const migrated = run('console.log(JSON.stringify(await readCatalogue()));');
    assert.equal(migrated.listed, false);
    assert.equal(migrated.published.id, legacy.published.id);
    assert.equal(migrated.events.filter(event => event.action === 'unlist').length, 1);
    const written = run(`const initial = await readCatalogue();
      const state = await catalogueCommand(${JSON.stringify(publisher)}, { action: 'list', expectedHead: initial.head });
      const { english: _english, ...content } = catalogueForEditing(state).published.content;
      content.summary = '服务重启后仍保留草稿。';
      content.specs[0].rows[0].label = '改名后的参数';
      const next = await catalogueCommand(${JSON.stringify(editor)}, { action: 'save', expectedHead: state.head, content });
      console.log(JSON.stringify(next));`);
    assert.deepEqual(run('console.log(JSON.stringify(await readCatalogue()));'), written);
    const oldWired = run(`const database = await getCatalogueDatabase();
      await database.query("UPDATE catalogue_p0.products SET category = 'iot', listed = false WHERE sku = 'hsmwz-121'");
      console.log(JSON.stringify((await readCatalogue('hsmwz-121')).published.id));`);
    const wired = run("console.log(JSON.stringify(await readCatalogue('hsmwz-121')));");
    assert.equal(wired.category, 'vibration');
    assert.equal(wired.listed, false);
    assert.ok(wired.history.some(item => item.id === oldWired));
    assert.notEqual(wired.published.id, oldWired);
    assert.deepEqual(run('console.log(JSON.stringify(await readCatalogue()));'), written);
    const difference = run(`const { catalogueChanges } = await loader.import('./src/lib/catalogue/changes.ts');
      const {published, draft} = catalogueForEditing(await readCatalogue());
      console.log(JSON.stringify(catalogueChanges(published.content, draft.content).map(({kind, after}) => [kind, after])));`);
    assert.deepEqual(difference, [['spec-label', '改名后的参数'], ['summary', '服务重启后仍保留草稿。']]);
  } finally {
    await rm(fresh, { recursive: true, force: true });
  }
});

test('new products require approval and independent listing; archive keeps versions and managed image private', async () => {
  const { emptyCatalogueContent } = await jiti.import('../src/lib/catalogue/types.ts');
  const identity = { model: 'QA-LIFE-01', category: 'flow', content: emptyCatalogueContent };
  const draft = await createCatalogueProduct(editor, identity);
  assert.equal(draft.published, undefined);
  assert.equal(draft.listed, false);
  await assert.rejects(createCatalogueProduct(editor, { ...identity, model: 'qa-life-01' }), code('conflict'));
  await assert.rejects(createCatalogueProduct(editor, { ...identity, model: 'HWS10' }), code('conflict'));
  await assert.rejects(change(editor, draft, { action: 'submit' }), code('invalid'));
  const bytes = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#264567' } }).png().toBuffer();
  const image = await uploadCatalogueAsset(editor, { bytes, contentType: 'image/png' }, draft.sku);
  const content = { name: '验收流量开关', summary: '用于产品库验收。', image: image.image, imageAlt: '验收主图',
    specs: [{ title: '输出', rows: [{ label: '信号', value: '4–20 mA' }] }] };
  const another = await readCatalogue('hws10-float-level-switch');
  await assert.rejects(change(editor, another, { action: 'save', content: { ...another.published.content, image: image.image, english: undefined } }), code('invalid'));
  const english = { ...content, name: 'Acceptance flow switch', summary: 'Synthetic product for acceptance.', imageAlt: 'Fixture image',
    specs: [{ title: 'Output', rows: [{ label: 'Signal', value: '4–20 mA' }] }] };
  const complete = await change(editor, draft, { action: 'save', content, english });
  const submitted = await change(editor, complete, { action: 'submit' });
  assert.equal(await readAsset(image.id), null);
  await assert.rejects(change(editor, submitted, { action: 'list' }), code('forbidden'));
  const approved = await change(publisher, submitted, { action: 'publish', expectedSubmission: submitted.submitted.id });
  assert.ok(!(await readPublicCatalogue()).some(item => item.sku === draft.sku));
  const listed = await change(publisher, approved, { action: 'list' });
  assert.equal((await readPublicCatalogue()).find(item => item.sku === draft.sku).content.english.name, english.name);
  assert.ok(await readAsset(image.id));
  const unlisted = await change(publisher, listed, { action: 'unlist' });
  assert.equal(await readAsset(image.id), null);
  const archived = await change(publisher, unlisted, { action: 'archive' });
  assert.equal(archived.history[0].id, approved.published.id);
  assert.ok(await readAsset(image.id, true));
  await assert.rejects(change(editor, archived, { action: 'save', content }), code('forbidden'));
  await assert.rejects(createCatalogueProduct(editor, identity), code('conflict'));
  const restored = await change(publisher, archived, { action: 'restore' });
  assert.equal(restored.archived, false);
  assert.equal(restored.listed, false);
  assert.equal(restored.published.id, approved.published.id);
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
        NOT has_column_privilege('hsm_catalogue_app', 'catalogue_p0.products', 'model', 'UPDATE') AS model_update_denied,
        NOT has_table_privilege('hsm_catalogue_app', 'catalogue_p0.sources', 'UPDATE,DELETE') AS source_immutable,
        NOT has_table_privilege('authenticated', 'catalogue_p0.sources', 'SELECT') AS source_private`);
    assert.ok(Object.values(rows[0]).every(Boolean), JSON.stringify(rows));
  } finally {
    await db.close();
    await rm(temporary, { recursive: true, force: true });
  }
});

test('read-only inventory check and rollout agree, stop on conflicts and roll back a late failure', async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const { seedCatalogue } = await jiti.import('../src/lib/catalogue/database.ts');
  const { inspectRange, RangeConflict } = await jiti.import('../src/lib/catalogue/rollout.ts');
  const db = await PGlite.create();
  const query = async (sql, args) => (await db.query(sql, args)).rows;
  const database = { transaction: callback => db.transaction(tx => callback(async (sql, args) => (await tx.query(sql, args)).rows)) };
  try {
    await db.exec(await readFile(join(root, 'docs/catalogue-p0.sql'), 'utf8'));
    await seedCatalogue(database, 'managed');
    await db.exec("UPDATE catalogue_p0.products SET listed = true; UPDATE catalogue_p0.events SET actor = '{}'");
    const snapshot = () => query('SELECT sku, head, listed, published_id, draft_id FROM catalogue_p0.products ORDER BY sku');
    const original = await snapshot();
    const plan = await inspectRange(async (sql, args) => {
      assert.match(sql, /^SELECT /);
      assert.doesNotMatch(sql, /FOR UPDATE/);
      return query(sql, args);
    });
    assert.equal(plan.listed, 66);
    assert.equal(plan.changes.length, 19);
    assert.equal(plan.changes.filter(item => item.action === '下架').length, 17);
    assert.equal(plan.changes.filter(item => item.action === '新建').length, 2);
    assert.deepEqual(await snapshot(), original);
    await db.exec("UPDATE catalogue_p0.products SET model = 'HSMWZ-121' WHERE model = 'HWS10'");
    const mismatched = await snapshot();
    await assert.rejects(seedCatalogue(database, 'rollout'), error => {
      assert.ok(error instanceof RangeConflict);
      assert.deepEqual(error.report.changes.filter(item => item.action === '冲突').map(item => item.model).sort(), ['HSMWZ-121', 'HWS10']);
      return true;
    });
    assert.deepEqual(await snapshot(), mismatched);
    await db.exec("UPDATE catalogue_p0.products SET model = 'HWS10' WHERE model = 'HSMWZ-121'");
    await db.exec("ALTER TABLE catalogue_p0.events ADD CONSTRAINT test_stop CHECK (action <> 'unlist')");
    await assert.rejects(seedCatalogue(database, 'rollout'), /test_stop/);
    assert.deepEqual(await snapshot(), original);
    await db.exec('ALTER TABLE catalogue_p0.events DROP CONSTRAINT test_stop');
    const applied = await seedCatalogue(database, 'rollout');
    assert.deepEqual(applied.changes, plan.changes);
    assert.equal(applied.total, 68);
    assert.equal(applied.listed, 49);
    const updated = await snapshot();
    const revisions = new Map(updated.map(row => [row.sku, row.published_id]));
    for (const row of original) assert.equal(revisions.get(row.sku), row.published_id);
    assert.ok((await inspectRange(query)).changes.every(item => item.action === '保留'));
  } finally {
    await db.close();
  }
});

test('managed rollout creates two drafts once and preserves manual relisting', async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const { seedCatalogue } = await jiti.import('../src/lib/catalogue/database.ts');
  const db = await PGlite.create();
  const database = { transaction: callback => db.transaction(tx => callback(async (sql, args) => (await tx.query(sql, args)).rows)) };
  try {
    await db.exec(await readFile(join(root, 'docs/catalogue-p0.sql'), 'utf8'));
    await seedCatalogue(database, 'managed');
    assert.equal((await db.query('SELECT sku FROM catalogue_p0.products')).rows.length, 66);
    await db.exec("UPDATE catalogue_p0.products SET listed = true WHERE model = 'HWS10'; UPDATE catalogue_p0.events SET actor = '{}' WHERE sku = 'hws10-float-level-switch';");
    await seedCatalogue(database, 'rollout');
    const readDrafts = async () => (await db.query("SELECT draft_id FROM catalogue_p0.products WHERE category = 'vibration' AND draft_id IS NOT NULL AND published_id IS NULL AND NOT listed ORDER BY sku")).rows;
    const drafts = await readDrafts();
    assert.equal(drafts.length, 2);
    const listed = async () => (await db.query("SELECT listed FROM catalogue_p0.products WHERE model = 'HWS10'")).rows[0].listed;
    assert.equal(await listed(), false);
    await db.exec("UPDATE catalogue_p0.products SET listed = true WHERE model = 'HWS10'");
    const repeated = await seedCatalogue(database, 'rollout');
    assert.equal(repeated.changes.find(item => item.model === 'HWS10').action, '保留已恢复');
    assert.deepEqual(await readDrafts(), drafts);
    assert.equal(await listed(), true);
  } finally {
    await db.close();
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
