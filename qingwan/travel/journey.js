                                                       
import { nextLevel } from '../core/game.js';
import { firstCity } from '../data/city-index.js';
                                                           
import { drawMap, mapLayout, mapTarget } from './map.js';
import { drawRide, rideScene, rideSkip } from './ride.js';
import { contains } from '../view/packing-layout.js';
import { hasTicket, railRoute } from './routes.js';

                 
                          
                                
                                       
                 
              
              
                   
 
export function createJourney(profile             ,hooks      ){
  let age=0,busy=false,message='';
  const data=profile.data;
  function map(){
    const play=hooks.play() ;
    play.app.album=true;
    const next=nextLevel(play.content.rules,play.app.game) ?? play.app.game.level;
    play.app.page=play.content.city.sections.findIndex(s=>s.levels.includes(next));
    profile.journey(data.city===railRoute.city?'map':null);
    play.pause(hooks.paused());hooks.refresh();
  }
  function resume(){
    age=0;
    switch(data.journey){
      case 'departure':
        if(data.seen.includes(railRoute.manga))profile.journey('arrival');
        else hooks.story(railRoute.manga,()=>{age=0;profile.journey('arrival');});
        break;
      case 'map':map();break;
      case 'train':case 'arrival':hooks.play() .pause(true);break;
      default:return false;
    }
    return true;
  }
  async function depart(local=false){
    if(busy || !data.inRoom || data.stage!=='none')return;
    const id=!local && hasTicket(data)?railRoute.city:firstCity;
    busy=true;message='正在准备行李…';
    try {
      if(hooks.play() .content.city.id!==id)await hooks.load(id);
    } catch {
      busy=false;message='行李还没备好，轻点重试';hooks.refresh();return;
    }
    busy=false;message='';
    profile.travel(id,id===railRoute.city?(data.seen.includes(railRoute.manga)?'train':'departure'):null);
    if(!resume())map();
    hooks.refresh();
  }
  function tick(ms       ){
    if(data.journey!=='arrival' && data.journey!=='train')return false;
    age+=Math.max(0,ms);
    if(age>=(data.journey==='arrival'?1900:2900))map();
    return true;
  }
  function onMap(){return data.city===railRoute.city && !data.inRoom && !!hooks.play()?.app.album;}
  function draw(c                         ,h       ){
    const p=hooks.play() ;
    if(data.journey==='arrival' || data.journey==='train')drawRide(c,h,p.content.pictures,data.journey,age);
    else if(onMap())drawMap(c,p);
    else return false;
    return true;
  }
  function target(x       ,y       ,h       ){
    if(busy)return 'travel-wait';
    if(data.journey==='train')return contains(rideSkip(h),{x,y})?'travel-skip':'travel-wait';
    if(data.journey==='arrival')return 'travel-wait';
    if(onMap())return 'travel-'+(mapTarget(hooks.play() ,{x,y}) ?? 'wait');
    return '';
  }
  function tap(key       ){
    const p=hooks.play() ;
    switch(key){
      case 'travel-skip':map();break;
      case 'travel-file':hooks.file();break;
      case 'travel-home':hooks.home();break;
      case 'travel-wait':break;
      default:{
        const id=key.slice('travel-'.length);
        p.select(id);
        if(p.app.game.level===id){
          p.app.album=false;profile.journey(null);p.pause(hooks.paused());
        }
      }
    }
    hooks.refresh();
  }
  function snapshot(h       ){
    if(data.journey==='arrival' || data.journey==='train')return {ride:rideScene(data.journey,age),rideAge:age,rideSkip:rideSkip(h)};
    if(onMap())return {cityMap:mapLayout(hooks.play() )};
    return {};
  }
  return {depart,resume,tick,draw,target,tap,snapshot,get status(){return message;},
    get riding(){return data.journey==='arrival' || data.journey==='train';}};
}
