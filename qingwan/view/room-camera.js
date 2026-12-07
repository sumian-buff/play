import { roomLayout } from '../core/room.js';
import { clamp } from './packing-layout.js';
                                                

export function roomCamera(){
  let center=roomLayout.startX,height=844,velocity=0;
  let flight                                         =null;
  const scale=()=>height/roomLayout.height;
  function bounded(x       ){
    const half=Math.min(roomLayout.width/2,195/scale());
    return clamp(x,half,roomLayout.width-half);
  }
  function project(r     )     {
    const k=scale();
    return {x:195+(r.x-center)*k,y:r.y*k,w:r.w*k,h:r.h*k};
  }
  function stop(){flight=null;velocity=0;}
  return {project,stop,get center(){return center;},
    resize(h       ){height=h;center=bounded(center);},
    reset(){stop();center=bounded(roomLayout.startX);},
    focus(x       ){velocity=0;flight={from:center,to:bounded(x),time:0};},
    pan(start       ,dx       ){flight=null;center=bounded(start-dx/scale());},
    coast(speed       ){velocity=clamp(-speed/scale(),-1.7,1.7);},
    tick(ms       ){
      if(flight){
        flight.time+=ms;
        center=bounded(flight.from+(flight.to-flight.from)*(1-(1-Math.min(1,flight.time/460))**3));
        if(flight.time>=460)flight=null;
        return true;
      }
      if(Math.abs(velocity)<.012)return false;
      const damping=Math.exp(-ms/140),next=center+velocity*140*(1-damping);
      center=bounded(next);velocity=center===next?velocity*damping:0;return true;
    }
  };
}

