const locations = {"prologue":{"city":"qingwan","pack":"manga","at":"opening","pages":13,"first":1},"office-report":{"city":"qingwan","pack":"office","at":"arrival","pages":2,"first":1},"office-1":{"city":"qingwan","pack":"office","at":"issue","pages":1,"first":3},"office-2":{"city":"qingwan","pack":"office","at":"issue","pages":1,"first":4},"office-3":{"city":"qingwan","pack":"office","at":"issue","pages":1,"first":5},"office-4":{"city":"qingwan","pack":"office","at":"issue","pages":1,"first":6},"suzhou-departure":{"city":"suzhou","pack":"suzhou-manga","at":"departure","pages":2,"first":1},"suzhou-office-5":{"city":"suzhou","pack":"suzhou-story","at":"issue","pages":1,"first":1},"suzhou-office-6":{"city":"suzhou","pack":"suzhou-story","at":"issue","pages":1,"first":2},"suzhou-office-7":{"city":"suzhou","pack":"suzhou-story","at":"issue","pages":1,"first":3},"suzhou-office-8":{"city":"suzhou","pack":"suzhou-story","at":"issue","pages":1,"first":4},"suzhou-finale":{"city":"suzhou","pack":"suzhou-story","at":"issue","pages":2,"first":1}};
const audio = {"music":{"memories":"memories.mp3","trouble":"trouble.mp3","qingwan":"home.mp3","market":"market.mp3","lighthouse":"lighthouse.mp3","night-market":"night-market.mp3","ferry":"ferry.mp3","home":"home.mp3","writing":"writing.mp3"},"effects":{"drop":"drop.wav","latch":"latch.wav","finish":"finish.wav","clear":"clear.wav","promotion":"promotion.wav","star-1":"star-1.wav","star-2":"star-2.wav","star-3":"star-3.wav","cook":"cook.wav","rotate":"rotate.wav","zip":"zip.wav","buzz":"buzz.wav","message":"message.wav","shutter":"shutter.wav","heartbeat":"heartbeat.wav","crowd":"crowd.wav","applause":"applause.wav","wind":"wind.wav","pen":"pen.wav"}};
                                                
                                               

                              
                             
                                         
                    
                   
                
                  
 
                                                                      
                                                                                                                          
export const mangaLocations                                                                =locations;
export function readManga(data        )            {
  const story = data              ;
  const format=mangaLocations[story?.id];
  if (!format || story.at!==format.at || !Array.isArray(story.pages) || story.pages.length!==format.pages)
    throw Error('漫画剧情或页数无效');
  const unit = (n        ) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
  for (const [i,page] of story.pages.entries()) {
    const file=story.id==='prologue'?'manga/p'+String(i+1).padStart(2,'0')+'.jpg':format.pack+'/'+story.id+'-'+(i+1)+'.jpg';
    if (story.id==='suzhou-departure' && page?.panels?.length!==[4,5][i]) throw Error('出发漫画分格数无效');
    if (page?.image !== file || !Object.hasOwn(audio.music,page.music) ||
        !Array.isArray(page.panels) || (!page.panels.length && !(story.pending && story.id!=='prologue'))) throw Error(story.id+' 第 '+(i+1)+' 页无效');
    for (const [j,p] of page.panels.entries()) {
      const r=p?.rect;
      if (!Array.isArray(r) || r.length!==4 || !r.every(unit) || !r[2] || !r[3] || r[0]+r[2]>1.00001 || r[1]+r[3]>1.00001 ||
          (p.polygon!==undefined && (!Array.isArray(p.polygon) || p.polygon.length<3 ||
            !p.polygon.every(pt=>Array.isArray(pt) && pt.length===2 && pt.every(unit)))) ||
          (p.opaque!==undefined && typeof p.opaque!=='boolean') ||
          (p.sound!==undefined && !Object.hasOwn(audio.effects,p.sound)) || (p.volume!==undefined && !unit(p.volume)))
        throw Error(story.id+' 第 '+(i+1)+' 页第 '+(j+1)+' 格无效');
    }
  }
  return story;
}

export const turnMs = 380;
export function createMangaPlayer(story           , output            , finish         , load                                          ,readThrough=false) {
  const cache = new Map                                   ();
  const read = story.pages.map(()=>0);
  let index=0, elapsed=0, turnAge=0, done=false, failed=false;
  let picture                            ;
  let from                                                                =null;

  function fetchPage(i       ) {
    let promise=cache.get(i);
    if (!promise) {
      promise=load(story.pages[i].image);
      cache.set(i,promise);
      void promise.catch(()=>{ if (cache.get(i)===promise) cache.delete(i); });
    }
    return promise;
  }
  function reveal() {
    const panel=story.pages[index].panels[read[index]++];
    if (panel.sound) output.sound(panel.sound,panel.volume);
  }
  function land() {
    from=null;
    output.music(story.pages[index].music);
    if (read[index]===0) reveal();
  }
  function open(i       ) {
    if (picture) from={index,revealed:read[index],picture};
    index=i; picture=undefined; elapsed=0; turnAge=0; failed=false;
    for (const key of cache.keys()) if (Math.abs(key-i)>1) cache.delete(key);
    void fetchPage(i).then(img=>{
      if (done || index!==i) return;
      picture=img;
      // Speculate only after the requested image is usable.
      if (i+1<story.pages.length) void fetchPage(i+1);
    },()=>{ if (!done && index===i) failed=true; });
  }
  function skip() {
    if (done) return;
    done=true; cache.clear(); from=null; picture=undefined; finish();
  }
  function next() {
    if (done) return;
    if (story.pending) {skip();return;}
    if (failed) { open(index); return; }
    if (!picture || from || !read[index]) return;
    if (read[index]<story.pages[index].panels.length) reveal();
    else if (index+1<story.pages.length) open(index+1);
    else skip();
  }
  function back() {
    if (done || index===0) return;
    if (from && !picture && from.index===index-1) {
      index=from.index; picture=from.picture; from=null;
      failed=false; elapsed=0; turnAge=0;
    } else if (!from || failed) open(index-1);
  }
  function tick(ms       ) {
    if (done) return;
    elapsed+=Math.max(0,ms);
    if (from && picture) {
      turnAge+=Math.max(0,ms);
      if (turnAge>=turnMs) land();
    } else if (picture && !read[index]) land();
  }
  if (!story.pending) open(0);
  return {kind:'manga'         ,story,next,back,skip:readThrough?next:skip,tick,readThrough,
    get index(){return index;}, get revealed(){return read[index];}, get elapsed(){return elapsed;},
    get picture(){return picture;}, get from(){return from;}, get turn(){return turnAge/turnMs;}, get failed(){return failed;}};
}
                                                               
