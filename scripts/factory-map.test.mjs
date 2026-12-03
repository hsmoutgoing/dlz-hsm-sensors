import assert from 'node:assert/strict';
import { test } from 'node:test';

const origin = process.env.I18N_TEST_ORIGIN ?? 'http://localhost:3000';

test('contact offers the catalogue address without loading a third-party frame', async () => {
  const r = await fetch(new URL('/contact', origin));
  assert.equal(r.status, 200);
  const html = (await r.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const mapsLink = html.match(/href="(https:\/\/www.google.com\/maps\/search\/[^"\s]+)"/);
  assert.ok(mapsLink, 'the address link works without client JavaScript');
  const query = new URL(mapsLink[1].replaceAll('&amp;', '&')).searchParams.get('query');
  assert.match(query, /582 Hengtian Road, Jimei District, Xiamen/);
  assert.doesNotMatch(html, /<iframe\b[^>]*google/);
  assert.match(html, /aria-controls="factory-map"/);
});
