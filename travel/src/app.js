(function(root,make){
  if(typeof module==='object')module.exports=make(require('../data/cities'),require('./engine/rules'),require('./progress/game'),require('./progress/room'),require('./save/store'),require('./ui/paper'),require('./scenes/travel'),require('./scenes/packing'),require('./ui/packing-input'),require('./ui/reaction-show'),require('./scenes/daily'),require('./scenes/city-journal'));
  else root.TravelApp=make(root.TravelData,root.TravelRules,root.TravelGame,root.TravelRoom,root.TravelStore,root.TravelPaper,root.TravelScenes,root.TravelPacking,root.TravelGesture,root.TravelShow,root.TravelDailyScenes,root.TravelCityJournal);
})(this,function(C,R,G,Room,Store,Paper,Scenes,Packing,P,Show,DailyScenes,Journal){
  'use strict';
  const holdMs=440,slop=8;
  const isPiece=hit=>hit?.id==='tray'||hit?.id==='piece';
  function start(port,clock=Date.now){
    const store=Store.create(port,clock,false),d=Paper.create(port);
    const packing=Packing.create(d,port.images);
    const ui={selected:null,turns:{},drag:null,observe:null,order:'red',surface:'shelf',roomItem:null,show:null,
      resultShow:null,pulseAt:-Infinity,previewId:null};
    let pointer=null,previous=clock(),message='',messageUntil=0,ready=false,loadError=false;
    function notify(s){message=s;messageUntil=clock()+3200;}
    function sync(){
      const b=store.state.box;
      const L=b&&C.levelFor(b.id,b.soup);
      ui.selected=L?.pieces.find(it=>!b.placed[it.id])?.id??null;
      ui.turns={};ui.drag=null;ui.observe=null;ui.pulseAt=-Infinity;ui.previewId=null;
      ui.prediction=store.state.scene==='pack'?P.forecast(L,b,b.placed):null;
      ui.show=store.state.scene==='show'?Show.create(b.result,b.start):null;
      ui.resultShow=store.state.scene==='result'?Show.still(b.result):null;
    }
    function put(s,x,y){
      const b=s.box,L=C.levelFor(b.id,b.soup),id=ui.selected,p={x,y,r:ui.turns[id]??b.placed[id]?.r??0};
      if(!id||L.fixed[id])return;
      if(!R.valid(L,b.placed,id,p,b.soup)){
        notify(b.soup==='red'&&R.valid(L,b.placed,id,p)?C.redTeaHint:'试试空格，或把物件转个方向。');return;
      }
      b.placed[id]=p;ui.previewId=id;ui.pulseAt=clock();port.sound('drop');
    }
    function observe(L,id,x,y){
      const it=L.pieces.find(it=>it.id===id);
      if(it){ui.selected=id;ui.observe={it,x,y};}
    }
    function inspectHeld(now){
      if(!isPiece(pointer?.target)||pointer.slid||pointer.held||now-pointer.at<holdMs||store.state.scene!=='pack')return;
      const b=store.state.box;
      pointer.held=true;observe(C.levelFor(b.id,b.soup),pointer.target.arg,pointer.x,pointer.y);
    }
    function action(s,id,arg){
      const b=s.box;
      if(DailyScenes.action(s,id,arg,clock(),notify)||Journal.action(s,id,arg,ui,clock()))return;
      switch(id){
        case 'start':case 'level':G.openBox(s,id==='start'?'q1':arg);break;
        case 'selectOrder':ui.order=arg;break;
        case 'confirmOrder':G.openBox(s,'s2',ui.order);break;
        case 'ticket':s.destination=arg||'suzhou';s.scene='ticket';break;
        case 'map':case 'record':case 'home':s.scene=id;break;
        case 'cityPage':ui.cityPage=arg;break;
        case 'mapPage':ui.mapPage=arg;break;
        case 'qingwan':ui.cityPage=0;s.scene='city';break;
        case 'buy':
          if(port.canDepart()){if(G.buy(s,Journal.destination(s)))ui.cityPage=0;}
          else notify('网络尚未连通，车票未扣款。连好后再点出发。');
          break;
        case 'pause':s.scene='pause';break;
        case 'resume':s.scene='pack';break;
        case 'abandon':s.box=null;s.scene=s.trip?.remaining===0?'night':'city';break;
        case 'homeTrip':G.home(s);break;
        case 'stay':G.more(s,false);break;
        case 'dismiss':G.dismiss(s);break;
        case 'finish':G.settle(s);break;
        case 'back':s.scene=s.scene==='order'?'city':s.scene==='ticket'?'map':'home';break;
        case 'wall':case 'shelf':ui.surface=id;ui.roomItem=null;s.scene='room';break;
        case 'claim':{const cash=G.claim(s);notify(cash?'工资到账　+¥'+cash:'在家离线后，工资会存进这里。');break;}
        case 'roomItem':{
          const f=ui.surface;
          if(ui.roomItem&&Room.cabinet(s,f).includes(ui.roomItem)&&s.room[f].includes(arg)){
            if(!Room.swap(s,f,ui.roomItem,arg))notify('最爱固定在 C 位，先取消最爱再换。');
            else ui.roomItem=null;
          }else ui.roomItem=arg;
          break;
        }
        case 'fav':Room.favorite(s,ui.surface,ui.roomItem);break;
        case 'tidy':Room.arrange(s,ui.surface);s.stats.tidy++;notify('已经摆好，最爱留在中间。');break;
        case 'cell':put(s,arg.x,arg.y);break;
        case 'rotate':{
          const L=C.levelFor(b.id,b.soup);
          const id=ui.selected,p=b.placed[id],next=((p?.r??ui.turns[id]??0)+1)%4;
          if(L.fixed[id])break;
          if(p){
            const offsets=[[0,0],[-1,0],[0,-1],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
            const pos=offsets.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy,r:next})).find(q=>R.valid(L,b.placed,id,q,b.soup));
            if(!pos){notify('这里转不开，拖回待装区再旋转。');break;}
            b.placed[id]=pos;
            ui.previewId=id;
          }
          ui.turns[id]=next;ui.pulseAt=clock();port.sound('drop');
          break;
        }
        case 'remove':delete b.placed[ui.selected];ui.previewId=null;break;
        case 'starter':b.start=ui.selected;ui.previewId=b.start;ui.pulseAt=clock();break;
        case 'close':if(G.close(s))port.sound('latch');break;
      }
    }
    function apply(id,arg){
      const before=store.state.scene;
      store.act(s=>action(s,id,arg));
      if(before!==store.state.scene){pointer=null;sync();previous=clock();}
      else if(store.state.scene==='pack'){
        const b=store.state.box;ui.prediction=P.forecast(C.levelFor(b.id,b.soup),b,b.placed);
      }
      paint();
    }
    function input(kind,x,y){
      if(kind==='cancel'){pointer=null;ui.drag=null;return;}
      if(!store.visible)return;
      if(!ready){if(loadError&&kind==='up')load();return;}
      try{
        if(ui.show){
          if(kind==='down'){port.unlock();pointer={show:true,waiting:ui.show.waiting};}
          if(kind==='up'&&pointer?.show){
            const waiting=pointer.waiting;pointer=null;
            if(waiting)apply('finish');else{Show.forward(ui.show,port.sound);paint();}
          }
          return;
        }
        const target=d.hits.slice().reverse().find(v=>x>=v.x&&y>=v.y&&x<v.x+v.w&&y<v.y+v.h);
        if(kind==='down'){
          port.unlock();pointer=target?{target,x,y,at:clock(),slid:false,held:false}:null;
          if(!target){ui.observe=null;paint();}
          return;
        }
        if(!pointer)return;
        const h=pointer.target,b=store.state.box,L=b&&C.levelFor(b.id,b.soup);
        const item=isPiece(h),draggable=item&&L&&!L.fixed[h.arg];
        if(Math.hypot(x-pointer.x,y-pointer.y)>slop)pointer.slid=true;
        if(draggable&&pointer.slid){
          const it=L.pieces.find(it=>it.id===h.arg);
          if(!ui.drag){
            ui.selected=h.arg;ui.observe=null;
            ui.drag=P.grab(L,b,it,b.placed[it.id]?.r??ui.turns[it.id]??0,pointer.x,pointer.y,h.id==='piece');
          }
          if(P.hover(L,b,ui.drag,x,y))ui.pulseAt=clock();
          if(kind==='move'){paint();return;}
        }
        if(kind!=='up')return;
        inspectHeld(clock());
        const {slid,held}=pointer,drag=ui.drag;pointer=null;ui.drag=null;
        if(drag){
          if(drag.ok)apply('cell',drag.candidate);
          else if(h.id==='piece'&&y>=920&&y<=1025)apply('remove');
          else{if(drag.candidate)notify(drag.conflict?C.redTeaHint:'这里放不下，换个位置试试。');paint();}
          return;
        }
        if(slid||held){paint();return;}
        if(target?.id!==h.id||(target.arg!==h.arg&&h.id!=='cell'))return;
        if(item){
          ui.selected=h.arg;ui.observe=null;
          if(draggable)apply('rotate');else paint();
        }else if(h.id==='inspect'){
          if(ui.observe)ui.observe=null;
          else{
            const it=L.pieces.find(it=>it.id===ui.selected),p=b.placed[it.id];
            const at=p?P.position(L,it,p):P.trayPoint(L,it.id);
            observe(L,it.id,at.x,at.y);
          }
          paint();
        }else if(h.id==='bubble')return;
        else if(h.id==='unobserve'){ui.observe=null;paint();}
        else{ui.observe=null;apply(h.id,h.arg);}
      }catch(e){notify(e.message);}
    }
    function paint(){
      store.reading(Boolean(ui.observe)&&store.state.scene==='pack');
      d.begin();
      if(!ready){d.title('晴湾市','（暂名）旅行箱',loadError?'贴纸没装好，点屏幕重试。':'正在整理行李……');return;}
      const s=store.state;
      if(['pack','show'].includes(s.scene))packing.draw(s,ui,clock());
      else if(!DailyScenes.draw(d,s,ui,clock(),Scenes.draw)&&!Journal.draw(d,s,ui,clock()))Scenes.draw(d,s,ui,clock());
      if(s.scene==='result')packing.drawResult(s.box,ui.resultShow,clock());
      if(clock()<messageUntil){d.box(49,1258,652,62,'#4a5149',13);d.text(message,375,1288,23,'#fff7e4','center',false,630);}
    }
    function frame(){
      const now=clock();
      if(store.visible)try{
        if(ready)store.update();
        inspectHeld(now);
        const s=store.state;
        if(s.residenceReceipt&&!s.residenceReceipt.shown&&!s.box&&!s.trip&&
          ['home','residence','city','map','ticket','cityJournal','residenceOffer'].includes(s.scene)){
          store.act(save=>{save.residenceReceipt.shown=true;save.scene='residenceReceipt';});
          pointer=null;sync();
        }
        if(s.scene==='show'){
          Show.advance(ui.show,Math.max(0,now-previous),port.sound);
          const beat=ui.show.beats[ui.show.index];
          if(s.box.id==='q1'&&s.stats.firstBurstMs==null&&beat?.kind==='wave'&&ui.show.time>=beat.impactAt&&ui.show.time<beat.end){
            store.act(save=>{save.stats.firstBurstMs=save.stats.playMs-save.stats.firstBoxAt;});
          }
        }
        if(s.trip?.notice&&s.scene==='pack'){
          store.act(s=>{s.trip.notice=false;});notify('今天还剩一分钟，手上这一箱可以慢慢摆。');
        }
        paint();
      }catch(e){notify(e.message);paint();}
      previous=now;port.frame(frame);
    }
    function load(){loadError=false;port.load([...Object.keys(C.items),'noodles-dry']).then(()=>{store.loaded();ready=true;sync();paint();},()=>{loadError=true;paint();});}
    port.onInput(input);
    port.lifecycle(on=>{try{store.visibility(on);previous=clock();pointer=null;ui.drag=null;if(on){sync();paint();}}catch(e){notify(e.message);}});
    load();port.frame(frame);return store;
  }
  return {start};
});
