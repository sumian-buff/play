(function () {
  'use strict';
  const play=typeof module==='object' ? require('./play') : globalThis.GridPlay;
  const view=typeof module==='object' ? require('./view') : globalThis.GridView;
  const ferry=typeof module==='object' ? require('./ferry-view') : globalThis.FerryView;
  function sounds(mini) {
    const cache={};
    let armed=false;
    function clip(name) {
      if(!cache[name]){
        const audio=mini ? mini.createInnerAudioContext?.() : new Audio();
        if(audio){audio.src='assets/'+name+'.wav';cache[name]=audio;}
      }
      return cache[name];
    }
    function unlock() {
      if(armed)return;
      armed=true;
      for(const name of ['drop','latch','finish'])try{
        const audio=clip(name);
        // Prime the same media elements that will play after the timed close on iOS.
        if(audio && !mini){audio.muted=true;audio.play()?.catch(()=>{});audio.pause();audio.muted=false;}
      }catch { /* Audio is optional. */ }
    }
    function playClip(name,volume=1) {
      try {
        const audio=clip(name);if(!audio)return;
        audio.volume=volume;
        if(mini){audio.stop();audio.play();}
        else {audio.currentTime=0;audio.play()?.catch(()=>{});}
      } catch { /* A muted device still gets the visual feedback. */ }
    }
    return {unlock,play:playClip};
  }
  function loadArt(mini,app,redraw) {
    const entries=Object.entries(ferry.files);
    app.images={};app.artReady=false;
    let remaining=entries.length;
    for(const [name,file] of entries) {
      const img=mini?mini.createImage():new Image();
      img.onload=()=>{app.images[name]=img;app.artReady=--remaining===0;redraw();};
      img.onerror=()=>{app.artError=file;redraw();};
      img.src='assets/'+file;
    }
  }
  function boot(mini) {
    const canvas=mini ? mini.createCanvas() : document.getElementById('game');
    const ctx=canvas.getContext('2d'),sound=sounds(mini);
    function vibrate() {
      if(mini) mini.vibrateShort?.({type:'light',fail(){}});
      else window.navigator.vibrate?.(15);
    }
    const key='gridless-discoveries-v1';
    let discoveries=[];
    try {
      const raw=mini ? mini.getStorageSync?.(key) : window.localStorage.getItem(key);
      const saved=JSON.parse(raw || '[]');
      if(Array.isArray(saved)) discoveries=saved.filter(s=>typeof s==='string');
    } catch { /* Storage is optional for file previews. */ }
    function remember(keys) {
      try {
        if(mini)mini.setStorageSync?.(key,JSON.stringify(keys));
        else window.localStorage.setItem(key,JSON.stringify(keys));
      } catch { /* Keep discoveries in memory when storage is unavailable. */ }
    }
    const app=play.create({click:()=>sound.play('latch'),pickup:()=>{if(mini)vibrate();},
      drop:()=>sound.play('drop'),finish:()=>sound.play('finish'),
      zipTick:()=>{sound.play('drop',.35);vibrate();},vibrate,discoveries,remember});
    let scale,left,top,ratio,active=null,dirty=true;
    loadArt(mini,app,()=>{dirty=true;});
    function resize() {
      const info=mini ? (mini.getWindowInfo ? mini.getWindowInfo() : mini.getSystemInfoSync()) : canvas.getBoundingClientRect();
      const w=mini?info.windowWidth:info.width,h=mini?info.windowHeight:info.height;
      const safe=info.safeArea || {left:0,top:0,right:w,bottom:h};
      let start=safe.top;
      if(mini && mini.getMenuButtonBoundingClientRect) start=Math.max(start,mini.getMenuButtonBoundingClientRect().bottom+3);
      ratio=Math.min(3,(mini ? info.pixelRatio : window.devicePixelRatio) || 1);
      scale=Math.min((safe.right-safe.left)/390,(safe.bottom-start)/660);
      app.height=Math.min(880,(safe.bottom-start)/scale);
      left=safe.left+(safe.right-safe.left-390*scale)/2;
      top=start+(safe.bottom-start-app.height*scale)/2;
      app.viewport={x:-left/scale,y:-top/scale,w:w/scale,h:h/scale};
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      active=null;app.input('cancel',0,0);dirty=true;
    }
    function input(kind,id,x,y) {
      if(kind==='down') {
        if(active!==null) return;
        if(app.state.level.art && !app.artReady)return;
        active=id;sound.unlock();
      }
      if(id!==active)return;
      app.input(kind,(x-left)/scale,(y-top)/scale);
      if(kind==='up'||kind==='cancel')active=null;
      dirty=true;
    }
    resize();
    if(mini){
      for(const [event,kind] of [['onTouchStart','down'],['onTouchMove','move'],['onTouchEnd','up'],['onTouchCancel','cancel']]){
        mini[event](e=>{
          for(const t of Array.from(e.changedTouches || []))input(kind,t.identifier,t.clientX??t.pageX,t.clientY??t.pageY);
        });
      }
      mini.onWindowResize?.(resize);
      mini.onHide?.(()=>{active=null;app.input('cancel',0,0);dirty=true;});
    } else {
      for(const [event,kind] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','cancel'],['lostpointercapture','cancel']]){
        canvas.addEventListener(event,e=>{
          if(kind==='down'){
            if(e.button!==0 || active!==null)return;
            canvas.setPointerCapture(e.pointerId);
          }
          const rect=canvas.getBoundingClientRect();
          input(kind,e.pointerId,e.clientX-rect.left,e.clientY-rect.top);
        });
      }
      window.addEventListener('resize',resize);
    }
    let lastAnimated=false;
    function frame() {
      const changed=app.tick();
      const time=app.now(),animated=app.gesture?.mode==='drag'||!!app.message||!!app.clue.landing||
        (app.flash!==null && time-app.flash<750) || (app.shake && time-app.shake.at<240) ||
        (app.state.level.art && !app.state.zipped && time-app.lastInput>=15000 && time-app.lastInput<16600) ||
        (app.zipAt!==null && !app.finishPlayed);
      if(dirty||changed||animated||lastAnimated){
        ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#f6f2e8';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.setTransform(scale*ratio,0,0,scale*ratio,left*ratio,top*ratio);
        view.draw(ctx,app);dirty=false;
      }
      lastAnimated=animated; requestAnimationFrame(frame);
    }
    frame();
    return app;
  }
  const api={boot};
  if(typeof module==='object')module.exports=api;
  else globalThis.GridPlatform=api;
})();
