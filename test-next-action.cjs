const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function fixture(){
  let nextFrame;
  const document={
    querySelectorAll:()=>[], getElementById:()=>null,
    querySelector:selector=>selector==='.topbar'?{getBoundingClientRect:()=>({top:0,bottom:70,height:70})}:null,
    body:{classList:{contains:()=>true}}
  };
  const window={addEventListener(){}};
  vm.runInNewContext(fs.readFileSync('navigation-stability.js','utf8'),{
    window,document,innerHeight:640,MutationObserver:class{},getComputedStyle:()=>({paddingBottom:'61px'}),
    requestAnimationFrame:fn=>{nextFrame=fn}
  });
  function item(top,height=44,dialog=null){
    return {isConnected:true,getClientRects:()=>[1],getBoundingClientRect:()=>({top,bottom:top+height,height}),
      closest:selector=>selector.startsWith('dialog')?dialog:null,moved:0,
      scrollIntoView(){this.moved++}};
  }
  return {item,window,paint:()=>nextFrame()};
}

test('next action respects fixed bars and ignores visible or replaced controls',()=>{
  const {item,window,paint}=fixture();
  for(const [top,count] of [[40,1],[100,0],[560,1]]){
    const button=item(top);
    window.TaekilNextAction(button);
    paint();
    assert.equal(button.moved,count);
  }
  const previous=item(900);
  window.TaekilNextAction(previous);
  previous.isConnected=false;
  paint();
  assert.equal(previous.moved,0);
});

test('next action scrolls only the login box or the relevant coupon row',()=>{
  const {item,window,paint}=fixture();
  const dialog={...item(16,363),matches:()=>true,scrollTop:0};
  const login=item(474,44,dialog);
  window.TaekilNextAction(login);
  paint();
  assert.equal(login.moved,0);
  assert(518-dialog.scrollTop<379);
  const start=item(1310),row=item(1290,95);
  window.TaekilNextAction(start,row);
  paint();
  assert.equal(row.moved,1);
  assert.equal(start.moved,0);
});
