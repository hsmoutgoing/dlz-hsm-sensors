import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Run against a local Next server: node --test scripts/i18n-render.test.mjs
const origin = process.env.I18N_TEST_ORIGIN ?? 'http://localhost:3000';
const locales = ['zh', 'es', 'de', 'fr', 'ja'];
const dictionaries = Object.fromEntries(locales.map((locale) => [locale, JSON.parse(
  readFileSync(new URL(`../src/lib/i18n/messages/${locale}.json`, import.meta.url), 'utf8'),
)]));
const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
const normalize = (text) => text.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, entity) => {
  if (entity.startsWith('#x')) return String.fromCodePoint(Number.parseInt(entity.slice(2), 16));
  if (entity.startsWith('#')) return String.fromCodePoint(Number(entity.slice(1)));
  return entities[entity];
}).replace(/\s+/g, ' ').trim();

const cases = {
  '/products/flow/hsm20-thermal-flow-switch-dual': [
    'The HSM20 is the HSM10 with two set-points instead of one.',
    'Two independent set-points — warning and trip from one probe',
  ],
  '/products/flow/hsm10-thermal-flow-switch': [
    'How it works',
    'Request the PDF datasheet',
    'Values are for the standard configuration',
    'The HSM10 detects flow by heating a probe',
    'No moving parts in the flow path',
    'Pump dry-run protection on water and coolant loops',
    'Relay, PNP, NPN or 4–20 mA (specify at order)',
  ],
  '/terms': ['These terms cover the website'],
};

async function render(path, locale, cookie = `hsm-locale=${locale}`) {
  const response = await fetch(new URL(path, origin), {
    headers: { Cookie: cookie },
    signal: AbortSignal.timeout(30_000),
  });
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, new RegExp(`<html\\b[^>]*\\blang="${locale}"`));
  const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const accessibleLabels = [...markup.matchAll(/\b(?:alt|aria-label|aria-roledescription)="([^"]*)"/g)]
    .map((match) => match[1]);
  const description = markup.match(/<meta\b[^>]*\bname="description"[^>]*\bcontent="([^"]*)"/i)?.[1] ?? '';
  return normalize([markup.replace(/<[^>]+>/g, ' '), description, ...accessibleLabels].join(' '));
}

test('the language switch sets the locale used on the next page request', async () => {
  const response = await fetch(new URL('/api/locale', origin), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: new URL(origin).origin },
    body: JSON.stringify({ locale: 'ja' }),
    signal: AbortSignal.timeout(30_000),
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie')?.split(';', 1)[0];
  assert.ok(cookie);
  const page = await render('/', 'ja', cookie);
  assert.ok(page.includes('高精度な計測で、長く安定した稼働を。'));
});

test('image surfaces omit captions in all supported languages', async () => {
  const paths = ['/', '/about', '/products', '/products/flow', '/products/flow/hsm10-thermal-flow-switch'];
  await Promise.all(['en', ...locales].map(async (locale) => {
    for (const path of paths) {
      const response = await fetch(new URL(path, origin), {
        headers: { Cookie: `hsm-locale=${locale}` },
        signal: AbortSignal.timeout(30_000),
      });
      assert.equal(response.status, 200);
      const markup = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
      assert.match(markup, new RegExp(`<html\\b[^>]*\\blang="${locale}"`), `${path} did not render ${locale}`);
      assert.equal(/\bscene-label\b/.test(markup), false, `${locale} ${path} renders an image caption`);
    }
  }));
});

for (const locale of ['en', ...locales]) {
  test(`new site preserves ${locale} and product context across redirects`, async () => {
    const home = await fetch(new URL('/?lang=' + locale, origin));
    assert.equal(new URL(home.url).pathname, '/new');
    assert.equal(home.headers.get('x-robots-tag'), null);
    const headline = 'SENSE DEEPER. RUN LONGER.';
    const messages = locale === 'en' ? {} : JSON.parse(readFileSync(
      new URL(`../src/lib/new-fresh/messages/interface/${locale}.json`, import.meta.url), 'utf8'));
    const html = (await home.text()).replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    assert.ok(html.includes(messages[headline] ?? headline));
    assert.ok(html.includes('HSM Sensors'));
    assert.ok(html.includes('href="/new/products?lang=' + locale + '"'));
    assert.doesNotMatch(html, /id="(?:nf-stories-h2|featured-products-title)"/);
    const inquiry = await fetch(new URL('/contact?model=HWS20&intent=quote&lang=' + locale, origin));
    const url = new URL(inquiry.url);
    assert.equal(url.pathname, '/new/contact');
    assert.equal(url.searchParams.get('model'), 'HWS20');
    assert.equal(url.searchParams.get('intent'), 'quote');
    const markup = (await inquiry.text()).replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    for (const value of ['tel:+8618350226317', 'tel:+8613655000701', 'mailto:157583564@qq.com', '582', 'HWS20', 'data-locale="' + locale + '"']) {
      assert.ok(markup.includes(value), value);
    }
    assert.doesNotMatch(markup, /586 Hengtian|珩田路586/);
  });
}

test('retired models and methane promotion are unavailable; the HSMUF family and vibration model are visible', async () => {
  for (const path of ['/products/level/hws10-float-level-switch', '/new/areas/renewable-power', '/new/products/models/gas/hsm300-wearable-methane-detector']) {
    const response = await fetch(new URL(path, origin));
    assert.equal(response.status, 404, path);
  }
  for (const locale of ['en', ...locales]) {
    const home = await render('/', locale);
    assert.doesNotMatch(home, /HSMWZ-121|HSMUF300-18GM45/);
    const products = await render('/new/products', locale);
    assert.match(products, /HSMWZ-121/);
    assert.match(products, /HSMWZ-211/);
    const wired = await render('/new/products/models/iot/hsmwz-121', locale);
    const wireless = await render('/new/products/models/vibration/hsmwz-211', locale);
    assert.match(wired, /9600 bps/);
    assert.doesNotMatch(wired, /ER34615|470–510 MHz|225 μA/);
    assert.match(wireless, /ER34615/);
    assert.match(wireless, /FanMesh/);
    for (const page of [wired, wireless]) {
      assert.match(page, /±16 g/);
      assert.match(page, /IP67/);
    }
    assert.match(products, /HSMUF300-18GM45/);
    const catalogue = await render('/new/products?category=ultrasonic', locale);
    for (const code of [120, 200, 300, 500, 1000, 2000, 4000]) assert.ok(catalogue.includes('HSMUF' + code + '-'));
    assert.doesNotMatch(home + catalogue, /TDLAS|甲烷|methane|méthane|metano|メタン|HSM-PTZ-M|UB300-/i);
    assert.match(await render('/products/ultrasonic/ub300-ultrasonic-sensor', locale), /HSMUF300-18GM45/);
  }
});

test('Japanese product copy orders the model and category naturally', async () => {
  const page = await render('/products/flow/hsm10-thermal-flow-switch', 'ja');
  assert.ok(page.includes('HSM10の技術仕様'));
  assert.ok(page.includes('流量の全モデル'));
  const galleryPage = await render('/products/analytical/dog200-dissolved-oxygen-meter', 'ja');
  assert.ok(galleryPage.includes('HSM-DOG200 溶存酸素計の画像1を表示'));
});

for (const [path, snippets] of Object.entries(cases)) {
  test(`${path} renders the requested language without known English fallbacks`, async () => {
    const english = await render(path, 'en');
    for (const snippet of snippets) {
      assert.ok(english.includes(snippet), `English control lacks “${snippet}”`);
    }

    const pages = await Promise.all(locales.map(async (locale) => [locale, await render(path, locale)]));
    const fallbacks = pages.flatMap(([locale, page]) => snippets
      .filter((snippet) => page.includes(snippet))
      .map((snippet) => `${locale}: ${snippet}`));
    assert.deepEqual(fallbacks, []);
    for (const [locale, page] of pages) {
      const messages = dictionaries[locale];
      for (const snippet of snippets) {
        const key = Object.hasOwn(messages, snippet) ? snippet
          : Object.keys(messages).find((candidate) => candidate.startsWith(snippet));
        assert.ok(key, `${locale} dictionary lacks “${snippet}”`);
        assert.ok(page.includes(normalize(messages[key])), `${locale} page lacks “${messages[key]}”`);
      }
    }
  });
}
