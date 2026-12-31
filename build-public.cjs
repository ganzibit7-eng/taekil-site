// Publish only tracked browser assets. Repository metadata, rules and checks stay private to the build.
const fs = require('node:fs');
const path = require('node:path');
const {selectFiles, checkSources, checkPublicText} = require('./public-release.cjs');
const cp = require('node:child_process');
const root = __dirname;
const destination = path.join(root, 'dist');
const files = cp.execFileSync('git', ['ls-files', '-z'], {cwd: root, encoding: 'utf8'}).split('\0').filter(Boolean);
checkSources(root, [...files, 'config/public-files.list', 'config/pages-headers']);
const published = selectFiles(files, fs.readFileSync(path.join(root, 'config/public-files.list'), 'utf8'));
const {pages, renderSharePage} = require('./render-consultation-share.cjs');
const readings = require('./render-reading-library.cjs');
function writeText(target, text, options) {
  checkPublicText(text);
  fs.writeFileSync(target, text, options);
}
fs.mkdirSync(destination, {recursive: true});
if (!fs.lstatSync(destination).isDirectory()) throw new Error('dist must be an ordinary directory');
// Refuse a stale output directory instead of publishing files from an earlier build.
if (fs.readdirSync(destination).length) throw new Error('dist must be empty before building');
const homepage = require('./render-home.cjs')();
writeText(path.join(destination, 'index.html'), homepage);
let bytes = Buffer.byteLength(homepage);
for (const [topic, page] of Object.entries(pages)) {
  if (!published.includes(page.image)) throw new Error('Untracked share image for ' + topic);
  const output = path.join(destination, 'consultation', topic, 'index.html');
  const html = renderSharePage(homepage, topic);
  fs.mkdirSync(path.dirname(output), {recursive: true});
  writeText(output, html);
  bytes += Buffer.byteLength(html);
}
for (const file of published) {
  const source = path.join(root, file);
  const size = fs.statSync(source).size;
  if (size > 25 * 1024 * 1024) throw new Error('Cloudflare Pages file limit: ' + file);
  const target = path.join(destination, file);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  const slug = file.replace(/\/index\.html$/, '');
  if (Object.hasOwn(readings.contextual,slug)) {
    const article = readings.withRelated(fs.readFileSync(source,'utf8'),slug);
    writeText(target,article);
    bytes += Buffer.byteLength(article);
  } else {
    if (/\.(?:html|js|css|xml|txt|json|svg)$/i.test(file)) {
      const data = fs.readFileSync(source);
      checkPublicText(data.toString('utf8'));
      fs.writeFileSync(target, data, {flag:'wx'});
    } else {
      fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
    }
    bytes += size;
  }
}
const guideSlugs = [];
function writeGuide(slug, html) {
  const target = path.join(destination, slug, 'index.html');
  fs.mkdirSync(path.dirname(target), {recursive:true});
  writeText(target, html, {flag:'wx'});
  guideSlugs.push(slug);
  bytes += Buffer.byteLength(html);
}
writeGuide(readings.library,readings.renderIndex());
for (const group of readings.groups) {
  for (const article of group.articles) writeGuide(article.slug,readings.renderArticle(article,group));
}
const feed = readings.feed();
writeText(path.join(destination,'reading-guides.xml'), feed, {flag:'wx'});
bytes += Buffer.byteLength(feed);
// Do not index the alternate Pages hostname; the existing public domain remains canonical.
const sitemapPath=path.join(destination,'sitemap.xml');
const sitemap=fs.readFileSync(sitemapPath,'utf8').replace(/(<url><loc>https:\/\/taekilso\.com\/([^<]*)<\/loc>)(?:<lastmod>[^<]+<\/lastmod>)?(<\/url>)/g,(entry,loc,pathname,end) =>
  Object.hasOwn(readings.contextual,pathname.replace(/\/$/,'')) ? loc+'<lastmod>2026-12-01</lastmod>'+end : entry);
const consultationEntries=Object.keys(pages).map(topic=>'  <url><loc>https://taekilso.com/consultation/'+topic+'/</loc></url>');
const guideEntries=guideSlugs.map(slug=>'  <url><loc>https://taekilso.com/'+slug+'/</loc><lastmod>2026-12-01</lastmod></url>');
writeText(sitemapPath,sitemap.replace('</urlset>',[...consultationEntries,...guideEntries].join('\n')+'\n</urlset>'));
writeText(path.join(destination, '_headers'), fs.readFileSync(path.join(root,'config/pages-headers'),'utf8'));
console.log(JSON.stringify({files: published.length + Object.keys(pages).length + guideSlugs.length + 3, bytes, output: destination}));
