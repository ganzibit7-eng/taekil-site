/* Presentation only. No authentication, consultation, payment or data writes. */
(()=>{'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),connection=navigator.connection;
 const videos=[],states=new Map();
 for(const name of ['welcome','reading','moonlight']){
  const img=document.querySelector('#homeBrandStory img[src="assets/yeonwoo-'+name+'.jpg"]');if(!img)continue;
  const video=document.createElement('video');video.className='yeonwoo-story-video';video.dataset.videoSrc='assets/yeonwoo-'+name+'.mp4';video.setAttribute('aria-hidden','true');img.parentElement.classList.add('yeonwoo-video-frame');img.after(video);videos.push(video);
 }
 const stage=document.querySelector('video.ai-chat-bgvideo');if(stage)videos.push(stage);
 const entry=document.querySelector('video.ai-chat-entry-media');if(entry)videos.push(entry);
 const setup=document.getElementById('aiChatSetup');
 const stageContainer=stage?.parentElement;
 const stageMedia = [
  {video:stage, phase:'chat', portrait:'ai-consultant-poster.jpg'},
  {video:entry, phase:'entry', portrait:'assets/taekilso-hanok-smile.webp'}
 ].filter(({video})=>video?.previousElementSibling).map(media=>({
  ...media, image:media.video.previousElementSibling, defaultSource:media.video.dataset.videoSrc
 }));
 videos.push(...document.querySelectorAll('[data-cover-film], [data-home-directory-video], [data-year-progress-video], [data-year-example-video], [data-year-entry-video], [data-moving-scene-video], [data-free-progress-video], [data-wedding-preview-video], [data-story-preview-video]'));
 const isCover=v=>v.dataset.coverFilm!==undefined||v.dataset.homeDirectoryVideo!==undefined;
 const allowed=v=>!document.hidden&&!reduced.matches&&(isCover(v)||!connection?.saveData);
 const visible=v=>{const s=states.get(v),r=v.getBoundingClientRect();return s.visible&&r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight;};
 const activeCover=v=>!isCover(v) || !!v.closest('.cover-volume.is-front');
 const canPlay=v=>allowed(v)&&visible(v)&&activeCover(v)&&v.dataset.videoPaused===undefined&&!(v.classList.contains('ai-chat-bgvideo')&&v.closest('.reading-focus'));
 function pause(v){states.get(v).pending=false;v.pause();v.classList.remove('yeonwoo-playing');}
 function playFallback(v){
  const fallback=v.dataset.videoFallback;
  if(!fallback||v.getAttribute('src')===fallback)return false;
  pause(v);
  states.get(v).failed=false;
  v.src=fallback;
  v.load();
  sync(v);
  return true;
 }
 function sync(v){
  const state=states.get(v);
  if(state.failed||!v.dataset.videoSrc||!canPlay(v)){
   pause(v);
   return;
  }
  if(!v.getAttribute('src')){
   const {videoSrc,videoFallback}=v.dataset;
   const needsFallback=videoFallback&&!v.canPlayType('video/mp4; codecs="avc1.64001f"');
   v.src=needsFallback?videoFallback:videoSrc;
   v.load();
  }
  if(state.pending||!v.paused)return;
  if(v.ended&&v.loop)v.currentTime=0;
  else if(v.ended){
   v.classList.add('yeonwoo-playing');
   return;
  }
  const request=Symbol();
  state.pending=request;
  Promise.resolve(v.play()).then(()=>{
   if(state.pending!==request)return;
   state.pending=false;
   if(!canPlay(v))pause(v);
   else v.classList.add('yeonwoo-playing');
  }).catch(error=>{
   if(state.pending!==request)return;
   state.pending=false;
   if(error?.name==='NotSupportedError'&&playFallback(v))return;
   state.failed=true;
   pause(v);
  });
 }
 function syncStageMedia(){
  const personas=window.TaekilConsultationPersonas;
  if(!personas)return;
  for(const {video,image,phase,portrait,defaultSource} of stageMedia){
   const persona=phase==='entry' ? personas.forTopic(setup?.style.display==='block'?setup.dataset.entryTopic:undefined) : personas.get(stageContainer?.dataset.chatConsultant);
   const isYeonwoo=persona.id==='yeonwoo';
   const annual=phase==='entry'&&setup?.dataset.entryTopic==='newyear';
   const poster=annual?'assets/annual-birth-moonlight.webp':isYeonwoo ? portrait : persona.portrait;
   const source=annual?'assets/annual-birth-moonlight.mp4':isYeonwoo ? defaultSource : persona.motion?.[phase] || '';
   if(image.getAttribute('src')!==poster)image.src=poster;
   // The sibling image stays visible until playback starts. A video poster
   // would fetch it eagerly even while the entire consultation is hidden.
   const fallback=phase==='entry'?persona.motion?.entryFallback:undefined;
   if(video.dataset.videoSrc===source&&video.dataset.videoFallback===fallback)continue;
   const loaded=video.hasAttribute('src');
   pause(video);
   video.dataset.videoSrc=source;
   if(fallback)video.dataset.videoFallback=fallback;
   else delete video.dataset.videoFallback;
   const state=states.get(video);
   state.failed=false;
   if(loaded){video.removeAttribute('src');video.load();}
  }
 }
 const coverFilms=videos.filter(isCover);
 function resumeCover(){
  for(const v of coverFilms){
   const state=states.get(v);
   if(!state||!canPlay(v)||state.pending||(!state.failed&&!v.paused))continue;
   state.failed=false;
   if(v.error)v.load();
   sync(v);
  }
 }
 document.addEventListener('taekilso:coverChanged',()=>{coverFilms.forEach(sync);resumeCover();});
 const all=()=>{syncStageMedia();videos.forEach(sync);};
 window.addEventListener('taekilso:readingMode',all);
 const observer='IntersectionObserver'in window?new IntersectionObserver(entries=>{entries.forEach(e=>{states.get(e.target).visible=e.isIntersecting&&e.intersectionRatio>=.12;sync(e.target);});},{threshold:[0,.12]}):null;
 for(const v of videos){
  v.muted=true;
  v.defaultMuted=true;
  const {storyChoiceVideo,yearExampleVideo,movingSceneVideo,homeOpeningOnce,homeOpeningLoop}=v.dataset;
  v.loop=storyChoiceVideo===undefined&&yearExampleVideo===undefined&&movingSceneVideo===undefined&&homeOpeningOnce===undefined&&!homeOpeningLoop;
  v.playsInline=true;
  v.autoplay=false;
  v.preload='none';
  v.setAttribute('muted','');
  v.setAttribute('playsinline','');
  v.setAttribute('aria-hidden','true');
  if(isCover(v)){v.controls=false;v.disablePictureInPicture=true;}
  states.set(v,{visible:!observer&&isCover(v),failed:false,pending:false});
  v.addEventListener('error',()=>{
   if(playFallback(v))return;
   states.get(v).failed=true;
   pause(v);
  });
  v.addEventListener('playing',()=>{
   if(canPlay(v))v.classList.add('yeonwoo-playing');
   else pause(v);
  });
  if(v.dataset.homeOpeningLoop)v.addEventListener('ended',()=>{
   const state=states.get(v);
   state.pending=false;
   v.dataset.videoSrc=v.dataset.homeOpeningLoop;
   v.src=v.dataset.videoSrc;
   v.loop=true;
   v.load();
   sync(v);
  });
  if(!v.loop)v.addEventListener('seeked',()=>sync(v));
  observer?.observe(v);
 }
 for(const homeFilm of coverFilms){
  // WebKit can rewind a muted loop successfully yet leave the player paused.
  // Arm only after a real pass through the film, never on the initial poster.
  let finishingLap=false;
  function resumeAtLoop(){
   if(!finishingLap||!homeFilm.paused||homeFilm.seeking||!canPlay(homeFilm))return;
   if(!homeFilm.ended&&homeFilm.currentTime>.5)return;
   finishingLap=false;
   if(homeFilm.ended)homeFilm.currentTime=0;
   sync(homeFilm);
  }
  homeFilm.addEventListener('timeupdate',()=>{
   if(homeFilm.currentTime>1)finishingLap=homeFilm.duration-homeFilm.currentTime<1;
   else resumeAtLoop();
  });
  for(const event of ['seeked','ended','pause']){
   homeFilm.addEventListener(event,()=>requestAnimationFrame(resumeAtLoop));
  }
 }
 for(const event of ['pointerup','touchend','keydown','visibilitychange']){
  document.addEventListener(event,resumeCover,{passive:true});
 }
 window.addEventListener('pageshow',resumeCover);
 if(!observer){
  const syncCovers=()=>coverFilms.forEach(sync);
  window.addEventListener('scroll',syncCovers,{passive:true});
  syncCovers();
 }
 document.addEventListener('visibilitychange',all);reduced.addEventListener('change',all);connection?.addEventListener?.('change',all);
 const home=document.getElementById('view-home');if(home)new MutationObserver(all).observe(home,{attributes:true,attributeFilter:['class']});
 const newyear=document.getElementById('view-newyear');if(newyear)new MutationObserver(all).observe(newyear,{attributes:true,attributeFilter:['class']});
 if(setup)new MutationObserver(all).observe(setup,{attributes:true,attributeFilter:['style','data-entry-topic']});
 if(stageContainer)new MutationObserver(all).observe(stageContainer,{attributes:true,attributeFilter:['data-chat-consultant']});
})();
