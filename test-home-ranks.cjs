const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=f=>fs.readFileSync(f,'utf8');
const html=read('index.html');

test('six unranked home covers lead with New Year, Eunwol and love, then today',()=>{
  const shelf=html.split('id="directoryCoverShelf"')[1].split('class="cover-position"')[0];
  assert.deepEqual(Array.from(shelf.matchAll(/data-cover-topic="([^"]+)"/g),m=>m[1]),
    ['신년운세','귀인운','연애','재물','직업','재회']);
  assert.doesNotMatch(shelf,/cover-visit-count|data-rank|인기|data-report-visit-count/);
  assert.match(shelf,/href="#eunwol"/);
  assert.equal((shelf.match(/<video /g)||[]).length,6);
  assert(html.indexOf('daily-opening')>html.indexOf('id="directoryCoverShelf"'));
  assert.doesNotMatch(read('consultation-stories.js'),/showCoverRanks/);
  assert.match(read('consultation-stories.js'),/function showVisitCount/);
});
