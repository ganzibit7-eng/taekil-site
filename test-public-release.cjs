'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {selectFiles, checkSources, checkPublicText} = require('./public-release.cjs');

test('only reviewed pages, scripts and data can accompany public media', () => {
  const allowed = ['book/index.html','_worker.js','content/sample.json','license.txt'];
  const media = ['assets/folio/page.webp','eunwol/intro.mp4'];
  const privateFiles = ['.env','.env.test','api/.env','assets/.private/picture.png','assets/.env.webp',
    'config/team.json','content/export.json','firebase/key.html','local.js','debug.txt','test/index.html',
    'assets/backup/save.mp4','eunwol/notes.txt','assets/outside.png.js','docs/notes.html','assets/../sample.png'];
  assert.deepEqual(selectFiles([...allowed,...media,...privateFiles],allowed.join('\r\n')), [...allowed,...media]);
  for (const name of ['.env.js','content/service-account.json','credentials.json','../tmp.html','src/key.js','docs/index.html','config/key.json','index.html']) {
    assert.throws(() => selectFiles([name],name), /invalid or missing/);
  }
  assert.throws(() => selectFiles([], 'missing.css'), /invalid or missing/);
});
test('file and parent directory must be regular entries, not links', () => {
  const dir = {isDirectory:()=>true}, file = {isFile:()=>true};
  const link = {isDirectory:()=>false,isFile:()=>false};
  const fixture = (first,last) => p => path.basename(p) === 'assets' ? first : last;
  checkSources('root',['assets/cover.png'],fixture(dir,file));
  assert.throws(() => checkSources('root',['assets/cover.png'],fixture(link,file)), /directory/);
  assert.throws(() => checkSources('root',['assets/cover.png'],fixture(dir,link)), /file/);
});
test('build errors do not copy credential material to the log', () => {
  checkPublicText('공개 예시와 공개용 설정 {"apiKey":"public-browser-key"}');
  for (const text of ['-----BEGIN PRIVATE KEY-----', '{"type": "service_account"}',
    '{"private_key":"sample"}','OPENAI_API_KEY=sample','"PAYAPP_LINKVAL": "sample"']) {
    assert.throws(() => checkPublicText(text), {message:'Possible credential in public output. Publication stopped.'});
  }
});
test('the main scripts, payment worker, share images and same-origin book stay available', () => {
  const read = f => fs.readFileSync(path.join(__dirname,f),'utf8');
  const approved = read('config/public-files.list').trim().split(/\r?\n/);
  const pages = Object.values(JSON.parse(read('content/consultation-share-pages.json')));
  const files = [...new Set([...approved,...pages.map(p=>p.image)])];
  checkSources(__dirname,files);
  const selected = selectFiles(files,approved.join('\n'));
  for (const file of ['_worker.js','_routes.json','eunwol/index.html','report-coupons.js',
     'account-session.js','404.html','sitemap.xml',...pages.map(p=>p.image)]) assert.ok(selected.includes(file),file);
  const headers = read('config/pages-headers');
  assert.match(headers,/frame-ancestors 'self'/);
  assert.match(headers,/X-Content-Type-Options: nosniff/);
  assert.equal((headers.match(/X-Robots-Tag: noindex/g)||[]).length,2);
});
