(function(root,make){
  if(typeof module==='object')module.exports=make();else root.BagPlatform=make();
})(this,function(){
  'use strict';
  const key='living-suitcase-v1';
  const effects={
    chill:[[580,870],.28,'sine',.52],feast:[[190,340],.18,'triangle',.65],
    bump:[[130,250],.21,'triangle',.5],spritz:[[510,895,1320],.26,'sine',1.42],
    slush:[[650,1040],.23,'triangle',.61],coolfish:[[485,620],.19,'sine',.75],
    snack:[[290,570],.12,'triangle',.73],ring:[[620,1070,1540],.25,'triangle',.95],
    pillow:[[280,440],.31,'sine',.83],wrap:[[360,720],.22,'sine',1.19],
    hush:[[690,1040],.17,'triangle',.34],muffle:[[120,170],.16,'sine',.61],
    platter:[[520,780],.25,'sine',1.27],smell:[[166,229],.32,'triangle',.69],
    wake:[[780,1290,1920],.27,'triangle',1.1],breakfast:[[621,945],.25,'triangle',1.2],
    lift:[[487,731,975],0.31,'sine',1.65],
    bat:[[240,436],0.15,'triangle',0.71],
    basket:[[555,694,832],0.24,'sine',1.14],
    static:[[760,1130],0.12,'triangle',0.53],
    nest:[[190,285],0.38,'sine',0.78],
    steam:[[612,917],0.36,'triangle',1.47],
    grill:[[288,411,704],0.22,'sine',0.86],
    dry:[[425,638],0.29,'triangle',1.19],
    spicy:[[364,505,772],0.19,'sine',1.37],
    gulp:[[212,381],0.23,'triangle',0.54],
    quench:[[881,1174],0.27,'sine',0.44],
    skewer:[[341,512,683],0.28,'triangle',1.25],
    pop:[[964,1720],0.1,'sine',0.29],
    scorch:[[574,858,1287],0.34,'triangle',1.52],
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
        im.src='assets/'+(/^(balloon|warmer|chili)(-shadow)?$/.test(id)?'item_':'')+id+'.png';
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
        const file=name.startsWith('note')?'note'+sample:fx;
        let a=sounds[file];
        if(!a){a=mini?wx.createInnerAudioContext():new Audio();a.src='assets/'+file+'.wav';a.volume=.55;sounds[file]=a;}
        if('playbackRate' in a){a.playbackRate=Math.min(2,pitch);if('preservesPitch' in a)a.preservesPitch=false;}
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
    return {ctx,images,begin,load,frame,onInput,lifecycle,unlock,sound,read,write};
  }
  return {create};
});
