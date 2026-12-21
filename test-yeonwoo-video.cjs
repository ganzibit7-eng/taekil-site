const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
function harness({cover=false,reduced=false,saveData=false,reject=false,observer=true,choice=false,opening=false,arrival=false,webm=false,mp4Supported=true}={}){
 const events={},mediaEvents={},connectionEvents={},items=[];let intersect;
 const classes=new Set();
 const video={dataset:{videoSrc:'assets/yeonwoo-listening.mp4'},paused:true,loads:0,plays:0,attrs:{},classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>c==='ai-chat-bgvideo'||classes.has(c)},closest:()=>classes.has('reading-focus')?{}:null,getAttribute(k){return this.attrs[k]||null},setAttribute(k,v){this.attrs[k]=v},set src(v){this.attrs.src=v},getBoundingClientRect:()=>({width:390,height:630,top:0,bottom:630}),load(){this.loads++},play(){this.plays++;if(reject)return Promise.reject(new Error('blocked'));this.paused=false;return Promise.resolve()},pause(){this.paused=true},addEventListener:(k,v)=>items[k]=v};
 if(cover){video.dataset.coverFilm='';video.closest=s=>s==='.cover-volume.is-front'?{}:null;}
 if(webm){
  video.dataset.videoFallback='assets/home-cover-test.webm';
  video.canPlayType=()=>mp4Supported?'probably':'';
 }
 if(choice)video.dataset.storyChoiceVideo='';
 if(opening)video.dataset.homeOpeningLoop='assets/taekilso-hanok-waiting.mp4';
 if(arrival)video.dataset.homeOpeningOnce='';
 const media={matches:reduced,addEventListener:(k,v)=>mediaEvents[k]=v};
 const connection={saveData,addEventListener:(k,v)=>connectionEvents[k]=v};
 const document={hidden:false,querySelector:s=>s==='video.ai-chat-bgvideo'?video:null,querySelectorAll:()=>[],getElementById:()=>null,addEventListener:(k,v)=>events[k]=v};
 const context={document,navigator:{connection},matchMedia:()=>media,innerHeight:850,window:{...(observer?{IntersectionObserver:true}:{}),addEventListener:(k,v)=>events[k]=v},IntersectionObserver:class{constructor(cb){intersect=cb}observe(){}},Promise};
 vm.runInNewContext(fs.readFileSync(__dirname+'/yeonwoo-video.js','utf8'),context);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 return {video,classes,document,media,connection,events,mediaEvents,connectionEvents,items,tick,async see(value){intersect([{target:video,isIntersecting:value,intersectionRatio:value?1:0}]);await tick()}};
}
test('visible videos load lazily, mute and loop; offscreen playback pauses',async()=>{const h=harness();assert.equal(h.video.loads,0);await h.see(true);assert.equal(h.video.loads,1);assert.equal(h.video.muted,true);assert.equal(h.video.loop,true);assert.equal(h.video.playsInline,true);assert.equal(h.video.paused,false);await h.see(false);assert.equal(h.video.paused,true);assert.equal(h.classes.has('yeonwoo-playing'),false);await h.see(true);assert.equal(h.video.loads,1);assert.equal(h.video.paused,false)});
test('background tab pauses and visible tab resumes',async()=>{const h=harness();await h.see(true);h.document.hidden=true;h.events.visibilitychange();assert.equal(h.video.paused,true);h.document.hidden=false;h.events.visibilitychange();await h.tick();assert.equal(h.video.paused,false)});
for(const setting of ['reduced','saveData'])test(setting+' initially keeps poster without video download',async()=>{const h=harness({[setting]:true});await h.see(true);assert.equal(h.video.loads,0);assert.equal(h.classes.has('yeonwoo-playing'),false);if(setting==='reduced'){h.media.matches=false;h.mediaEvents.change()}else{h.connection.saveData=false;h.connectionEvents.change()}await h.tick();assert.equal(h.video.paused,false)});
test('play rejection and media error retain image fallback without retry loop',async()=>{for(const reject of [true,false]){const h=harness({reject});await h.see(true);if(!reject)h.items.error();await h.see(false);await h.see(true);assert.equal(h.video.plays,1);assert.equal(h.video.paused,true);assert.equal(h.classes.has('yeonwoo-playing'),false)}});
test('unsupported observer keeps static posters',()=>{const h=harness({observer:false});assert.equal(h.video.loads,0);assert.equal(h.video.plays,0)});

test('reading focus pauses video and leaving focus resumes only when motion is allowed',async()=>{const h=harness();await h.see(true);h.classes.add('reading-focus');h.events['taekilso:readingMode']();assert.equal(h.video.paused,true);h.classes.delete('reading-focus');h.events['taekilso:readingMode']();await h.tick();assert.equal(h.video.paused,false);h.media.matches=true;h.mediaEvents.change();h.events['taekilso:readingMode']();assert.equal(h.video.paused,true);});

test('choice scene holds its last frame and plays again after returning to the start', async () => {
 const h=harness({choice:true});
 await h.see(true);
 assert.equal(h.video.loop,false);
 assert.equal(h.video.plays,1);
 h.video.ended=true;
 h.video.pause();
 await h.see(false);
 await h.see(true);
 assert.equal(h.video.plays,1);
 assert.equal(h.classes.has('yeonwoo-playing'),true);
 h.video.ended=false;
 h.items.seeked();
 await h.tick();
 assert.equal(h.video.plays,2);
});

test('home arrival plays once, switches to its quiet loop and still pauses offscreen',async()=>{
 const h=harness({opening:true});
 await h.see(true);
 assert.equal(h.video.loop,false);
 h.video.pause();
 h.items.ended();
 await h.tick();
 assert.equal(h.video.loop,true);
 assert.equal(h.video.dataset.videoSrc,'assets/taekilso-hanok-waiting.mp4');
 assert.equal(h.video.attrs.src,'assets/taekilso-hanok-waiting.mp4');
 assert.equal(h.video.paused,false);
 await h.see(false);
 assert.equal(h.video.paused,true);
});

test('continuous home arrival holds its final smile instead of replaying the entrance',async()=>{
 const h=harness({arrival:true});
 await h.see(true);
 assert.equal(h.video.loop,false);
 h.video.ended=true;
 h.video.pause();
 await h.see(false);
 await h.see(true);
 assert.equal(h.video.plays,1);
 assert.equal(h.video.loop,false);
 assert.equal(h.classes.has('yeonwoo-playing'),true);
});
test('a muted cover can recover from blocked autoplay without an overlay',async()=>{
 const h=harness({cover:true,reject:true});
 await h.see(true);
 assert.equal(h.video.paused,true);
 assert.equal(h.video.controls,false);
 h.video.play=()=>{h.video.paused=false;return Promise.resolve()};
 h.events.pointerup();
 await h.tick();
 assert(h.classes.has('yeonwoo-playing'));
 await h.see(false);
 h.events.pointerup();
 assert.equal(h.video.paused,true);
});

test('a home cover with no H.264 decoder starts with WebM',async()=>{
 const h=harness({cover:true,webm:true,mp4Supported:false});
 await h.see(true);
 assert.equal(h.video.attrs.src,'assets/home-cover-test.webm');
 assert.equal(h.video.loads,1);
 assert(h.classes.has('yeonwoo-playing'));
});

test('a home cover retries a failed MP4 with WebM once and keeps the poster if both fail',async()=>{
 const h=harness({cover:true,webm:true});
 await h.see(true);
 assert.match(h.video.attrs.src,/\.mp4$/);
 h.items.error();
 await h.tick();
 assert.equal(h.video.attrs.src,'assets/home-cover-test.webm');
 assert(h.classes.has('yeonwoo-playing'));
 h.items.error();
 await h.tick();
 assert.equal(h.video.loads,2);
 assert.equal(h.classes.has('yeonwoo-playing'),false);
});
