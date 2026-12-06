import { firstCity } from '../data/city-index.js';
import { issues, ranks } from './editorial.js';
                                                          

                                                           
                                                                                  
                                                                                     
                   
                                                                                               
                                                                 
                                                                      
                                                                                                       
 
export const profileKey='suitcase/story-profile/v3';
const stages             =['none','collect','writing','ready','published','promotion','stories'];
const strings=(v        )              =>Array.isArray(v) && v.every(x=>typeof x==='string');
export function openProfile(store      ) {
  const data        ={city:firstCity,returns:{},journey:null,inRoom:false,leftRoom:false,stage:'none',job:'intern-editor',
    issue:0,archive:[],selected:[],subject:false,unread:false,progress:'',introClosed:false,muted:false,seen:[],learned:[]};
  try {
    const raw=JSON.parse(store.get(profileKey) ?? 'null');
    if (raw && stages.includes(raw.stage) && Number.isInteger(raw.issue) && raw.issue>=0 && raw.issue<issues.length &&
        Array.isArray(raw.archive) && raw.archive.length<=issues.length && raw.archive.every((e        )=>e && typeof e.souvenir==='string' && strings(e.photos)) &&
        strings(raw.seen) && strings(raw.learned) && strings(raw.selected) && issues.some(i=>i.city===raw.city) && raw.returns && typeof raw.returns==='object' && Object.values(raw.returns).every(Number.isSafeInteger) && [null,'departure','arrival','train','map'].includes(raw.journey) && ranks.some(r=>r.id===raw.job)) Object.assign(data,raw);
  } catch { /* Start a new profile for unreadable storage. */ }
  function persist() { try { store.set(profileKey,JSON.stringify(data)); } catch { /* Keep live progress. */ } }
  function current() {return data.stage==='none'?Math.min(issues.length-1,data.archive.length):data.issue;}
  function observe(task           ) {
    const signature=[current(),task.cleared,Number(task.owned),...task.photos].join('/');
    if (signature===data.progress) return;
    if (task.cleared || task.owned || task.photos.length) data.unread=true;
    data.progress=signature; persist();
  }
  return {data,current,observe,
    enterRoom(run       ,task           ) {
      data.inRoom=true; data.returns[data.city]=run; data.journey=null;
      if (data.stage==='none' && data.archive.length<issues.length && task.issue===data.archive.length && task.finished) {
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
      data.archive.push({photos:[...data.selected],souvenir:task.section.souvenir});
      data.stage='published';data.unread=true;persist();
    },
    finishPrint(){
      if(data.stage!=='published') return;
      const rank=issues[data.issue].promotion;
      if(rank){data.job=rank;data.stage='promotion';} else data.stage='stories';
      persist();
    },
    finishPromotion(){if(data.stage==='promotion'){data.stage='stories';persist();}},
    finishStories(){if(data.stage==='stories'){data.stage='none';data.subject=false;data.selected=[];persist();}},
    remainingStories(){return [issues[data.issue].office,...issues[data.issue].home].filter((id)             =>!!id && !data.seen.includes(id));},
    readFile(){data.unread=false;persist();},
    closeIntro(){data.introClosed=true;persist();},
    toggleMute(){data.muted=!data.muted;persist();},
    watched(id       ){if(!data.seen.includes(id)){data.seen.push(id);if(id.startsWith('office-')) data.unread=true;persist();}},
    learn(step       ){if(!data.learned.includes(step)){data.learned.push(step);persist();}}
  };
}
                                                          
