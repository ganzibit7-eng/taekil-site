const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {groups, articles, library, contextual, renderArticle, renderIndex, withRelated, feed} = require('./render-reading-library.cjs');
const shares = require('./content/consultation-share-pages.json');
const root = __dirname;
const origin = 'https://taekilso.com';

test('each guide is discoverable, uniquely titled and points to real content', () => {
  const index = renderIndex();
  const rss = feed();
  const paths = new Set(articles.map(a => a.slug));
  assert.equal(paths.size, articles.length);
  assert.equal(new Set(articles.map(a=>a.title)).size, articles.length);
  for (const group of groups) {
    for (const entry of group.articles) {
      assert.match(entry.slug,/^[a-z0-9-]+$/);
      const html = renderArticle(entry, group);
      assert(index.includes('href="/'+entry.slug+'/"'));
      assert(Object.values(contextual).some(slugs => slugs.includes(entry.slug)));
      assert(rss.includes('<guid>'+origin+'/'+entry.slug+'/</guid>'));
      assert(html.includes('<table>') && html.includes('rel="canonical" href="'+origin+'/'+entry.slug+'/"'));
      const image = html.match(/property="og:image" content="https:\/\/taekilso\.com\/([^"]+)"/)[1];
      assert(fs.existsSync(path.join(root,image)), image);
      assert(html.includes('<a class="action" href="'+entry.action.href+'"'));
      for (const {href} of [entry.action,...entry.related]) {
        const url=new URL(href,origin);
        if(url.origin!==origin || url.pathname==='/') continue;
        const slug=url.pathname.slice(1,-1);
        assert(paths.has(slug) || (slug.startsWith('consultation/') && Object.hasOwn(shares,slug.split('/')[1])) ||
          fs.existsSync(path.join(root,slug,'index.html')),href);
      }
      for(const section of entry.sections) {
        if(section.table) assert(section.table.rows.every(row=>row.length===section.table.headers.length));
      }
    }
  }
  for (const [slug,targets] of Object.entries(contextual)) {
    const before=fs.readFileSync(path.join(root,slug,'index.html'),'utf8');
    const after=withRelated(before, slug);
    assert(after.includes('aria-label="이 주제 더 읽기"'));
    for (const target of targets) assert((target===library || paths.has(target)) && after.includes('href="/'+target+'/"'));
  }
});
