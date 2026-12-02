(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'));else root.TravelShow=make(root.TravelData);
})(this,function(C){
  'use strict';
  // Physical performer, gesture, reach, target lift, target twist, squash, contact accent.
  const actions={
    'ice/durian':['ice','frost',32,8,-.17,.13,'晶'], 'milk/durian':['milk','pour',31,10,.16,.15,'奶'],
    'sock/clock':['sock','wrap',45,4,-.18,.26,'静'], 'console/clock':['console','game',27,5,.22,.18,'♪'],
    'cat/fish':['cat','eat',48,13,.36,.25,'喵'], 'ice/soda':['ice','frost',32,17,.11,.18,'泡'],
    'ice/milk':['ice','frost',38,11,-.22,.22,'沙'], 'ice/apple':['ice','frost',25,19,.28,.13,'冰'],
    'cat/sock':['cat','knead',32,4,.10,.23,'爪'], 'cat/console':['cat','game',29,13,-.22,.16,'♥'],
    'console/soda':['console','game',23,25,.34,.18,'○'], 'console/milk':['console','game',30,15,-.16,.12,'✦'],
    'milk/apple':['milk','pour',28,20,.34,.13,'甜'], 'soda/apple':['soda','bubble',26,29,-.45,.21,'○'],
    'fish/soda':['fish','bubble',38,16,.18,.15,'泡'],
    'tea/cake':['tea','pour',27,10,.17,.16,'桂'], 'tea/seeds':['tea','pour',31,9,-.23,.11,'露'],
    'seeds/cake':['seeds','petal',29,18,.16,.19,'桂'], 'tea/fan':['fan','fan',34,14,-.26,.10,'香'],
    'fan/umbrella':['fan','fan',42,26,.40,.24,'风'], 'fan/pipa':['pipa','pluck',34,21,.44,.15,'♪'],
    'umbrella/pipa':['umbrella','canopy',33,17,-.28,.13,'♫'], 'tea/pipa':['pipa','pluck',25,9,.22,.09,'♬'],
    'umbrella/tea':['umbrella','canopy',38,10,.19,.17,'叶'],
    'noodles/pork':['pork','topping',46,6,-.15,.26,'卤'], 'noodles/friedfish':['friedfish','topping',42,15,.40,.17,'酥'],
    'noodles/shrimp':['shrimp','topping',41,20,-.36,.14,'鲜'], 'noodles/roe':['roe','topping',34,9,.18,.22,'黄'],
    'noodles/tea':['tea','petal',27,12,.13,.08,'清'], 'wine/crab':['wine','drunk',43,6,.49,.16,'醉'],
    'wine/tea':['wine','pour',35,18,-.24,.13,'酌'], 'crab/umbrella':['umbrella','canopy',32,19,.24,.11,'雨'],
    '霸道气味弹':['durian','smell',23,4,-.24,.15,'晕'], '周末催命铃':['clock','ring',24,40,.35,.22,'铃'],
    '蟹钳扎手':['crab','claw',43,32,-.32,.26,'疼']
  };
  // The target here is the sticker that changes, regardless of the wave's direction.
  const appearances={
    'ice/durian':['durian','frozenDurian','冰镇榴莲'], 'milk/durian':['milk','durianMilk','榴莲奶茶'],
    'sock/clock':['clock','sockClock','钻进软袜的闹钟'], 'console/clock':['clock','headphones','戴上耳机的闹钟'],
    'cat/fish':['cat','fullCat','吃饱的大圆橘'], 'ice/soda':['soda','frostSoda','挂霜的冰镇汽水'],
    'ice/milk':['milk','iceMilk','雪顶芝士冰沙'], 'ice/apple':['apple','frozenApple','冰霜苹果切片'],
    'milk/apple':['milk','appleMilk','果香奶茶'], 'soda/apple':['soda','appleSoda','苹果气泡饮'],
    'wine/crab':['crab','drunkCrab','脸红晃悠的醉蟹'],
    'noodles/pork':['noodles','pork','盖焖肉的面'], 'noodles/friedfish':['noodles','friedfish','盖爆鱼的面'],
    'noodles/shrimp':['noodles','shrimp','盖虾仁的面'], 'noodles/roe':['noodles','roe','拌好的秃黄油面']
  };
  const names=new Map(C.pairs.map(r=>[r.name,r.a+'/'+r.b]));
  function style(e){return actions[names.get(e.name)||e.name];}
  function appearance(e,pieces){
    if(!e)return null;
    if(e.points<0){
      return e.name==='霸道气味弹'&&pieces.some(it=>it.id===e.to&&it.type==='sock')
        ?{id:e.to,look:'sockDurian',label:'榴莲卡进袜口，臭味封不住'}
        :{id:e.to,look:'upset'};
    }
    const change=appearances[names.get(e.name)];
    if(!change)return null;
    const [type,look,label]=change,it=pieces.find(it=>it.type===type&&(it.id===e.from||it.id===e.to));
    return it?{id:it.id,look,label}:null;
  }
  const clamp=n=>Math.min(1,Math.max(0,n));
  // Adapted from the suitcase timeline: contact, reply, score cue, lingering float, roll and stamp.
  function create(result,start){
    const beats=[],cues=[];let time=300;
    function add(kind,e,length){
      const at=time,impactAt=at+length*.35,scoreAt=at+length*.78;
      time+=length;
      beats.push({kind,e,at,impactAt,scoreAt,end:time});
      if(!e||e.points){
        const combo=e?e.combo:1, amount=e?e.points:50;
        cues.push({at:scoreAt,event:e,combo,amount,from:start,until:scoreAt+500+combo*66});
      }
    }
    for(const e of result.guards)add('guard',e,710);
    for(const e of result.penalties)add('block',e,770);
    add('start',null,400);
    result.events.forEach((e,i)=>{
      const tail=Math.max(0,3-(result.events.length-1-i));
      add('wave',e,540+32*e.combo+135*tail);
    });
    const rushAt=Math.max(time,...cues.map(c=>c.until));
    const stampAt=rushAt+Math.max(1500,Math.min(2500,1500+result.score/12));
    return {result,beats,cues,rushAt,stampAt,duration:stampAt+520+result.stars*180,
      time:0,index:-1,phase:0,cue:0,combo:0,comboAt:-Infinity,tier:0,tierAt:-Infinity,stamps:0,rollingTick:0,waiting:false};
  }
  function advance(s,delta,sound){
    if(s.waiting)return;
    s.time=Math.min(s.duration,s.time+delta);
    while(s.index+1<s.beats.length&&s.time>=s.beats[s.index+1].at)s.index++;
    const beat=s.beats[s.index];s.phase=beat?clamp((s.time-beat.at)/(beat.end-beat.at)):0;
    while(s.cue<s.cues.length&&s.cues[s.cue].at<=s.time){
      const cue=s.cues[s.cue++];
      if(cue.combo>s.combo){
        sound('note'+(cue.combo-1));s.combo=cue.combo;s.comboAt=cue.at;
        const tier=Math.floor(cue.combo/5);
        if(tier>s.tier){s.tier=tier;s.tierAt=cue.at;sound('tier:'+tier);}
      }
    }
    if(s.time>=s.rushAt&&s.time<s.stampAt){
      const tick=Math.floor((s.time-s.rushAt)/100);
      if(tick>s.rollingTick){s.rollingTick=tick;sound('tick');}
    }
    if(s.time>=s.stampAt&&!s.finished){s.finished=true;sound('finish');}
    const stamps=Math.max(0,Math.min(s.result.stars,1+Math.floor((s.time-s.stampAt-160)/180)));
    if(stamps>s.stamps){s.stamps=stamps;sound('stamp');}
    s.waiting=s.time>=s.duration;
  }
  function forward(s,sound){
    if(s.time<s.rushAt){
      s.cue=s.cues.length;s.combo=s.result.combo;s.tier=Math.floor(s.combo/5);
      advance(s,s.rushAt-s.time,sound);
    }else advance(s,s.duration-s.time,sound);
  }
  function still(result){
    const beats=[...result.guards,...result.penalties,...result.events].map(e=>({e}));
    return {beats,index:-1,still:true};
  }
  // Wind-up, approach and recoil follow the original performer's two-body motion.
  function movement(e,performer,k,aim,initiates){
    if(!initiates&&k<=.35)return {x:0,y:0,angle:0,sx:1,sy:1};
    const [,kind,reach,lift,twist,squash]=style(e),[dx,dy]=aim;
    const wind=k<.28?Math.sin(k/.28*Math.PI):0;
    const strike=k<.21?0:k<.35?(k-.21)/.14:Math.max(0,1-(k-.35)/.42);
    const reply=k<.35?0:Math.sin((k-.35)/.65*Math.PI),wobble=Math.sin(k*35);
    const m=initiates?{x:dx*(strike*reach-wind*13),y:dy*(strike*reach-wind*13)-wind*5,
      angle:-wind*twist*.45,sx:1+wind*squash,sy:1-wind*squash*.65}:
      {x:-dx*reply*reach*.24,y:-reply*lift,angle:reply*twist,sx:1+reply*squash,sy:1-reply*squash};
    if(performer){
      const motion=initiates?strike:reply;
      if(!initiates){m.x+=dx*reply*reach*.75;m.y+=dy*reply*reach*.75;}
      if(kind==='pour'||kind==='drunk')m.angle+=(dx<0?-1:1)*motion*.65;
      if(kind==='topping'){
        const topping=style(e)[0];
        if(topping==='friedfish'){m.y-=Math.sin(motion*Math.PI)*22;m.angle+=motion*1.75;}
        if(topping==='pork'){m.y+=motion*18;m.sy-=motion*.24;}
        if(topping==='shrimp'){m.y-=Math.abs(Math.sin(motion*Math.PI*1.5))*32;m.sx-=motion*.13;}
        if(topping==='roe')m.angle+=(dx<0?-1:1)*motion*.75;
      }
      if(kind==='fan'||kind==='canopy'){m.angle+=wobble*(wind+reply)*.22;m.sx+=.19*motion;}
      if(kind==='pluck'||kind==='game'||kind==='ring')m.angle+=wobble*(wind+reply)*.18;
      if(kind==='knead'){m.y+=reply*(5+6*wobble);m.sy-=.16*reply;}
      if(kind==='claw')m.sx+=.20*motion;
    }else{
      if(kind==='drunk'){m.x+=wobble*reply*10;m.angle+=Math.sin(k*18)*reply*.38;m.y+=reply*10;}
      if(kind==='bubble'||kind==='claw')m.y-=Math.abs(wobble)*reply*14;
      if(kind==='wrap')m.sy-=.17*reply;
      if(kind==='smell'||kind==='ring')m.angle+=wobble*reply*.30;
    }
    return m;
  }
  return {create,advance,forward,still,style,appearance,movement};
});
