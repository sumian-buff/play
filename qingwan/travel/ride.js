                                                         
import { label, paper } from '../view/story-art.js';
import { art } from '../view/publication.js';
import { railRoute } from './routes.js';

export const rideSkip=(height       )=>({x:280,y:height-72,w:88,h:44});
export function rideScene(step                  ,age       ){
  return step==='arrival'?'arrival':age<1400?'station':'window';
}
export function drawRide(c                         ,h       ,p         ,step                  ,age       ){
  const scene=rideScene(step,age);
  const window=scene==='window',key=window?railRoute.window:railRoute.station;
  const drift=window?Math.min(age/100,28):0;
  art(c,p,key,{x:-drift,y:0,w:418,h},true);
  if(step==='train'){
    paper(c,rideSkip(h),'跳过 ›');return;
  }
  const ease=1-(1-Math.min(1,age/580))**3;
  c.save();c.translate(195,h*.48+(1-ease)*28);
  c.globalAlpha=.2+.8*ease;c.scale(.83+.17*ease,.83+.17*ease);
  c.shadowColor='#4c4536';c.shadowBlur=7;c.shadowOffsetY=2;
  label(c,railRoute.arrival,0,0,38,'#fff0ca','center',true);c.restore();
}
