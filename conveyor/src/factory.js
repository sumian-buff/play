'use strict';

const Factory = (() => {
  const R = typeof require === 'function' ? require('./rules') : Rules;
  const T = typeof require === 'function' ? require('./track') : Track;
  function line(route) {
    return {track:T.build(route),parcels:[],nextIn:0,travel:0,sequence:0,recent:[],previous:[]};
  }
  function checkpoint(belt) {
    return {
      route: belt.track.marks.map(mark => mark.cell),
      nextIn: belt.nextIn,
      travel: belt.travel,
      sequence: belt.sequence,
      parcels: belt.parcels,
      previous: belt.previous.map(run => ({
        route: run.track.marks.map(mark => mark.cell),
        parcels: run.parcels,
        layout: run.layout
      }))
    };
  }
  function resume(route, saved) {
    const belt = line(route);
    if (!Array.isArray(saved?.route) || saved.route.join() !== route.join() ||
        !Array.isArray(saved.parcels) || !Array.isArray(saved.previous) || !Number.isFinite(saved.nextIn)) return belt;
    belt.nextIn = saved.nextIn;
    belt.travel = saved.travel;
    belt.sequence = saved.sequence;
    belt.parcels = saved.parcels;
    belt.previous = saved.previous.map(run => ({...run, track: T.build(run.route)}));
    return belt;
  }
  // Finish work already in flight, even if the owner draws several new routes in succession.
  function reroute(belt,old,route) {
    const next=line(route);
    next.nextIn=belt.nextIn;next.sequence=belt.sequence;next.recent=belt.recent;
    next.previous=belt.previous.slice();
    if(belt.parcels.length)next.previous.push({track:belt.track,parcels:belt.parcels,layout:{
      machines:old.machines,levels:old.levels,shops:old.shops
    }});
    return next;
  }
  function moveParcels(run,layout,elapsed,dt,end,speed,sales,event) {
    for(const parcel of run.parcels) {
      parcel.d+=R.config.beltSpeed*elapsed;parcel.pop=Math.max(0,parcel.pop-dt);
      while(parcel.marker<run.track.marks.length && parcel.d>=run.track.marks[parcel.marker].d) {
        const {cell}=run.track.marks[parcel.marker++],before=parcel.item;
        parcel.item=R.atCell(layout,before,cell);
        if(parcel.item!==before) {parcel.pop=0.36;event('process',{cell,item:parcel.item,before});}
      }
      if(parcel.d>=run.track.length) sales.push({time:end-(parcel.d-run.track.length)/speed,item:parcel.item});
    }
    run.parcels=run.parcels.filter(p=>p.d<run.track.length);
  }
  function segment(s,belt,dt,event) {
    const speed=s.fair ? R.config.fairSpeed : 1,elapsed=dt*speed;
    belt.travel+=elapsed*R.config.beltSpeed;belt.nextIn-=elapsed;
    while(belt.nextIn<=0) {
      belt.parcels.push({id:++belt.sequence,d:-(elapsed+belt.nextIn)*R.config.beltSpeed,marker:0,item:R.raw(),pop:0});
      belt.nextIn+=R.interval(s.level);
    }
    const sales=[];
    for(const run of [...belt.previous,belt])
      moveParcels(run,run.layout||s,elapsed,dt,s.seconds+dt,R.config.beltSpeed*speed,sales,event);
    belt.previous=belt.previous.filter(run=>run.parcels.length);
    let next=s;
    for(const {time,item} of sales.sort((a,b)=>a.time-b.time)) {
      const q=R.quote(next,item),after=R.deliver(next,item),amount=after.coins-next.coins;
      belt.recent=belt.recent.filter(sale=>time-sale.time<1-1e-8);
      belt.recent.push({time,amount});
      next={...after,peak:Math.max(after.peak,belt.recent.reduce((sum,sale)=>sum+sale.amount,0))};
      event('sale',{item,lead:q.lead,amount,lights:R.lights(next),fair:s.fair});
    }
    return next;
  }
  function advance(s,belt,dt,event=()=>{}) {
    let next=s;
    while (dt>1e-8) {
      const step=Math.min(dt,next.fair?.left ?? dt);
      if (next.route.length) next=segment(next,belt,step,event);
      next=R.elapseFair({...next,seconds:next.seconds+step},step);
      dt-=step;
    }
    return next;
  }
  return {line,reroute,advance,checkpoint,resume};
})();
if (typeof module!=='undefined') module.exports=Factory;
