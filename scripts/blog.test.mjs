import assert from 'node:assert/strict';
import { test } from 'node:test';

// Run against next dev or next start, just like the interior navigation suite.
const origin = process.env.I18N_TEST_ORIGIN ?? 'http://localhost:3000';
const slugs = [
  'when-pressure-is-not-tank-level',
  'rtd-probe-or-temperature-transmitter',
  'specifying-a-low-flow-alarm',
  'ip-rating-for-wet-installations',
];
async function request(path, locale = 'en', status = 200) {
  const response = await fetch(new URL(path, origin), {
    headers: { Cookie: `hsm-locale=${locale}`, 'User-Agent': 'Googlebot' },
    signal: AbortSignal.timeout(60_000),
  });
  assert.equal(response.status, status, path);
  return response.text();
}
const visible = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const schemas = html => Array.from(html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs), m => JSON.parse(m[1]));
const canonical = html => new URL(html.match(/<link rel="canonical" href="([^"]+)"/)[1]);

test('notes are discoverable from resources, footer, blog index and sitemap', async () => {
  const [index, resources, sitemap] = await Promise.all(['/blog', '/resources', '/sitemap.xml'].map(path => request(path)));
  assert.equal(canonical(index).pathname, '/blog');
  const blog = schemas(index).find(node => node['@type'] === 'Blog');
  assert.equal(blog.inLanguage, 'en');
  assert.match(visible(resources).match(/<footer\b.*?<\/footer>/s)[0], /href="\/blog"/);
  assert.match(visible(resources).match(/<main\b.*?<\/main>/s)[0], /href="\/blog"/);
  const published = blog.blogPost.map(entry => new URL(entry.url).pathname);
  assert.equal(new Set(published).size, published.length);
  assert.ok(slugs.every(slug => published.includes(`/blog/${slug}`)));
  const listed = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => new URL(m[1]).pathname);
  for (const path of ['/blog', ...published]) {
    assert.equal(listed.filter(url => url === path).length, 1, path);
    if (path !== '/blog') {
      assert.ok(visible(index).includes(`href="${path}"`), path);
      assert.ok(visible(resources).includes(`href="${path}"`), path);
    }
  }
});

for (const slug of slugs) {
  test(`${slug} has consistent metadata, English copy and working reference paths`, async () => {
    const path = `/blog/${slug}`;
    const html = await request(path, 'de');
    const url = canonical(html);
    assert.equal(url.pathname, path);
    assert.match(html, /<html\b[^>]*\blang="de"/);
    assert.match(html, /<meta property="og:type" content="article"/);
    assert.match(html, /<meta property="og:locale" content="en_US"/);
    const graph = schemas(html);
    const post = graph.find(node => node['@type'] === 'BlogPosting');
    assert.equal(post.mainEntityOfPage, url.href);
    assert.equal(post.inLanguage, 'en');
    assert.ok(graph.some(node => node['@type'] === 'BreadcrumbList'));
    const article = visible(html).match(/<article lang="en">(.*?)<\/article>/s)[1];
    assert.ok(article.includes(`<h1>${post.headline}</h1>`));
    assert.ok(article.includes(post.description));
    assert.ok(article.includes(post.author.name));
    assert.ok(article.includes(`dateTime="${post.datePublished}"`) || article.includes(`datetime="${post.datePublished}"`));
    assert.match(article, /<span lang="de">[^<]+<\/span>/);
    assert.match(article, /href="\/contact\?intent=quote#enquiry"/);
    const links = Array.from(article.matchAll(/href="(\/products\/[^"#]+)"/g), m => m[1]);
    assert.ok(links.length >= 2);
    for (const link of links) {
      const product = visible(await request(link));
      const quote = product.match(/href="(\/contact\?intent=quote&amp;model=[^"#]+#enquiry)"/)[1];
      assert.ok(article.includes(`href="${quote}"`), `${link} RFQ missing`);
    }
    const anchor = article.match(/href="\/resources#([\w-]+)"/)[1];
    assert.ok(visible(await request('/resources')).includes(`id="${anchor}"`));
    assert.equal((await fetch(new URL(new URL(post.image).pathname, origin), { method: 'HEAD' })).status, 200);
  });
}
test('unpublished slugs return 404 rather than a generic article', async () => {
  await request('/blog/not-a-published-selection-note', 'en', 404);
});
