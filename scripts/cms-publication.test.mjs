import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, test } from 'node:test';
import { createJiti } from 'jiti';

const root = await mkdtemp(join(tmpdir(), 'cms-publication-'));
for (const key of Object.keys(process.env)) {
  if (/^(CMS_|CATALOGUE_|CLOUDFLARE_|VERCEL)/.test(key)) delete process.env[key];
}
Object.assign(process.env, {
  NODE_ENV: 'development', HSM_CMS_LOCAL_DIR: join(root, 'cms'),
  HSM_CATALOGUE_LOCAL_DIR: join(root, 'catalogue'), HSM_CMS_R2_LOCAL_DIR: join(root, 'media'),
});
const jiti = createJiti(import.meta.url, { alias: { '@': resolve('src'), 'server-only': fileURLToPath(import.meta.resolve('server-only')) } });
const cms = await jiti.import('../src/lib/cms/loader.ts');
const { heroLink } = await jiti.import('../src/lib/new-fresh/hero-link.ts');
const { translate } = await jiti.import('../src/lib/new-fresh/translate.ts');
const store = await jiti.import('../src/lib/cms/store.ts');
const { defaultContact } = await jiti.import('../src/lib/cms/site-settings.ts');
const { getCmsDatabase } = await jiti.import('../src/lib/cms/database.ts');
const { getCatalogueDatabase } = await jiti.import('../src/lib/catalogue/database.ts');
const { putR2Object, deleteR2Object } = await jiti.import('../src/lib/cms/cloudflare-r2.ts');
const { GET } = await jiti.import('../src/app/api/cms/media/[id]/route.ts');
const db = await getCmsDatabase();
const catalogue = await getCatalogueDatabase();
after(async () => {
  await Promise.all([db.close(), catalogue.close()]);
  await rm(root, { recursive: true, force: true });
});
const actor = { id: 'review', role: 'publisher', label: '管理员' };
async function change(docKey, action, fields = {}) {
  const doc = await store.getCmsDocument(docKey);
  return store.executeCmsCommand({ actor, docKey, command: { action, expectedHead: doc.head, ...fields } });
}
async function draft(docKey, patch) {
  const doc = await store.getCmsDocument(docKey);
  await change(docKey, 'save', { payload: { ...doc.published.payload, ...patch } });
}

test('PDF requires both public visibility and a listed revision, including after withdrawal', async () => {
  const id = randomUUID();
  const objectKey = 'cms/originals/document/' + id + '.pdf';
  const body = Buffer.from('%PDF-1.4\n%%EOF');
  await putR2Object(objectKey, body, 'application/pdf');
  const asset = await store.createCmsAssetRecord({ id, objectKey, actor, kind: 'document', filename: '规格书.pdf',
    contentType: 'application/pdf', bytes: body.length, publicUrl: null, storageProvider: 'local-r2' });
  const download = () => GET(new Request('http://localhost/api/cms/media/' + id), { params: Promise.resolve({ id }) });
  assert.equal(asset.visibility, 'private');
  assert.equal((await download()).status, 404);
  await assert.rejects(store.updateCmsAsset({ id, actor: { ...actor, role: 'editor' }, visibility: 'public' }), { status: 403 });
  await store.updateCmsAsset({ id, actor, visibility: 'public' });
  const key = 'product_line:genix';
  assert.deepEqual((await cms.getPublishedProductLine('genix')).downloads, []);
  await draft(key, { downloads: [{ assetId: id, id, title: 'PDF', category: 'Manual', language: '中文',
    summary: '说明书', date: '2025-01-01', size: '10 MB', format: 'PDF' }] });
  assert.equal((await download()).status, 404);
  await change(key, 'publish', { directFromDraft: true });
  const [file] = (await cms.getPublishedProductLine('genix', 'zh')).downloads;
  assert.equal(file.size, body.length + ' B');
  assert.equal(file.href, '/api/cms/media/' + id);
  const response = await download();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-disposition'), /^attachment/);
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), body);
  await store.updateCmsAsset({ id, actor, visibility: 'private' });
  assert.equal((await download()).status, 404);
  assert.deepEqual((await cms.getPublishedProductLine('genix')).downloads, []);
  await change(key, 'unlist');
  await store.updateCmsAsset({ id, actor, visibility: 'public' });
  assert.equal((await download()).status, 404);
  assert.equal(await cms.getPublishedProductLine('genix'), null);
  assert.equal((await cms.getPublishedProductLines()).length, 1);
  const press = 'article:press:news-3';
  await draft(press, { downloads: [{ assetId: id, label: '附件', size: '5 MB' }] });
  await change(press, 'publish', { directFromDraft: true });
  assert.equal((await cms.getPublishedPressRelease('news-3')).downloads[0].href, file.href);
  await deleteR2Object(objectKey);
  assert.deepEqual((await cms.getPublishedPressRelease('news-3')).downloads, []);
  assert.equal((await download()).status, 404);
});

test('only legacy home links redirect to the localized product centre', () => {
  const href = '/new/engineered-to-outrun';
  for (const locale of ['zh', 'en', 'de', 'fr', 'es', 'ja']) {
    for (const label of ['Explore our capability', translate(locale, 'Explore our capability')]) {
      assert.deepEqual(heroLink({ href, label }, locale), {
        label: translate(locale, 'Browse products'), href: '/new/products?lang=' + locale,
      });
    }
  }
  for (const custom of [{ href, label: '参观工厂' }, { href: '/new/media', label: '探索核心能力' }]) {
    assert.deepEqual(heroLink(custom, 'zh'), custom);
  }
});

test('published Chinese legacy overlays respect the current brand and product link', async () => {
  const home = (await store.getCmsDocument('page:home')).published.payload;
  await draft('page:home', { hero: { ...home.hero, cta: {
    href: '/new/engineered-to-outrun', label: 'Explore our capability',
  } } });
  await change('page:home', 'publish', { directFromDraft: true });
  const overlay = (key, fields) => db.query(
    `INSERT INTO cms_p0.locale_overlays (doc_key, locale, base_revision_id, translated_fields, status, actor)
     SELECT doc_key, 'zh', published_id, $2::jsonb, 'published', '{}' FROM cms_p0.documents WHERE doc_key = $1
     ON CONFLICT (doc_key, locale) DO UPDATE SET translated_fields = EXCLUDED.translated_fields`,
    [key, JSON.stringify(fields)]);
  await overlay('chrome:theme', { brandName: '海思迈传感' });
  await overlay('page:home', { 'hero.cta.label': '探索核心能力', 'hero.eyebrow': '海思迈传感 · 工业 PHM 与传感',
    'news.heading': '海思迈传感最新资讯', 'contact.heading': '联系海思迈传感' });
  const published = await cms.getPublishedHomeData('zh');
  assert.deepEqual(heroLink(published.hero.cta, 'zh'), { href: '/new/products?lang=zh', label: '浏览产品' });
  assert.equal((await cms.getPublishedChrome('zh')).header.brandName, 'HSM Sensors');
  assert.match(published.hero.eyebrow, /^HSM Sensors/);
  assert.equal(published.news.heading, 'HSM Sensors最新资讯');
  assert.equal(published.contact.heading, '联系HSM Sensors');
  await overlay('chrome:theme', { brandName: '自定义品牌' });
  assert.equal((await cms.getPublishedChrome('zh')).header.brandName, '自定义品牌');
  await overlay('chrome:theme', { brandName: '海思迈传感' });
});

test('existing site settings accept bilingual contact data only after publication', async () => {
  const key = 'chrome:theme';
  const contactSettings = { ...defaultContact, email: 'sales@example.test', addressZh: '测试地址' };
  await draft(key, { brandName: 'Test Instruments', contactSettings });
  assert.equal((await cms.getPublishedChrome()).header.brandName, 'HSM Sensors');
  await change(key, 'publish', { directFromDraft: true });
  const chrome = await cms.getPublishedChrome('zh');
  assert.equal(chrome.header.brandName, 'Test Instruments');
  assert.deepEqual(chrome.theme.contactSettings, contactSettings);
  assert.ok((await cms.getPublishedPartners('zh')).find(item => item.id === 'cp-1').addressLines.includes('测试地址'));
});

test('withdrawn models and empty CMS collections stay absent from public views', async () => {
  await catalogue.query('UPDATE catalogue_p0.products SET listed = false WHERE model = $1', ['HWS20']);
  const line = await cms.getPublishedProductLine('digital-powertrain');
  assert.ok(!line.linkedModels.some(item => item.model === 'HWS20'));
  const chrome = await cms.getPublishedChrome();
  assert.match(JSON.stringify(chrome.header), /50-SKU/);
  await db.query("UPDATE cms_p0.documents SET listed = false WHERE doc_type IN ('industry','article','partner','area','page_campaign')");
  assert.deepEqual(await cms.getPublishedPartners(), []);
  assert.deepEqual(await cms.getPublishedIndustryDirectory(), []);
  assert.deepEqual(await cms.getPublishedPressReleases(), []);
  assert.equal(await cms.getPublishedIndustry('chemical'), null);
  assert.equal(await cms.getPublishedBusinessArea('motion'), null);
  assert.equal(await cms.getPublishedCampaignData(), null);
  assert.equal(await cms.getPublishedStory('workforce-for-energy-resilience'), null);
  assert.equal(await cms.getPublishedPressRelease('news-3'), null);
  assert.equal(await cms.getPublishedProductLine('missing'), null);
  const home = await cms.getPublishedHomeData();
  assert.deepEqual(home.news.items, []);
  assert.ok(home.hiddenBlocks.includes('stories'));
});
