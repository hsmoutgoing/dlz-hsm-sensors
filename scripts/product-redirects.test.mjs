import assert from 'node:assert/strict';
import { test } from 'node:test';
import { productRedirects } from './product-redirects.mjs';

test('new catalogue records require no fabricated legacy path', () => {
  const redirects = productRedirects('flow', `export const flowProducts = [
    {slug:'new-model'}, {"slug":"old-one", "legacyPath":"/productinfo/one"},
    {slug:'another-new-model'}, {legacyPath:'/productinfo/two',slug:'old-two'}
  ];`);
  assert.deepEqual(redirects.map(r => [r.source, r.destination]), [
    ['/productinfo/one','/products/flow/old-one'], ['/productinfo/two','/products/flow/old-two']
  ]);
});
