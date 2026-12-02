(function(root,make){
  if(typeof module==='object')module.exports=make();else root.TravelPlatform=make();
})(this,function(){
  'use strict';
  const key='travel-suitcase-phase1-v1';
  const effects={
    tick:[[932],.055,'sine',.7],stamp:[[114,227],.15,'triangle',.48],
    tier:[[830,1245,1660],.28,'sine',1.35],finish:[[104,261,523,659,784,1047],.77,'sine',.93],
    latch:[[185,280],.14,'sine',1],drop:[[460,700],.14,'sine',1]
  };
  function create(){
    const mini=typeof wx!=='undefined'&&typeof wx.createCanvas==='function';
    const canvas=mini?wx.createCanvas():document.getElementById('game');
    const ctx=canvas.getContext('2d'),images={},sounds={};
    let scale=1,ox=0,oy=0,ratio=1,width=0,height=0,observer=null,activePointer=null;
    let view,paper;
    let connected=mini?null:typeof navigator==='undefined'||navigator.onLine!==false;
    if(mini){
      let observed=false;
      if(wx.onNetworkStatusChange)wx.onNetworkStatusChange(status=>{observed=true;connected=status.isConnected;});
      if(wx.getNetworkType)wx.getNetworkType({success:status=>{if(!observed)connected=status.networkType!=='none';}});
    }else{
      window.addEventListener('online',()=>{connected=true;});
      window.addEventListener('offline',()=>{connected=false;});
    }
    function canDepart(){return connected===true&&(mini||typeof navigator==='undefined'||navigator.onLine!==false);}
    function resize(){
      let left=0,top=0,right,bottom;
      if(mini){
        const info=wx.getWindowInfo?wx.getWindowInfo():wx.getSystemInfoSync();
        width=info.windowWidth;height=info.windowHeight;ratio=Math.min(info.pixelRatio||1,3);
        const s=info.safeArea||{};left=s.left||0;top=s.top||0;right=Math.min(width,s.right||width);bottom=Math.min(height,s.bottom||height);
        if(wx.getMenuButtonBoundingClientRect){const menu=wx.getMenuButtonBoundingClientRect();if(menu&&menu.bottom)top=Math.max(top,menu.bottom+3);}
      }else{
        const bounds=canvas.getBoundingClientRect();width=bounds.width;height=bounds.height;ratio=Math.min(window.devicePixelRatio||1,3);
        const css=getComputedStyle(document.documentElement);
        const inset=name=>parseFloat(css.getPropertyValue('--safe-'+name))||0;
        top=inset('top');left=inset('left');right=width-inset('right');bottom=height-inset('bottom');
      }
      canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));
      scale=Math.min((right-left)/750,(bottom-top)/1334)||1;
      ox=left+(right-left-750*scale)/2;oy=top+(bottom-top-1334*scale)/2;
      view={x:-ox/scale,y:-oy/scale,w:canvas.width/(scale*ratio),h:canvas.height/(scale*ratio)};
      ctx.setTransform(scale*ratio,0,0,scale*ratio,ox*ratio,oy*ratio);
      paper=ctx.createLinearGradient(0,0,0,1334);
      paper.addColorStop(0,'#fffaf0');paper.addColorStop(.5,'#fcf3df');paper.addColorStop(1,'#f7ead1');
      activePointer=null;
      if(observer)observer('cancel');
    }
    resize();
    function begin(){
      ctx.setTransform(scale*ratio,0,0,scale*ratio,ox*ratio,oy*ratio);
      ctx.fillStyle=paper;ctx.fillRect(view.x,view.y,view.w,view.h);
      return view;
    }
    function dispatch(kind,x,y){if(observer)observer(kind,(x-ox)/scale,(y-oy)/scale);}
    function onInput(handler){
      observer=handler;
      if(mini){
        const bind=(register,kind)=>register(e=>{
          const touches=Array.from(e.changedTouches||[]);
          const t=kind==='down'?touches[0]:touches.find(t=>t.identifier===activePointer);
          if(!t||(kind==='down'&&activePointer!==null))return;
          if(kind==='down')activePointer=t.identifier;
          dispatch(kind,t.clientX??t.pageX,t.clientY??t.pageY);
          if(kind==='up'||kind==='cancel')activePointer=null;
        });
        bind(wx.onTouchStart,'down');bind(wx.onTouchMove,'move');bind(wx.onTouchEnd,'up');bind(wx.onTouchCancel,'cancel');
        if(wx.onWindowResize)wx.onWindowResize(resize);
      }else{
        for(const [event,kind] of [['pointerdown','down'],['pointermove','move'],['pointerup','up'],['pointercancel','cancel'],['lostpointercapture','cancel']]){
          canvas.addEventListener(event,e=>{
            if(kind==='down'){if(activePointer!==null||e.button!==0)return;activePointer=e.pointerId;canvas.setPointerCapture(e.pointerId);}
            else if(e.pointerId!==activePointer)return;
            const rect=canvas.getBoundingClientRect();dispatch(kind,e.clientX-rect.left,e.clientY-rect.top);
            if(kind==='up'||kind==='cancel')activePointer=null;
          });
        }
        window.addEventListener('resize',resize);
      }
    }
    function load(ids){
      return Promise.all(ids.map(id=>new Promise((resolve,reject)=>{
        const im=mini?wx.createImage():new Image();
        im.onload=()=>{images[id]=im;resolve();};im.onerror=()=>reject(new Error(id));
        im.src='assets/'+id+'.png';
      })));
    }
    let audioContext=null;
    function unlock(){
      if(mini)return;
      const AudioEngine=window.AudioContext||window.webkitAudioContext;
      if(!AudioEngine)return;
      try{
        if(!audioContext)audioContext=new AudioEngine();
        if(audioContext.state==='suspended'){const p=audioContext.resume();if(p)p.catch(()=>{});}
      }catch(_){}
    }
    function sound(name){
      try{
        const [kind,detail,combo]=name.split(':');
        const step=name.startsWith('note')?Number(name.slice(4)):0;
        const sample=Math.min(6,step);
        const fx=kind==='reaction'?detail:kind;
        const pitch=Math.pow(2,(kind==='reaction'?Math.min(16,Number(combo)||0)*.28:kind==='tier'?Number(detail)*2:step-sample)/12);
        if(audioContext&&audioContext.state==='running'){
          const melody=[392,494,587,698,784,988,1175],f=melody[sample];
          const [tones,duration,wave,glide]=effects[fx]||[[f,f*2],.20,'sine',1];
          const now=audioContext.currentTime;
          const volume=fx==='finish'?.26:fx==='tick'?.045:.11;
          tones.forEach((hz,i)=>{
            const osc=audioContext.createOscillator(),gain=audioContext.createGain();
            osc.frequency.setValueAtTime(hz*pitch,now);
            osc.frequency.exponentialRampToValueAtTime(hz*pitch*glide,now+duration);
            osc.type=wave;
            gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume/(i+1),now+.009);
            gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
            osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+duration);
            osc.onended=()=>{osc.disconnect();gain.disconnect();};
          });
          return;
        }
        // The current boards reach x12. These samples also rise on devices without variable playback rate.
        const note=name.startsWith('note'),sampleStep=Math.min(11,step);
        const file=note?'note'+sampleStep:fx;
        let a=sounds[file];
        if(!a){a=mini?wx.createInnerAudioContext():new Audio();a.src='assets/'+file+'.wav';a.volume=.55;sounds[file]=a;}
        if('playbackRate' in a){a.playbackRate=Math.min(2,note?Math.pow(2,(step-sampleStep)/12):pitch);if('preservesPitch' in a)a.preservesPitch=false;}
        if(mini){a.stop();a.play();}else{a.currentTime=0;const p=a.play();if(p)p.catch(()=>{});}
      }catch(_){}
    }
    function lifecycle(change){
      const hide=()=>{activePointer=null;change(false);};
      if(mini){wx.onHide(hide);wx.onShow(()=>change(true));}
      else{
        document.addEventListener('visibilitychange',()=>document.hidden?hide():change(true));
        window.addEventListener('pagehide',hide);window.addEventListener('pageshow',()=>change(true));
      }
    }
    function read(){try{const raw=mini?wx.getStorageSync(key):localStorage.getItem(key);return raw?JSON.parse(raw):null;}catch(_){return null;}}
    function write(value){try{const raw=JSON.stringify(value);if(mini)wx.setStorageSync(key,raw);else localStorage.setItem(key,raw);return true;}catch(_){return false;}}
    const frame=fn=>typeof requestAnimationFrame==='function'?requestAnimationFrame(fn):setTimeout(fn,16);
    return {ctx,images,begin,load,frame,onInput,lifecycle,unlock,sound,read,write,canDepart};
  }
  return {create};
});
