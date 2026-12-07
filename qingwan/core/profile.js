import { firstCity } from '../data/city-index.js';
                                                     
import { issues, ranks } from './editorial.js';
                                                          

import { readRoom, growFromGame, bringGifts, roomCities } from './room.js';
                                           
import { citySave } from './save.js';
                                       

                                                           
                                                                                  
                                                                                               
                   
                 
                                                                                               
                                                                 
                                                                      
                                                                                                       
 
export const profileKey='suitcase/story-profile/v3';
const stages             =['none','collect','writing','ready','published','pinning','promotion','stories'];
const strings=(v        )              =>Array.isArray(v) && v.every(x=>typeof x==='string');
export function openProfile(store      ) {
  const data        ={room:readRoom(null,[]),city:firstCity,returns:{},journey:null,inRoom:false,leftRoom:false,stage:'none',job:'intern-editor',
    issue:0,archive:[],selected:[],subject:false,unread:false,progress:'',introClosed:false,muted:false,seen:[],learned:[]};
  try {
    const saved=JSON.parse(store.get(profileKey) ?? 'null');
    const raw=saved && {...data,...saved};
    if (raw && stages.includes(raw.stage) && Number.isInteger(raw.issue) && raw.issue>=0 && raw.issue<issues.length &&
        Array.isArray(raw.archive) && raw.archive.length<=issues.length && raw.archive.every((e        )=>e && typeof e.souvenir==='string' && strings(e.photos)) &&
        strings(raw.seen) && strings(raw.learned) && strings(raw.selected) && issues.some(i=>i.city===raw.city) && raw.returns && typeof raw.returns==='object' && Object.values(raw.returns).every(Number.isSafeInteger) && [null,'departure','arrival','train','map'].includes(raw.journey) && ranks.some(r=>r.id===raw.job)){
      const room=readRoom(saved.room,raw.archive,['published','pinning'].includes(raw.stage));
      Object.assign(data,raw,{room});
    }
    if(saved && !saved.room?.cleared){
      for(const city of roomCities){
        const old=citySave(store,city.id).restored;
        if(old){growFromGame(data.room,old);bringGifts(data.room,old,data.job);}
      }
    }
  } catch { /* Start a new profile for unreadable storage. */ }
  function persist() { try { store.set(profileKey,JSON.stringify(data)); } catch { /* Keep live progress. */ } }
  function current() {return data.stage==='none'?Math.min(issues.length-1,data.archive.length):data.issue;}
  function catchUp(){
    return issues.slice(4,Math.min(6,data.archive.length)).flatMap(issue=>
      issue.office && !data.seen.includes(issue.office)?[issue.office]:[]);
  }
  function observe(task           ) {
    const signature=[current(),task.cleared,Number(task.owned),...task.photos].join('/');
    if (signature===data.progress) return;
    if (task.cleared || task.owned || task.photos.length) data.unread=true;
    data.progress=signature; persist();
  }
  return {data,current,observe,persist,
    updateGarden(game     ,sections           ){if(growFromGame(data.room,game,sections))persist();},
    unpackRoom(game     ,sections           ){
      const grew=growFromGame(data.room,game,sections),arrived=bringGifts(data.room,game,data.job);
      if(grew || arrived)persist();
    },
    enterRoom(run       ,task           ) {
      data.inRoom=true; data.returns[data.city]=run; data.journey=null;
      if (data.stage==='none' && data.archive.length<issues.length && task.issue===data.archive.length && task.available && task.finished && !task.missingPhotoLevel && !catchUp().length) {
        data.issue=data.archive.length; data.stage='collect'; data.subject=false; data.selected=[]; data.unread=true;
      }
      persist();
    },
    travel(city       ,journey                   ){
      data.city=city; data.journey=journey; data.inRoom=false; data.leftRoom=true; persist();
    },
    journey(step                   ){data.journey=step;persist();},
    leaveRoom(){if (data.stage!=='none') return false; data.inRoom=false; data.leftRoom=true; persist();return true;},
    clip(id       ,destination                     ,task           ) {
      if (data.stage!=='collect' || !task.available || task.issue!==data.issue) return false;
      if (!data.subject && task.owned && id===task.section.souvenir && destination==='manuscript') data.subject=true;
      else if (data.subject && destination===task.destination && task.photos.includes(id) && !data.selected.includes(id)) data.selected.push(id);
      else return false;
      if (data.subject && data.selected.length===task.needed) data.stage='writing';
      persist();return true;
    },
    written(){if(data.stage==='writing'){data.stage='ready'; persist();}},
    submit(task           ){
      if(data.stage!=='ready' || data.issue!==data.archive.length || !task.available || task.issue!==data.issue) return;
      const {requiredPhoto,archivePhoto}=issues[data.issue];
      if(requiredPhoto && (!task.finished || !data.subject || task.missingPhotoLevel || !task.photos.includes(requiredPhoto) || !data.selected.includes(requiredPhoto) || catchUp().length))return;
      const photos=archivePhoto && requiredPhoto?[archivePhoto,requiredPhoto]:[...data.selected];
      data.archive.push({photos,souvenir:task.section.souvenir});
      data.stage='published';data.unread=true;persist();
    },
    startPin(){if(data.stage==='published'){data.stage='pinning';persist();}},
    finishPrint(){
      if(data.stage!=='published' && data.stage!=='pinning') return;
      const rank=issues[data.issue].promotion;
      if(rank){data.job=rank;data.stage='promotion';} else data.stage='stories';
      persist();
    },
    finishPromotion(){if(data.stage==='promotion'){data.stage='stories';persist();}},
    finishStories(){if(data.stage==='stories'){data.stage='none';data.subject=false;data.selected=[];persist();}},
    catchUp,
    retake(level       ){
      if(!issues[current()].requiredPhoto || !level || !['none','collect','ready','writing'].includes(data.stage))return false;
      data.stage='none';data.subject=false;data.selected=[];
      data.city='suzhou';data.journey=null;data.inRoom=false;data.leftRoom=true;persist();return true;
    },
    remainingStories(){return [...new Set([...catchUp(),issues[data.issue].office,...issues[data.issue].home])].filter((id)             =>!!id && !data.seen.includes(id));},
    readFile(){data.unread=false;persist();},
    closeIntro(){data.introClosed=true;persist();},
    toggleMute(){data.muted=!data.muted;persist();},
    watched(id       ){if(!data.seen.includes(id)){data.seen.push(id);if(id.startsWith('office-')) data.unread=true;persist();}},
    learn(step       ){if(!data.learned.includes(step)){data.learned.push(step);persist();}}
  };
}
                                                          
