(function(root,make){
  if(typeof module==='object')module.exports=make(require('./content'),require('./rules'));
  else root.BagSave=make(root.BagContent,root.BagRules);
})(this,function(C,R){
  'use strict';
  const dateKey=(date=new Date())=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const dayNumber=key=>Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
  function fresh(day,rand=Math.random){
    return {v:1,number:String(Math.floor(rand()*10000)).padStart(4,'0'),first:day,days:[],arrivals:[],opens:0,seconds:0,
      starts:0,finishes:0,ads:{mystery:0,double:0,extra:0},sound:true,unlocked:1,best:{},daily:{},found:[],runs:{},active:'s1'};
  }
  function visit(s,day){
    s.opens++;if(!s.days.includes(day))s.days.push(day);
    if(!s.arrivals)s.arrivals=[s.first];
    if(!s.arrivals.includes(day))s.arrivals.push(day);
  }
  function newRun(level){
    return {levelId:level.id,date:level.date||'',extra:level.extra||0,placed:{...level.fixed},angles:{},started:false,mystery:null,end:null};
  }
  function levelOf(run){return run.levelId==='daily'?C.daily(run.date,run.extra):C.levels[run.levelId-1];}
  function keyOf(L){return L.id==='daily'?'d'+L.date+'-'+L.extra:'s'+L.id;}
  function enter(s,L,replay=false){
    const key=keyOf(L);s.active=key;
    if(replay||!s.runs[key])s.runs[key]=newRun(L);
    return s.runs[key];
  }
  function markStart(s,run){if(!run.started){run.started=true;s.starts++;}}
  function settle(s,L,run){
    if(run.end)return run.end;
    if(!R.complete(L,run.placed))return null;
    markStart(s,run);
    const result=R.evaluate(L,run.placed,run.mystery);
    const bestKey=L.id==='daily'?'d'+L.date:L.id;
    const best=s.best[bestKey]||{score:0,combo:0,stars:0};
    run.end={score:result.score,combo:result.combo,stars:result.stars,bonus:false,awarded:0};
    if(L.id==='daily'){
      if(!s.daily[L.date]){
        run.end.awarded=result.stars;
        s.daily[L.date]={stars:result.stars,extra:0};
      }
    }else s.unlocked=Math.max(s.unlocked,Math.min(C.levels.length,L.id+1));
    s.best[bestKey]={score:Math.max(best.score,result.score),combo:Math.max(best.combo,result.combo),stars:Math.max(best.stars,result.stars)};
    s.found=[...new Set([...s.found,...result.events.map(e=>e.id)])];s.finishes++;
    return run.end;
  }
  function reward(s,L,run,kind,rand=Math.random){
    if(kind==='mystery'&&!run.started&&!run.end&&!run.mystery){
      const loose=L.pieces.filter(it=>!run.placed[it.id]);
      const it=loose[Math.floor(rand()*loose.length)];if(!it)return;
      const names=C.items[it.type].mystery;
      run.mystery={id:it.id,name:names[Math.floor(rand()*names.length)]};
    }else if(kind==='double'&&run.end&&!run.end.bonus){
      run.end.bonus=true;
      const best=s.best[L.id==='daily'?'d'+L.date:L.id];
      best.score=Math.max(best.score,run.end.score*2);
    }else if(kind==='extra'&&L.id==='daily'&&run.end&&s.daily[L.date]){
      if(run.nextExtra)return enter(s,C.daily(L.date,run.nextExtra));
      run.nextExtra=++s.daily[L.date].extra;
      return enter(s,C.daily(L.date,run.nextExtra));
    }
    return run;
  }
  return {dateKey,dayNumber,fresh,visit,newRun,levelOf,keyOf,enter,markStart,settle,reward};
});
