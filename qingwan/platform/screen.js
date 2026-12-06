import { startEntrance } from '../travel/entrance.js';
                                                     
import { firstCity, readCity } from '../data/city-index.js';
import { loadPacking } from '../data/packing-level.js';
                                                               
const audioFiles = {"music":{"memories":"memories.mp3","trouble":"trouble.mp3","qingwan":"home.mp3","market":"market.mp3","lighthouse":"lighthouse.mp3","night-market":"night-market.mp3","ferry":"ferry.mp3","home":"home.mp3","writing":"writing.mp3"},"effects":{"drop":"drop.wav","latch":"latch.wav","finish":"finish.wav","clear":"clear.wav","star-1":"star-1.wav","star-2":"star-2.wav","star-3":"star-3.wav","cook":"cook.wav","rotate":"rotate.wav","zip":"zip.wav","buzz":"buzz.wav","message":"message.wav","shutter":"shutter.wav","heartbeat":"heartbeat.wav","crowd":"crowd.wav","applause":"applause.wav","wind":"wind.wav","pen":"pen.wav"}};
import { prepareSave, restoreSave } from '../core/save.js';
                                             
import { openProfile } from '../core/profile.js';
import { nextLevel } from '../core/game.js';
import { dueStories, stories } from '../story/catalog.js';
import { createPlayer } from '../story/player.js';
                                                              
import { createMangaPlayer } from '../story/manga.js';
                                                     
import { createRoom } from '../view/home.js';
                                                       
                                                      
import { drawStory } from '../view/story-draw.js';
import { drawManga, mangaControls, pagePaper } from '../view/manga.js';
import { drawSpeaker, skipRect, speakerRect } from '../view/story-art.js';
import { draw, caseRect } from '../view/suitcase.js';
import { drawMusicCredits, drawMusicTag, musicTagRect } from '../view/music-credits.js';
import { drawPacking } from '../view/packing-draw.js';
import { createPlay } from '../view/packing-play.js';
                                                                  
import { contains, grip, lift, orientation, shape } from '../view/packing-layout.js';

                           
                                               
                                                                      
 
                                                                                                                      
                                      
                                                                                                          
                                                                         
                                                                                                         
 
function transform(v          ) {
  const r = v.safe ?? {left:0,top:0,right:v.width,bottom:v.height};
  const scale = Math.min((r.right-r.left)/390,(r.bottom-r.top)/660);
  const height = Math.min(880,(r.bottom-r.top)/scale);
  return {scale,height,left:r.left+(r.right-r.left-390*scale)/2,top:r.top+(r.bottom-r.top-height*scale)/2};
}
                                                                                                                              
export function mount(canvas         , host      , announce                               ) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('画布无法打开');
  let state          = { phase:'station' }, play                     = null, hidden = false;
  let creditsOpen=false;
  let active                = null, lastGame              = null, lastScroll = -1, lastEffect = false;
  let lastHint                = null, lastClock = '';
  let view = host.size(), area = transform(view);
  const caseImages = new Map                                   ();
  let titleArt                                                             ;
  let titleBg                               ;
  let titleTime = 0;
  function caseImage(path       ) {
    if (path!=='shared/case.png' && path!=='shared/lid.png') return host.image(path);
    const loaded = caseImages.get(path);
    if (loaded) return loaded;
    const pending = host.image(path).catch(error => {caseImages.delete(path); throw error;});
    caseImages.set(path,pending);
    return pending;
  }
  const prefix='suitcase/'+firstCity+'/';
  const slots                          =[null,null];
  try { slots[0]=host.get(prefix+0); slots[1]=host.get(prefix+1); } catch { /* Volatile storage. */ }
  const restored=restoreSave(slots), profile=openProfile(host,!!restored), {audio}=host;
  audio.mute(profile.data.muted);
  audio.music('home');
  async function loadAudio(pack          ) {
    try {
      await host.download(pack);
      const tracks=await host.json(pack+'/music.json')            ;
      const names=pack==='audio'?[...tracks,...Object.values(audioFiles.effects)]:tracks;
      const prepare=host.prepareAudio;
      if (prepare) {
        const results=await Promise.allSettled(names.map(name=>prepare(pack+'/'+name)));
        audio.library(pack,names.filter((_,i)=>results[i].status==='fulfilled'));
      } else audio.library(pack,names);
    } catch { /* Optional sound stays silent when its package is unavailable. */ }
  }
  let player                        =null, lastTime=host.now();
  let mangaPackage                        ;
  function mangaImage(file       ) {
    mangaPackage ??= host.download('manga').catch(error=>{ mangaPackage=undefined; throw error; });
    return mangaPackage.then(()=>host.image(file));
  }
  function sceneArea() {
    if (player?.kind!=='manga') return transform(view);
    const safe=view.safe ?? {left:0,top:0,right:view.width,bottom:view.height};
    const scale=(safe.right-safe.left)/390;
    return {left:safe.left,top:safe.top,scale,height:(safe.bottom-safe.top)/scale};
  }
  function controls() {
    return player?.kind==='manga' ? mangaControls(area.height) : {skip:skipRect,speaker:speakerRect(area.scale)};
  }
  // Full-size illustrations can be large on a phone. Keep the current shot and its neighbour.
  const images=new Map                                     ();
  let lastShot                            =null;
  function storyPicture(film       ) {
    const shot=film.story.shots[film.index];
    if (shot!==lastShot) {
      lastShot=shot;
      const files=[shot.background,film.story.shots[film.index+1]?.background];
      for (const key of images.keys()) if (!files.includes(key)) images.delete(key);
      for (const file of files) {
        if (!file || images.has(file)) continue;
        const entry                             ={}; images.set(file,entry);
        void host.image('cities/'+firstCity+'/'+file).then(img => {entry.picture=img;},() => {});
      }
    }
    return shot.background ? images.get(shot.background)?.picture : undefined;
  }
  function sceneMusic() {
    if (!player && play) audio.music(profile.data.inRoom ?
      (['collect','writing','ready'].includes(profile.data.stage)?'writing':'home') : play.level().art         );
  }
  const room=createRoom(profile,()=>play .app.game,audio.sound,()=>{
    const p=play , next=nextLevel(p.content.rules,p.app.game);
    profile.leaveRoom();
    p.app.album=true; p.app.page=p.content.city.sections.findIndex(s=>s.levels.includes(next ?? p.app.game.level));
    p.pause(hidden);sceneMusic(); announce?.(visibleState());
  },id=>startStories(stories.filter(s=>s.id===id)),()=>startStories(stories.filter(s=>s.at==='promotion')));
  function showRoom() {
    const p=play , game=p.app.game;
    profile.enterRoom(game.phase==='sealed'?game.run:profile.data.returnRun,!!game.cleared['ferry-5']);
    room.reset();p.pause(true);sceneMusic();announce?.(visibleState());
  }
  const visibleState=()             => player ? {phase:'story',id:player.story.id,shot:player.index+1,
    panel:player.kind==='manga'?player.revealed:undefined} : play && profile.data.inRoom ? {phase:'home'} : {...state,creditsOpen};
  function paint() {
    const {width,height,ratio} = view;
    const w = Math.round(width*ratio), h = Math.round(height*ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx .save(); ctx .scale(ratio,ratio);
    ctx .fillStyle=player?.kind==='manga'?pagePaper:player?'#19292c':'#554839'; ctx .fillRect(0,0,width,height);
    ctx .translate(area.left,area.top); ctx .scale(area.scale,area.scale);
    ctx .beginPath(); ctx .rect(0,0,390,area.height); ctx .clip();
    if (player?.kind==='manga') drawManga(ctx ,area.height,player);
    else if (player) drawStory(ctx ,area.height,player,storyPicture(player));
    else if (play && profile.data.inRoom) room.draw(ctx ,area.height,play.content.pictures);
    else if (state.phase==='city' && play) drawPacking(ctx ,play);
    else {
      draw(ctx ,area.height,state,titleArt?.[0],titleArt?.[1],titleBg,titleTime);
      if (state.phase==='station') drawMusicTag(ctx ,area.height);
    }
    drawSpeaker(ctx ,controls().speaker,profile.data.muted);
    if (creditsOpen) drawMusicCredits(ctx ,area.height);
    ctx .restore();
  }
  function startStories(queue               , after          ) {
    if (!play || !queue.length) return;
    play.pause(true); active=null;
    let cursor=0;
    function begin() {
      const script=queue[cursor];
      const output            ={music:audio.music,sound(name,volume) {
        audio.sound(name,volume);
        if (name==='buzz' && !profile.data.muted) host.vibrate();
      }};
      function finished() {
        profile.watched(script.id); cursor++;
        if (cursor<queue.length) { begin(); return; }
        player=null; area=sceneArea(); images.clear(); lastShot=null; after?.(); play .pause(hidden || profile.data.inRoom); sceneMusic(); announce?.(visibleState()); paint();
      }
      player='pages' in script ? createMangaPlayer(script,output,finished,mangaImage) : createPlayer(script,output,finished);
      area=sceneArea();
      lastTime=host.now(); announce?.(visibleState()); paint();
    }
    begin();
  }
  function due() {
    return play ? dueStories(profile.data.seen,play.content.city.levels,play.app.game.cleared,profile.data.legacy) : [];
  }
  function milestone() {
    if (!play || player || profile.data.inRoom || !play.app.stamped ||
        !play.content.city.sections.some(s=>s.levels.at(-1)===play .app.game.level) ||
        profile.data.returnRun===play.app.game.run) return false;
    const queue=due();
    if (queue.length) startStories(queue,showRoom); else {showRoom();paint();}
    return true;
  }
  let frameGeneration = 0;
  function schedule() {
    const generation = frameGeneration;
    host.frame(() => { if (generation === frameGeneration) frame(); });
  }
  function frame() {
    if (hidden) return;
    const time=host.now(), delta=time-lastTime; lastTime=time; audio.tick(delta);
    if (!play) {
      if (state.phase!=='city') { titleTime+=Math.min(100,Math.max(0,delta)); paint(); }
      schedule(); return;
    }
    if (player) {
      const before=player.index, revealed=player.kind==='manga'?player.revealed:0;
      player.tick(delta);
      if (player && (player.index!==before || (player.kind==='manga' && revealed!==player.revealed))) announce?.(visibleState());
      paint(); schedule(); return;
    }
    if (profile.data.inRoom) {
      if (room.tick(delta)) {sceneMusic();paint();}
      schedule();return;
    }
    play.tick();
    if (play.app.closed!==null && play.app.time-play.app.closed>=2600 && milestone()) { schedule(); return; }
    const a = play.app;
    const face = play.clock(), clock = face.phase + face.second;
    const effect = Boolean(play.lesson() || a.gesture || a.cooked || a.landing || a.glide || a.speed || a.note || a.ad || a.zipBack ||
      (a.game.phase==='packing' && face.phase==='urgent') ||
      (a.closed !== null && a.time-a.closed<1850) || (a.strapped !== null && a.time-a.strapped<350));
    if (effect || lastEffect || a.game!==lastGame || a.scroll!==lastScroll || a.hint!==lastHint || clock!==lastClock) paint();
    lastGame = a.game; lastScroll = a.scroll; lastEffect = effect; lastHint = a.hint; lastClock = clock;
    schedule();
  }
  const enter = startEntrance(async id => {
    await host.download(id);
    const city = readCity(await host.json('cities/'+id+'/city.json'),id);
    await Promise.all(['home',...city.sections.filter(s=>s.art!=='market').map(s=>s.art)].map(name=>host.download(name)));
    const content=await loadPacking(city,{json:host.json,image:caseImage});
    play = createPlay(content,{...host, profile, home:showRoom, sound:audio.sound, save(game) {
      const update = prepareSave(slots,game);
      if (update) {
        slots[update.index] = update.value;
        try { host.set(prefix+update.index,update.value); } catch { /* Keep the live session playable. */ }
      }
    }},host.now,restored);
    play.app.height = area.height; play.app.scale = area.scale;
    if (hidden) play.pause(true);
    return city;
  }, next => {
    state=next;
    if (next.phase==='city') {
      void loadAudio('music'); void loadAudio('music2');
      const queue=due();
      if (queue.length) startStories(queue,queue.some(s=>typeof s.at==='number')?showRoom:undefined);
      else if (profile.data.inRoom || play .app.game.phase==='home') showRoom();
      else if (!milestone()) sceneMusic();
      lastTime=host.now();
    }
    paint(); announce?.(visibleState());
  });
  // Keep one owner from press to release, even when a timed shot ends under a held finger.
  let owner=''; let pressed                        =null, shot=-1, startX=0, startY=0;
  function target(x       ,y       ) {
    const pos={x,y};
    if (creditsOpen) return 'close-credits';
    if (state.phase==='station' && contains(musicTagRect(area.height),pos)) return 'open-credits';
    if (contains(controls().speaker,pos)) return 'speaker';
    if (player) return contains(controls().skip,pos)?'skip':'film';
    if (state.phase!=='city') return contains(caseRect(area.height),pos)?'case':'outside';
    if (profile.data.inRoom) return 'room';
    return 'packing';
  }
  function touch(kind      ,id       ,x       ,y       ) {
    const px=(x-area.left)/area.scale, py=(y-area.top)/area.scale;
    if (kind==='down') {
      if (active!==null || hidden) return;
      active=id; owner=target(px,py); pressed=player; shot=player?.index ?? -1;
      startX=px; startY=py;
      if (owner==='packing' && milestone()) return;
    }
    if (id!==active) return;
    if (kind==='up') audio.unlock();
    if (kind==='up' || kind==='cancel') active=null;
    if (owner==='room' && !player) { room.input(kind,{x:px,y:py},area.height); sceneMusic();paint();return; }
    if (owner==='packing' && !player) {
      play?.input(kind,px,py);
      if (play?.app.game.phase==='home' && !profile.data.inRoom) showRoom();
      sceneMusic();paint();return;
    }
    if (kind==='up' && owner==='film' && player?.kind==='manga' && player===pressed && player.index===shot) {
      const dx=px-startX, dy=py-startY;
      if (dx < -42 && -dx>Math.abs(dy)*1.35) player.back();
      else if (Math.hypot(dx,dy)<18 && target(px,py)==='film') {
        if (startX<34) player.back(); else player.next();
      }
      paint(); announce?.(visibleState()); return;
    }
    if (kind!=='up' || target(px,py)!==owner) return;
    switch (owner) {
      case 'open-credits': creditsOpen=true; break;
      case 'close-credits': creditsOpen=false; break;
      case 'speaker': profile.toggleMute(); audio.mute(profile.data.muted); break;
      case 'case': void enter(); break;
      case 'skip': if (player===pressed) player?.skip(); break;
      case 'film': if (player===pressed && player?.index===shot) player.next(); break;
    }
    paint(); announce?.(visibleState());
  }
  function activate() {
    if (hidden) return;
    audio.unlock();
    if (creditsOpen) { creditsOpen=false; paint(); announce?.(visibleState()); }
    else if (player) { player.next(); paint(); announce?.(visibleState()); } else void enter();
  }
  function resize() {
    active = null; room.input('cancel',{x:0,y:0},area.height); play?.input('cancel',0,0);
    view = host.size(); area = sceneArea();
    if (play) { const normal=transform(view); play.app.height = normal.height; play.app.scale = normal.scale; }
    paint();
  }
  function visibility(hide         ) {
    if (hidden === hide) return;
    frameGeneration++;
    hidden = hide; active = null; lastTime=host.now(); audio.visibility(hide); room.input('cancel',{x:0,y:0},area.height); play?.pause(hide || !!player || profile.data.inRoom);
    if (!hide) { paint(); schedule(); }
  }
  // The replay observes the normal game. All points are in the shared 390-unit layout.
  function snapshot() {
    const base={...visibleState(),area,muted:profile.data.muted,speaker:controls().speaker,case:caseRect(area.height),
      titleReady:!!titleArt,musicTag:musicTagRect(area.height)};
    if (player?.kind==='manga') return {...base,story:player.story.id,shot:player.index+1,elapsed:player.elapsed,
      page:player.index+1,panels:player.story.pages[player.index].panels.length,revealed:player.revealed,
      pageReady:!!player.picture,turning:!!player.from,failed:player.failed,skip:controls().skip};
    if (player) return {...base,story:player.story.id,shot:player.index+1,elapsed:player.elapsed,
      phone:player.story.shots[player.index].phone?.page,skip:skipRect};
    if (!play) return base;
    const {app, content} = play, u = play.ui();
    const level = play.level();
    if (profile.data.inRoom) return {...base,level:level.id,room:room.layout(area.height),stage:profile.data.stage,
      photos:app.game.photos ?? [],selected:profile.data.selected,extras:profile.data.extras,job:profile.data.job,claimedUnique:app.game.claimedUnique};
    const goals = level.finish.map(goal => {
      const a = grip(shape(content.masks[goal.type],goal.turn));
      return {...goal, touch:{x:u.board.x+(goal.x+a.x)*u.board.cell,y:u.board.y+(goal.y+a.y)*u.board.cell+lift}};
    });
    return { ...base, tutorial:play.lesson(), album:app.album,page:app.page, ui:u, goals, level:level.id, scrolling:app.speed!==0, cleared:app.game.cleared,
      ending:play.ending(), claimedUnique:app.game.claimedUnique, pieces:app.game.pieces.map(p => ({
      id:p.id,type:p.type,place:p.place,pose:p.pose,paper:p.paper,turn:orientation(p)
    })), gesture:app.gesture?.mode, held:app.gesture?.id, preview:app.preview, received:app.received,
      cooked:app.cooked && {id:app.cooked.id,age:app.time-app.cooked.at}, strapped:app.strapped!==null,
      strapAge:app.strapped===null ? null : app.time-app.strapped, closeAge:app.closed===null ? null : app.time-app.closed,
      stamped:app.stamped, zip:play.zipProgress(), lid:play.lidProgress(), clock:play.clock(), offered:app.offered, ad:app.ad,
      stars:app.game.lastCompletedBox?.stars, gamePhase:app.game.phase };
  }
  paint();
  void Promise.all([caseImage('shared/case.png'),caseImage('shared/lid.png')]).then(images => {
    titleArt=images;
    if (!hidden && state.phase!=='city') paint();
  },() => {});
  void caseImage('shared/title-bg.jpg').then(image => {
    titleBg=image;
    if (!hidden && state.phase!=='city') paint();
  },() => {});
  void loadAudio('audio');
  schedule();
  return { activate,touch,resize,visibility,snapshot };
}
