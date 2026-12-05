import assert from 'node:assert/strict';
import { test } from 'node:test';

const origin = process.env.I18N_TEST_ORIGIN ?? 'http://localhost:3000';

async function page(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(30_000) });
  assert.equal(response.status, 200);
  return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

function assertJump(html, id) {
  assert.ok(html.includes(`href="#${id}"`), `missing link to #${id}`);
  assert.equal(html.match(new RegExp(`\\bid="${id}"`, 'g'))?.length, 1, `expected one #${id} target`);
}

test('product overview and model-specific quote precede the technical data', async () => {
  const html = await page('/products/flow/hsm10-thermal-flow-switch');
  assert.equal(html.match(/<h1\b/g)?.length, 1);
  const technicalData = html.indexOf('id="technical-data-heading"');
  const summary = html.indexOf('Thermal-dispersion flow switch with a single adjustable set-point');
  const quote = html.indexOf('href="/contact?intent=quote&amp;model=HSM10#enquiry"');
  assert.ok(summary >= 0 && technicalData > summary, 'overview should precede technical data');
  assert.ok(quote >= 0 && technicalData > quote, 'quote should precede technical data');
  assertJump(html, 'technical-data');
});

test('model detail renders its own catalogue image and links to related applications', async () => {
  const html = await page('/products/flow/hsm10-thermal-flow-switch');
  const visual = html.match(/<div\b[^>]*data-product-visual[^>]*>.*?<\/div>/s)?.[0];
  assert.match(visual ?? '', /hsm10-thermal-flow-switch\.(?:jpg|png|webp)/);
  assert.doesNotMatch(html, /Rotate in 3D|id="film"/);
  assertJump(html, 'applications');
});

test('all catalogue detail URLs use the shared layout with only their assigned media', async () => {
  const sitemap = await page('/sitemap.xml');
  const products = [...sitemap.matchAll(/<loc>[^<]+(\/products\/[a-z-]+\/([a-z0-9-]+))<\/loc>/g)];
  assert.ok(products.length >= 66, 'sitemap should include the rollout inventory');
  assert.equal(new Set(products.map(([, route]) => route)).size, products.length);

  let hws10Pages = 0;
  for (let start = 0; start < products.length; start += 5) {
    await Promise.all(products.slice(start, start + 5).map(async ([, route, slug]) => {
      const html = await page(route);
      assert.equal(html.match(/<h1\b/g)?.length, 1, route);
      assert.ok(html.includes(`data-product-detail="${slug}"`), route);
      const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      assert.ok(canonical, route);
      assert.equal(new URL(canonical, origin).pathname, route);
      assert.match(html, /data-product-visual[^>]*>\s*<img\b/, route);
      assertJump(html, 'technical-data');
      assertJump(html, 'working-principle');
      const hasHws10Media = slug === 'hws10-float-level-switch';
      if (hasHws10Media) hws10Pages += 1;
      assert.equal(html.includes('data-hws10-flagship'), hasHws10Media, route);
      assert.equal(html.includes('Rotate in 3D'), hasHws10Media, route);
      assert.equal(html.includes('id="film"'), hasHws10Media, route);
      assert.equal(html.includes('<video'), hasHws10Media, route);
      if (hasHws10Media) assertJump(html, 'film');
    }));
  }
  assert.equal(hws10Pages, 1);

  const glb = await fetch(new URL('/media/products/hws10-exterior.glb', origin), { signal: AbortSignal.timeout(30_000) });
  assert.equal(glb.status, 200);
  assert.equal(Buffer.from(await glb.arrayBuffer()).toString('ascii', 0, 4), 'glTF');
  for (const path of ['/preview/hws10', '/media/preview/hws10.glb', '/products/flow/hws10-float-level-switch']) {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(30_000) });
    assert.equal(response.status, 404, path);
  }
});

test('the HWS10 flagship uses application scenes, model enquiries and a controllable keyword band', async () => {
  const html = await page('/products/level/hws10-float-level-switch');
  const heading = (markup) => markup.match(/<h1 id="product-heading">(.*?)<\/h1>/s)?.[1].replaceAll('<!-- -->', '');
  assert.equal(heading(html), '<span>HWS10</span> Rod Float Level Switch');
  assert.doesNotMatch(html, /One guide rod, up to four switch points|AI-generated application images/);
  assert.match(html, /href="\/contact\?intent=quote&amp;model=HWS10#enquiry"/);
  assert.match(html, /href="\/contact\?intent=datasheet&amp;model=HWS10#enquiry"/);
  assert.match(html, /Pause scrolling/);
  for (const id of ['applications', 'ordering', 'film']) assertJump(html, id);
  const sequence = ['applications', 'ordering', 'film', 'technical-data'].map(id => html.indexOf(`id="${id}"`));
  assert.deepEqual(sequence, [...sequence].sort((a, b) => a - b));
  const chinese = await fetch(new URL('/products/level/hws10-float-level-switch', origin), {
    headers: { cookie: ['hsm-locale', 'zh'].join('=') }, signal: AbortSignal.timeout(30_000),
  });
  assert.equal(chinese.status, 200);
  const chineseHtml = (await chinese.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  assert.equal(heading(chineseHtml), '<span>HWS10</span> 杆式浮球液位开关');
  assert.match(chineseHtml, /工作压力/);
  assert.doesNotMatch(chineseHtml, /工况图片由\s*AI\s*生成|客户现场实拍/);
  for (const asset of ['hws10-tank-scene.webp', 'hws10-sump-scene.webp']) {
    const path = `/media/products/${asset}`;
    assert.ok(html.includes(encodeURIComponent(path)), path);
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(30_000) });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type') ?? '', /^image\/webp\b/);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(bytes.toString('ascii', 0, 4), 'RIFF');
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  }
});

test('industry hub links to six standalone guides with a direct enquiry path', async () => {
  const html = await page('/industries');
  const routes = [...new Set([...html.matchAll(/href="(\/industries\/[a-z-]+)"/g)].map((m) => m[1]))];
  assert.equal(routes.length, 6);
  for (const route of routes) {
    const guide = await page(route);
    assert.equal(guide.match(/<h1\b/g)?.length, 1);
    assert.ok(guide.includes('href="/contact?intent=quote#enquiry"'));
  }
});

test('model enquiries keep the model across contact shortcuts', async () => {
  const product = await page('/products/flow/hsm10-thermal-flow-switch');
  assert.ok(product.includes('href="/contact?intent=datasheet&amp;model=HSM10#enquiry"'));
  assert.ok(/href="mailto:[^"]+\?subject=Datasheet%20request[^"]+HSM10"/.test(product));

  const contact = await page('/contact?intent=datasheet&model=HSM10');
  for (const intent of ['quote', 'custom', 'datasheet', 'support']) {
    assert.ok(contact.includes(`href="/contact?intent=${intent}&amp;model=HSM10#enquiry"`));
  }
});

test('enquiry pages offer email while the client form loads', async () => {
  for (const path of ['/contact', '/custom']) {
    const html = await page(path);
    assert.ok(/<form\b[^>]*\bhidden(?:="")?(?:\s|>)/.test(html));
    assert.ok(/<a\b[^>]*\bhref="mailto:[^"]+"[^>]*>Email an engineer/.test(html));
  }
});

test('pharmaceutical guide links to the HSM41 model', async () => {
  const html = await page('/industries/pharma');
  assert.ok(html.includes('href="/products/motion/hsm41-laser-displacement-sensor"'));
});

test('resource links jump to each guide', async () => {
  const html = await page('/resources');
  for (const id of ['outputs', 'level-principles', 'ingress-protection', 'catalogue']) {
    assertJump(html, id);
  }
});

test('catalogue, family and contact pages provide direct access to their primary content', async () => {
  for (const [path, id] of [['/products', 'catalogue'], ['/products/flow', 'models'], ['/contact', 'enquiry']]) {
    assertJump(await page(path), id);
  }
});
