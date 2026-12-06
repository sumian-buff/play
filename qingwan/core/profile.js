const jobs = [{"id":"intern-editor","name":"实习编辑","hourlyWage":10},{"id":"editor","name":"编辑","hourlyWage":15}];

                                                           
                                                                                  
                                                                                 
const stages             =['none','collect','writing','ready','published','promoted'];
                   
                                                                                   
                                                                                                      
const key='suitcase/story-profile/v1';
export function openProfile(store      , hasOldBox        ) {
  const data        ={muted:false,seen:[],learned:[],legacy:hasOldBox,
    inRoom:false,leftRoom:false,returnRun:0,stage:'none',job:'intern-editor',selected:[],extras:[]};
  try {
    const raw=JSON.parse(store.get(key) ?? 'null');
    if (raw && typeof raw==='object') {
      data.inRoom=raw.inRoom===true; data.leftRoom=raw.leftRoom===true;
      if (Number.isSafeInteger(raw.returnRun)) data.returnRun=raw.returnRun;
      if (stages.includes(raw.stage)) data.stage=raw.stage;
      data.job=jobs.some(job=>job.id===raw.job) ? raw.job : data.stage==='promoted'?'editor':'intern-editor';
      const ids=(value        )          => Array.isArray(value) ? [...new Set(value.filter((v)             => typeof v==='string'))] : [];
      data.selected=ids(raw.selected).slice(0,3); data.extras=ids(raw.extras).slice(0,4);
      data.muted=raw.muted===true; data.legacy=raw.legacy===true;
      if (Array.isArray(raw.seen)) data.seen=raw.seen.filter((v        ) => typeof v==='string');
      if (Array.isArray(raw.learned)) data.learned=raw.learned.filter((v       ) => ['cook','pack','rotate','hold','photo'].includes(v));
    }
  } catch { /* The current session can still keep progress. */ }
  function persist() {
    try { store.set(key,JSON.stringify(data)); } catch { /* Storage may be unavailable. */ }
  }
  persist();
  return {data,
    enterRoom(run       ,finished        ) {
      data.inRoom=true; data.returnRun=run;
      if (finished && data.stage==='none') data.stage='collect';
      persist();
    },
    leaveRoom(){data.inRoom=false; data.leftRoom=true; persist();},
    clip(id       ,kind                   ,owned                  ) {
      if (!owned.includes(id) || (data.stage!=='collect' && !(data.stage==='ready' && kind==='souvenir'))) return false;
      const list=kind==='photo'?data.selected:data.extras;
      if (list.includes(id) || list.length>=(kind==='photo'?3:4)) return false;
      list.push(id);
      if (kind==='photo' && list.length===3) data.stage='writing';
      persist(); return true;
    },
    advance(stage                              ) {
      if (data.stage!==stage) return;
      if (stage==='writing') data.stage='ready';
      if (stage==='ready') data.stage='published';
      if (stage==='published') {data.stage='promoted'; data.job='editor';}
      persist();
    },
    toggleMute(){ data.muted=!data.muted; persist(); },
    watched(id       ){ if (!data.seen.includes(id)) { data.seen.push(id); persist(); } },
    learn(step       ){ if (!data.learned.includes(step)) { data.learned.push(step); persist(); } }
  };
}
                                                          
