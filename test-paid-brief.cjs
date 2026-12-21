'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const element=tag=>({tag,children:[],setAttribute(){},append(...nodes){this.children.push(...nodes)}});
function draw(){
  const context={document:{createElement:element}};
  vm.runInNewContext(fs.readFileSync('paid-brief.js','utf8'),context);
  return context.TaekilPaidBrief.append;
}
test('saved editions without a brief render as before and the new section uses text only',()=>{
 const append=draw(),host=element('article');
 append(host,null,'제목');
 assert.equal(host.children.length,0);
 const copy='<b>겹치는 달</b>';
 const block=append(host,{rows:[{label:'선택',text:copy,basis:'정인'}],history:[{label:'2026년',text:'돌아보기'}]},'요약');
 assert.equal(block.children[1].children[0].children[1].textContent,copy);
 assert.equal(block.children[2].tag,'details');
 assert.equal(block.children[2].children[0].textContent,'2026년 돌아보기');
});
test('the published template loads the paid brief before each reader',()=>{
 const html=fs.readFileSync('src/home/page.template','utf8');
 const start=html.indexOf('src="paid-brief.js?');
 assert.ok(start>0);
 assert.ok(html.includes('href="paid-brief.css?'));
 for(const file of ['newyear-consultation','seohwa-report','date-report','relationship-report']){
   assert.ok(html.indexOf('src="'+file+'.js?')>start);
   const js=fs.readFileSync(file+'.js','utf8');
   new vm.Script(js);
   assert.equal(js.split('TaekilPaidBrief?.append(').length,2);
 }
});
