const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const code=fs.readFileSync(require.resolve('./newyear-consultation.js'),'utf8');
const update=code.slice(code.indexOf('function updateDockVisibility('),code.indexOf('function syncReaderLayout('));

for(const [width,height] of [[360,800],[390,844]]) test('annual dock follows the actual checkout action at '+width,()=>{
  let top=height+180;
  const button={getBoundingClientRect:()=>({top,bottom:top+52,height:52})};
  const dock={};
  const ctx={
    dockEligible:true,trialOpen:true,content:{querySelector:()=>({})},
    topBar:{getBoundingClientRect:()=>({bottom:70})},view:{classList:{contains:()=>true}},
    reader:{scrollTop:400},entryHeader:null,window:{visualViewport:{offsetTop:0,height}},
    dockTarget:{querySelector:()=>button,getBoundingClientRect:()=>({top:height-200,bottom:height+400,height:600})},
    dock,readingPublicExample:false
  };
  const refresh=vm.runInNewContext('('+update+')',ctx);
  refresh();assert.equal(dock.hidden,false,'only the heading and images are visible');
  top=height-40;refresh();assert.equal(dock.hidden,false,'action is cut off');
  top=height-76;refresh();assert.equal(dock.hidden,true,'short screen must not cover a fully visible button');
  top=height-150;refresh();assert.equal(dock.hidden,true,'action is reachable');
  top=10;refresh();assert.equal(dock.hidden,false,'action has passed behind header');
  top=height-150;refresh();assert.equal(dock.hidden,true,'reader scrolls back');
  top=height+3;refresh();assert.equal(dock.hidden,false,'reader is back at month selection');
  ctx.dockEligible=false;refresh();assert.equal(dock.hidden,true);
});
