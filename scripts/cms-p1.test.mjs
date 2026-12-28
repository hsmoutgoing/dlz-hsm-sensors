import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { createJiti } from 'jiti';

const jiti = createJiti(import.meta.url, { alias: { '@': resolve('src'), 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
const { getCmsDatabase } = await jiti.import('../src/lib/cms/database.ts');
const { getCmsDocument, executeCmsCommand, writeAssistantCopy } = await jiti.import('../src/lib/cms/store.ts');
const { assistantCopyFields, prepareCopy } = await jiti.import('../src/lib/cms/assistant-copy.ts');
const { activeFeature, featuredProductSchema } = await jiti.import('../src/lib/cms/featured.ts');
const { confirmedSeriesLinks } = await jiti.import('../src/lib/cms/series-links.ts');
const { rankSearch } = await jiti.import('../src/lib/new-fresh/search-ranking.ts');
const { searchPublished } = await jiti.import('../src/lib/new-fresh/public-search.ts');
const { featuredProducts } = await jiti.import('../src/lib/new-fresh/featured-products.ts');
const { getPublishedHomeData } = await jiti.import('../src/lib/cms/loader.ts');
const { getCatalogueDatabase } = await jiti.import('../src/lib/catalogue/database.ts');
const { catalogueCommand, readCatalogue } = await jiti.import('../src/lib/catalogue/store.ts');
const { catalogueForEditing } = await jiti.import('../src/lib/catalogue/localized-content.ts');
const { getPublicProducts } = await jiti.import('../src/lib/catalogue/published.ts');
const { POST: submitInquiry } = await jiti.import('../src/app/api/inquiries/route.ts');
const { GET: search } = await jiti.import('../src/app/api/new-search/route.ts');

const editor = { id: 'qa-editor', label: '测试编辑', role: 'editor' };
const publisher = { id: 'qa-admin', label: '测试管理员', role: 'publisher' };
let dir;
before(async () => {
  for (const key of ['VERCEL', 'CMS_DATABASE_URL', 'CATALOGUE_DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'TURNSTILE_SECRET_KEY', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY']) delete process.env[key];
  process.env.NODE_ENV = 'development';
  dir = await mkdtemp(join(tmpdir(), 'hsm-p1-tests-'));
  process.env.HSM_CMS_LOCAL_DIR = join(dir, 'cms');
  process.env.HSM_CATALOGUE_LOCAL_DIR = join(dir, 'catalogue');
  process.env.HSM_CMS_R2_LOCAL_DIR = join(dir, 'r2');
});
after(async () => {
  if (!dir) return;
  await (await getCmsDatabase())?.close();
  await (await getCatalogueDatabase())?.close();
  await rm(dir, { recursive: true, force: true });
});

test('search prioritizes exact normalized models, supports term order and bilingual text', async () => {
  const hits = [
    { href: '/story', title: 'About HWS20', description: '', kind: 'article' },
    { href: '/model', title: 'Float switch', description: 'Rod operated', kind: 'model', models: ['HWS-20'] },
  ];
  assert.equal(rankSearch(hits, 'ＨＷＳ ２０')[0].href, '/model');
  assert.equal(rankSearch(hits, 'rod float')[0].href, '/model');
  const response = await search(new Request('http://localhost/api/new-search?q=HWS-20&lang=zh'));
  assert.equal(response.status, 200);
  assert.match((await response.json()).results[0].title, /^HWS20.*浮球/);
  assert.ok((await searchPublished('浮球', 'en')).some(item => item.title.includes('HWS20')));
});

test('scheduled features render only listed targets and preserve category and series rules', async () => {
  const feature = { target: 'model:hws20-float-level-switch', titleZh: '测试重点产品', titleEn: 'QA featured model',
    summaryZh: '', summaryEn: '', imageSrc: '', videoSrc: '', start: '2025-01-01T00:00:00.000Z', end: '2099-01-01T00:00:00.000Z' };
  assert.ok(featuredProductSchema.safeParse(feature).success);
  assert.equal(activeFeature(feature, Date.parse(feature.end)), false);
  assert.equal(featuredProductSchema.safeParse({ ...feature, end: feature.start }).success, false);
  assert.equal(featuredProductSchema.safeParse({ ...feature, imageSrc: '//wrong.invalid/a' }).success, false);
  const home = await getPublishedHomeData('zh');
  const withFeature = { ...home, featuredProducts: [feature] };
  assert.equal((await featuredProducts(withFeature, 'zh'))[0].title, feature.titleZh);
  const model = await readCatalogue('hws20-float-level-switch');
  const hidden = await catalogueCommand(publisher, { action: 'unlist', sku: model.sku, expectedHead: model.head });
  assert.deepEqual(await featuredProducts(withFeature, 'zh'), []);
  assert.equal((await searchPublished('HWS20', 'en')).some(item => item.title.startsWith('HWS20 ·')), false);
  await catalogueCommand(publisher, { action: 'list', sku: model.sku, expectedHead: hidden.head });
  const legacy = ['mps10-rod-displacement-transducer', 'mds10-draw-wire-transducer', 'mms10-magnetostrictive-displacement-transducer'];
  assert.deepEqual(confirmedSeriesLinks('gofa', legacy), []);
  assert.deepEqual(confirmedSeriesLinks('gofa', legacy, true), legacy);
});

test('unlisting and restoring each vibration model updates features, comparison, inquiry, search and sitemap', async () => {
  const { default: sitemap } = await jiti.import('../src/app/sitemap.ts');
  const { resolveSubject } = await jiti.import('../src/lib/inquiries/subject.ts');
  const { listAvailableCatalogueSkus } = await jiti.import('../src/lib/cms/pim-bridge.ts');
  const home = { featuredProducts: [] };
  for (const sku of ['hsmwz-211', 'hsmwz-121']) {
    const original = await readCatalogue(sku);
    const subject = { kind: 'model', key: original.model };
    const path = '/new/products/models/vibration/' + sku;
    const visible = async () => [
      (await sitemap()).some(entry => new URL(entry.url).pathname === path),
      (await searchPublished(original.model, 'zh')).some(hit => hit.href === path),
      (await listAvailableCatalogueSkus('en')).some(item => item.sku === sku),
      (await resolveSubject(subject, 'zh'))?.key === original.model,
    ];
    const hidden = await catalogueCommand(publisher, { action: 'unlist', sku, expectedHead: original.head });
    try {
      assert.deepEqual(await visible(), [false, false, false, false]);
      const remaining = (await featuredProducts(home, 'en')).find(item => item.category === 'vibration');
      assert.equal(remaining.href.endsWith(sku), false);
      assert.doesNotMatch(remaining.image, /temperature-vibration-series/);
      assert.doesNotMatch(remaining.advantage.body, sku === 'hsmwz-211' ? /LoRa|FanMesh/ : /RS485/);
      assert.equal((await resolveSubject({ kind: 'model', key: 'UB300-18GM45' }, 'en')).key, 'HSMUF300-18GM45');
    } finally {
      await catalogueCommand(publisher, { action: 'list', sku, expectedHead: hidden.head });
    }
    assert.deepEqual(await visible(), [true, true, true, true]);
    assert.deepEqual((await readCatalogue(sku)).history, original.history);
  }
});

test('retired vibration campaigns stay out of public navigation, search and inquiry choices', async () => {
  const { getPublication } = await jiti.import('../src/lib/cms/publication.ts');
  const { resolveSubject } = await jiti.import('../src/lib/inquiries/subject.ts');
  for (const locale of ['en', 'zh', 'de', 'es', 'fr', 'ja']) {
    const site = await getPublication(locale);
    for (const key of ['gofa', 'emax-3', 'azipod']) {
      assert.equal(site.visible('/new/products/' + key), false);
      assert.equal(site.get('product_line:' + key), null);
    }
    const content = ['industry:', 'chrome:', 'area:', 'product_line:', 'article:', 'page:campaign:'].flatMap(prefix => site.list(prefix));
    assert.doesNotMatch(JSON.stringify(content), /HSM-WZ|HSMWZ-LR01|262,144|4G CAT1|CQCIT26/i);
  }
  assert.equal(await resolveSubject({ kind: 'series', key: 'emax-3' }, 'en'), null);
  assert.deepEqual(await searchPublished('HSM-WZ221', 'zh'), []);
});

test('multi-model inquiry resolves published same-category selections and rejects mixed categories', async () => {
  const make = compare => submitInquiry(new Request('http://localhost/api/inquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    name: 'QA visitor', company: 'Test fixture', email: 'qa@example.invalid', intent: 'quote', message: 'Synthetic test message only.',
    selection: { kind: 'model', key: 'HWS20' }, elapsedMs: 5000, compare, requestId: randomUUID(),
  }) }));
  assert.equal((await make(['HSM10'])).status, 422);
  assert.equal((await make(['HWT10', 'hwt10'])).status, 422);
  const response = await make(['HWT10']);
  assert.equal(response.status, 201);
  const { getInquiryStore } = await jiti.import('../src/lib/inquiries/store.ts');
  const [record] = await getInquiryStore().list(1);
  assert.equal(record.model, 'HWS20');
  assert.match(record.message, /HWS20.*\n.*HWT10/);
});

test('CMS AI applies a confirmed batch atomically, pins heads, audits and restores the previous draft', async () => {
  const home = await getCmsDocument('page:home');
  const industry = await getCmsDocument('industry:chemical');
  const edit = (doc, path, text) => ({ key: doc.docKey, head: doc.head, edits: [{ field: assistantCopyFields(doc.published.payload).findIndex(item => item.path === path), text }] });
  const homeEdit = edit(home, 'hero.headline', 'Test industrial headline');
  const industryEdit = edit(industry, 'heroSubtitle', 'Test industrial description');
  assert.ok(homeEdit.edits[0].field >= 0 && industryEdit.edits[0].field >= 0);
  assert.equal(assistantCopyFields(home.published.payload).some(item => item.path.includes('href') || item.path.includes('Src')), false);
  assert.equal(prepareCopy('page_home', home.published.payload, [{ field: 119, text: 'invalid field' }]), null);
  await assert.rejects(writeAssistantCopy(editor, [industryEdit, { ...homeEdit, head: randomUUID() }]), { status: 409 });
  assert.equal((await getCmsDocument(industry.docKey)).draft, undefined);
  const saved = await writeAssistantCopy(editor, [homeEdit, industryEdit]);
  const changed = await getCmsDocument(home.docKey);
  assert.equal(changed.published.id, home.published.id);
  assert.equal(changed.draft.actor.source, 'assistant');
  assert.equal(changed.draft.payload.hero.headline, 'Test industrial headline');
  assert.equal(changed.draft.payload.hero.cta.href, home.published.payload.hero.cta.href);
  await assert.rejects(writeAssistantCopy(editor, [homeEdit]), { status: 409 });
  await assert.rejects(writeAssistantCopy(publisher, saved.map(item => ({ ...item, edits: [] })), true), { status: 409 });
  await writeAssistantCopy(editor, saved.map(item => ({ ...item, edits: [] })), true);
  assert.equal((await getCmsDocument(home.docKey)).draft, undefined);
  const now = await getCmsDocument(home.docKey);
  await assert.rejects(executeCmsCommand({ docKey: now.docKey, actor: { ...publisher, source: 'assistant' }, command: { action: 'unlist', expectedHead: now.head } }), { status: 403 });
});

test('an existing model accepts separately edited English while protecting current publication', async () => {
  const model = catalogueForEditing(await readCatalogue('hws20-float-level-switch'));
  const { english, ...content } = model.published.content;
  const revised = { ...english, summary: 'Reviewed English description for the existing model.' };
  const saved = await catalogueCommand(editor, { action: 'save', sku: model.sku, expectedHead: model.head, content, english: revised });
  assert.equal(saved.draft.content.english.summary, revised.summary);
  assert.equal(saved.published.id, model.published.id);
  assert.equal((await getPublicProducts('en')).find(item => item.slug === model.sku).summary, english.summary);
  const chineseEdit = await catalogueCommand(editor, { action: 'save', sku: model.sku, expectedHead: saved.head, content: { ...content, summary: '本地测试中文简介' } });
  assert.equal(chineseEdit.draft.content.english.summary, revised.summary);
});
