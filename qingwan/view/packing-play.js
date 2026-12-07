const copy = {"lessons":{"cook":"按住米饭，拖到海苔上做饭团","pack":"把饭团拖进箱子","rotate":"点一下物件，转 90 度","hold":"按住袋中物件，看真实大小","photo":"按住相机，拖到灯塔上"},"shoot":"用相机拍下","empty":"相纸用完了","packCamera":"相机要装进箱子","home":"回小屋","carryHome":"提箱回小屋","shortSection":{"market":"早市","lighthouse":"灯塔","night-market":"夜市","ferry":"渡轮"},"choose":"选关","clear":"封箱！","skipClear":"轻点收好","record":"新纪录","next":"下一关 ›","replay":"重玩"};
import { act, nextLevel, startGame } from '../core/game.js';
import { interlocks } from '../core/box.js';
                                            
import { recordNote } from '../core/notes.js';
                                                            
import { conflicts, inside, nearestFit, turnedPose } from '../core/geometry.js';
                                                       
                                                            
import { canPost, canSplit, recipeFor, spaceFor } from '../core/packing.js';
                                                                       
import { clamp, contains, grip, hit, lift, orientation, packingLayout, shape } from './packing-layout.js';
import { atAnswer, freePairHint, nextHint } from './packing-hints.js';

                                                      
                                                
                                                       
import { currentLesson } from './tutorial.js';
                                                        
                        
               
                                            
                  
                         
                             
 
                                                                          
                                 
                                                                               
                                                                                                                 
               
                       
 
                   
                                                                                       
                                                                                
 
                                                                                       
export const glideMs = 115;
export const cardReadMs = 2400;
export const catExitMs = 940;
export const clearTiming = {
  lid:260, buckle:290, banner:490, stars:[930,1240,1550], stamp:1910,
  receipt:2180, ready:2560, souvenir:3060, depart:4500
}         ;
const starSounds = ['star-1','star-2','star-3']         ;
export function clockFace(remainingMs        , dayMs        ) {
  const fraction = clamp(remainingMs / dayMs, 0, 1);
  const phase = remainingMs <= 0 ? 'expired' : remainingMs <= 10000 ? 'urgent' : fraction < .25 ? 'warning' : 'day';
  return { fraction, phase, second: Math.ceil(remainingMs / 1000) };
}
export function createPlay(content                , feedback          , now              , restored              ) {
  const {rules, city, levels} = content;
  let initial = restored && restored.city===city.id && city.levels.includes(restored.level)
    ? restored : startGame(rules,city.levels[0]);
  const sectionFor=(id       ) => city.sections.find(s => s.levels.includes(id)) ?? city.sections[0];
  const unfinished = nextLevel(rules,initial);
  if (unfinished && initial.phase !== 'renew-or-home') {
    if (initial.phase==='sealed' && sectionFor(initial.level).levels.at(-1)!==initial.level) initial = act(rules,initial,['advance']);
    else if (initial.phase==='home') initial = act(rules,initial,['revisit']);
  }
  if (initial!==restored) feedback.save(initial);
  const app = {
    game: initial, height: 740, scale: 1, scroll: 0, speed: 0, gesture: null                  , preview: null                  ,
    parcels: false, postedOnce: initial.pieces.some(p => p.place === 'post'), failures: 0, idle: 0, offered: false,
    hint: null                                                                  , album:false, page:city.sections.indexOf(sectionFor(initial.level)),
    ad: false, landing: null                                     ,
    card:null             ,
    catRoll:null               , catExit:null                                ,
    seam:null                                ,
    pairHint:null                                            ,
    cooked: null                                                     , note: null                                                        ,
    glide: null                                                  ,
    shake: null                                   ,
    strapped: initial.pieces.some(p => p.place === 'bag') ? null : -10000                 ,
    closed: initial.phase === 'sealed' ? -10000 : null                 ,
    stamped: initial.phase === 'sealed', zipFrom: 0, zipBack: null                                       ,
    paused: false, time: 0, received: 0
  };
  let last = now(), pending = 0, rewardToken = 0;
  const ui = () => packingLayout(content, app.game, app.height, app.scroll);
  const lesson = () => currentLesson(app.game,feedback.profile?.data.learned ?? []);
  const level = () => levels[app.game.level];
  const sleepingCat=()=>level().box.fittings.find(f=>f.interaction==='sleeping-cat');
  function openingNote() {
    const text=level().openingNote;
    if (text && app.game.phase==='packing' && !app.game.splitCount &&
        app.game.pieces.every(p=>p.place==='bag' && !p.made && !p.bagTurn)) app.card={text,at:app.time};
  }
  openingNote();
  const seams = () => interlocks(rules,app.game.level);
  const onward = () => city.levels[(city.levels.indexOf(app.game.level)+1)%city.levels.length];
  const sectionEnd = () => app.game.level===sectionFor(app.game.level).levels.at(-1);
  const clearAge = () => app.closed===null ? -1 : app.time-app.closed;
  const ending = () => sectionEnd() && clearAge()>=clearTiming.souvenir;
  const piece = (id         ) => app.game.pieces.find(p => p.id === id);
  const remaining = () => app.game.pieces.filter(p => p.place === 'bag').length;
  const clock = () => clockFace(Math.max(0, app.game.remainingMs - pending), level().dayMs);
  function note(text        , span = 1000, near        ) { app.note = { text, until: app.time + span, near }; }
  // The receipt's action stays animated while it is on screen, just like a packing prompt.
  function receiptPrompt() { note(sectionEnd() ? copy.carryHome : copy.next,Infinity); }
  if (initial.phase==='sealed') receiptPrompt();
  function checkpoint(persist = true) {
    if (!pending) return false;
    app.game = act(rules, app.game, ['elapse', pending]);
    pending = 0;
    if (persist) feedback.save(app.game);
    return true;
  }
  function refreshHint() {
    if (level().interlocks?.length) {
      app.pairHint=freePairHint(rules,app.game);
      app.hint=null;
      return;
    }
    const plan = nextHint(content,app.game);
    app.hint = plan ? {...plan.goal,mix:plan.mix} : null;
  }
  function progress() {
    app.failures = 0; app.idle = 0;
    if (app.hint || app.pairHint) refreshHint();
  }
  function flash(joints        ,heard            ) {
    const fresh=joints.filter(j=>!heard.has(j.key));
    if (!fresh.length) return false;
    fresh.forEach(j=>heard.add(j.key));
    app.seam={joint:fresh[0],at:app.time};
    feedback.sound('latch',.6); feedback.vibrate();
    return true;
  }
  function commit(game      ) {
    const before = remaining();
    const hinted = app.hint;
    const heard=app.gesture?.sounded ?? new Set(seams().joints(app.game.pieces).map(j=>j.key));
    app.game = game;
    const joints=seams().joints(game.pieces);
    const confirmed=flash(joints,heard);
    if (app.pairHint) refreshHint();
    if (hinted && game.pieces.some(p => atAnswer(p,hinted))) {
      app.hint = null; progress();
    }
    feedback.save(game);
    if (remaining() === 0 && before > 0) {
      app.strapped = app.time;
      app.note = null;
      if (!confirmed && !app.preview?.joint) {
        feedback.sound('latch'); feedback.vibrate();
      }
      progress();
    } else if (remaining() > 0) app.strapped = null;
    app.scroll = ui().bagScroll;
  }
  function action(op        ) {
    const timed = checkpoint(false);
    const game = act(rules, app.game, op);
    if (game === app.game) {
      if (timed) feedback.save(game);
      return false;
    }
    commit(game);
    return true;
  }
  function zipProgress() {
    if (app.catExit?.pull===1) return 1;
    if (app.closed !== null) return app.zipFrom + (1-app.zipFrom) * clamp(clearAge()/clearTiming.lid,0,1);
    if (app.catExit) return app.catExit.pull;
    if (app.gesture?.mode === 'zip') return app.gesture.travel;
    return app.zipBack ? app.zipBack.from * (1-clamp((app.time-app.zipBack.at)/170,0,1))**3 : 0;
  }
  const lidProgress = () => sleepingCat() ? (app.closed===null ? 0 : clamp(clearAge()/clearTiming.lid,0,1)) : zipProgress();
  function zipTick(g         ) {
    const notch = Math.floor(g.travel * ui().track.teeth + 1e-9);
    g.notch = Math.min(g.notch, notch);
    if (notch > g.notch && app.time - g.pulsedAt >= 48) {
      g.notch++; g.pulsedAt = app.time;
      feedback.sound('zip', .32); feedback.vibrate();
    }
  }
  function seal(from        ,at=app.time) {
    if (!action(['seal'])) return false;
    app.zipFrom = from; app.closed = at;
    note(copy.skipClear,Infinity);
    if (from === 1) { feedback.sound('latch'); feedback.vibrate(); }
    return true;
  }
  function closeZip(from       ) {
    if (!sleepingCat()) return seal(from);
    checkpoint();
    if (app.game.phase!=='packing' || remaining()) return false;
    app.catRoll=null;
    app.catExit={at:app.time,pull:from};
    return true;
  }
  function updateClear(previous       ) {
    if (app.closed===null || app.stamped) return;
    const age=clearAge(), before=previous-app.closed;
    const crossed=(beat       ) => before<beat && age>=beat;
    if (app.zipFrom<1 && crossed(clearTiming.lid)) { feedback.sound('latch'); feedback.vibrate(); }
    if (crossed(clearTiming.banner)) feedback.sound('clear');
    const stars=app.game.lastCompletedBox .stars;
    for (const [i,beat] of clearTiming.stars.entries()) {
      if (i<stars && crossed(beat)) { feedback.sound(starSounds[i]); feedback.vibrate(); }
    }
    if (crossed(clearTiming.stamp)) { feedback.sound('latch',.85); feedback.vibrate(); }
    if (crossed(clearTiming.ready)) receiptPrompt();
    // The screen hands a section finale to the story as soon as stamped becomes true.
    app.stamped = age >= (sectionEnd() ? clearTiming.depart : clearTiming.ready);
  }
  function fastForward(age       ) {
    if (clearAge()<clearTiming.banner) feedback.sound('clear');
    app.closed=app.time-age;
    app.stamped=!sectionEnd() || age>=clearTiming.depart;
    receiptPrompt();
  }
  function preview(g         , p       )          {
    const u = ui(), b = u.board;
    if (contains(u.post, g)) return { kind: 'post' };
    if (canSplit(rules,p) && contains(u.tool, g)) return { kind: 'split' };
    const bag = contains(u.bag, g);
    const tipY = g.y - (g.grab ? 0 : lift);
    const targetYs = [tipY];
    if (tipY !== g.y) {
      if (bag) targetYs.unshift(g.y);
      else if (Object.hasOwn(level().tools ?? {},p.type)) targetYs.push(g.y);
    }
    for (const y of targetYs) {
      const target = hit(content, app.game, u, { x: g.x, y }, p.id);
      if (target && p.paper===0 && level().recipes.some(r => r.kind==='photo' && r.from===p.type && r.to===target.type))
        return {kind:'empty',target:target.id};
      if (target && recipeFor(rules, app.game, p, target)) return { kind: 'merge', target: target.id };
    }
    if (bag) return { kind: 'bag' };
    const f = u.frame;
    const reach = 9 / app.scale;
    const jointReach=level().interlocks?.length ? reach*1.6 : reach;
    if (!contains({ x:f.x-jointReach, y:f.y-jointReach, w:f.w+2*jointReach, h:f.h+2*jointReach }, {x:g.x, y:tipY})) return { kind: 'outside' };
    const s = shape(content.masks[p.type], orientation(p)), a = g.grab ?? grip(s);
    const raw = { x: (g.x-b.x)/b.cell-a.x, y: (tipY-b.y)/b.cell-a.y };
    const map = spaceFor(rules, app.game, p);
    const rounded = {x:Math.round(raw.x) || 0, y:Math.round(raw.y) || 0};
    const turn=orientation(p);
    // Exact legal origins stay reachable, including non-interlocking solver counterexamples.
    const jointDest=level().interlocks?.length && (nearestFit(map,s,raw,.000001) ??
      seams().snapToJoint(app.game.pieces,p,turn,map,s,raw,jointReach/b.cell));
    const dest = jointDest || nearestFit(map,s,raw,reach/b.cell);
    if (!dest) return { kind:'invalid', dest:rounded, blocked:conflicts(map,s,rounded) };
    let joint=false;
    if (g.sounded && level().interlocks?.length) {
      const pieces=app.game.pieces.map(item=>item===p ? {...p,pose:{...dest,turn}} : item);
      const matches=seams().joints(pieces,p.id);
      joint=matches.length>0;
      flash(matches,g.sounded);
    }
    return { kind:'valid', dest, ...(joint ? {joint} : {}), from:dest.x !== rounded.x || dest.y !== rounded.y ? raw : undefined };
  }
  function cancel() {
    const g = app.gesture;
    if (g?.mode === 'zip' && g.travel > 0) app.zipBack = { from:g.travel, at:app.time };
    app.gesture = null; app.preview = null; app.speed = 0;
  }
  function offerHint() {
    if (app.gesture || app.ad || app.card || app.hint || app.pairHint || app.game.phase !== 'packing' || (!remaining())) return;
    if (app.failures < 8 && app.idle < 90000) return;
    app.failures = 0; app.idle = 0;
    refreshHint();
    if (app.hint || app.pairHint) app.offered = true;
  }
  function tick() {
    const time = now(), elapsed = Math.max(0, time-last);
    last = time;
    if (app.paused || app.ad || app.album) return;
    const previous = app.time, beforeClock = clock().second;
    app.time += elapsed;
    if (app.catRoll!==null && app.time-app.catRoll>=540) app.catRoll=null;
    if (app.catExit && app.closed===null) {
      const at=app.catExit.at+catExitMs;
      if (app.time>=at && seal(0,at)) updateClear(previous);
      return;
    }
    if (app.seam && app.time-app.seam.at>=380) app.seam=null;
    if (app.card) {
      if (app.cooked && app.time-app.cooked.at>=650) app.cooked=null;
      if (app.note && app.time>=app.note.until) app.note=null;
      return;
    }
    // Count only the part of this frame following a foreground animation.
    const animationEnd = Math.max(app.cooked ? app.cooked.at+650 : 0, app.landing ? app.landing.at+240 : 0,
      app.strapped !== null ? app.strapped+240 : 0);
    if (app.game.phase === 'packing') {
      const playable = Math.max(0,app.time-Math.max(previous,animationEnd));
      pending += playable; app.idle += playable;
      if (pending >= app.game.remainingMs || pending >= 10000) checkpoint();
      const face = clock();
      if (face.second < beforeClock && (face.phase === 'warning' || face.phase === 'urgent')) feedback.sound('rotate', .13);
    }
    if (app.game.phase === 'renew-or-home') cancel();
    if (app.note && app.time >= app.note.until) app.note = null;
    if (app.cooked && app.time-app.cooked.at >= 650) app.cooked = null;
    if (app.shake && app.time-app.shake.at >= 240) app.shake = null;
    if (app.glide && app.time-app.glide.at >= glideMs) app.glide = null;
    if (app.landing && app.time-app.landing.at >= 240) { app.landing = null; feedback.sound('drop'); }
    updateClear(previous);
    if (app.zipBack && app.time-app.zipBack.at >= 170) app.zipBack = null;
    const dt = Math.min(40,elapsed);
    if (app.speed && dt) {
      const end = ui().maxScroll, decay = Math.exp(-dt/100);
      app.scroll = clamp(app.scroll+app.speed*100*(1-decay),0,end);
      app.speed *= decay;
      if (app.scroll === 0 || app.scroll === end || Math.abs(app.speed)<.02) app.speed = 0;
    }
    const g = app.gesture, p = piece(g?.id);
    if (g?.mode === 'zip') zipTick(g);
    if (g && p) {
      if (g.mode === 'press' && p.place === 'bag' && app.time-g.at >= 200) {
        if (lesson()==='hold') feedback.profile?.learn('hold');
        g.mode = 'drag'; app.preview = preview(g,p);
      }
      if (g.mode === 'drag' && dt) {
        const u = ui();
        if (u.maxScroll && contains(u.bag,g)) {
          const edge = g.x<u.inner.x+16 ? -1 : g.x>u.inner.x+u.inner.w-16 ? 1 : 0;
          const scroll = clamp(app.scroll+edge*dt*.38,0,u.maxScroll);
          if (scroll !== app.scroll) { app.scroll = scroll; app.preview = preview(g,p); }
        }
      }
    }
    offerHint();
  }
  async function assist() {
    checkpoint();
    const token = ++rewardToken;
    app.ad = true;
    let completed = false;
    try { completed = await feedback.reward(); } catch { /* A failed reward leaves the box untouched. */ }
    if (token !== rewardToken) return;
    last = now(); app.ad = false;
    if (!completed || app.game.phase !== 'packing') return;
    const answer = nextHint(content,app.game);
    if (!answer) { note('先挪出一点空位'); return; }
    const shoot=answer.mix && level().recipes.find(r => r.kind==='photo' && r.result===answer.mix .result);
    if (shoot) {
      const from=app.game.pieces.find(p => p.type===shoot.from && p.paper>0 && p.place!=='post');
      const to=app.game.pieces.find(p => p.type===shoot.to && p.place!=='post');
      if (from && to && action(['merge',from.id,to.id])) merged(to.id,true);
      return;
    }
    const p = answer.placed.pieces.find(p => p.pose?.x === answer.goal.x && p.pose.y === answer.goal.y && p.type === answer.goal.type) ;
    commit(answer.placed); progress();
    app.landing = { id:p.id, at:app.time };
  }
  function begin(mode      , pos       , id         )          {
    return { mode, ...pos, sx:pos.x, sy:pos.y, at:app.time, initial:app.scroll, id,
      speed:0, movedAt:app.time, moved:false, pull:false, travel:0, notch:0, pulsedAt:-Infinity };
  }
  function select(id        ) {
    checkpoint();
    const game = act(rules,app.game,['selectLevel',id]);
    if (game===app.game) return;
    app.game = game; feedback.save(game);
    app.failures = app.idle = 0;
    app.closed = app.strapped = null; app.stamped = app.offered = app.postedOnce = false;
    app.note = app.cooked = app.landing = app.zipBack = app.hint = app.shake = null;
    app.glide = null;
    app.pairHint=app.seam=app.card=null;
    app.catRoll=app.catExit=null;
    openingNote();
    app.scroll = app.speed = pending = 0; app.parcels = app.album = false;
    app.page=city.sections.indexOf(sectionFor(id));
  }
  function down(pos       ) {
    const u = ui();
    app.speed = 0;
    if (app.album) {
      const slot=u.sectionRows.flatMap(row=>row.slots).find(r=>contains(r,pos));
      if (slot && !(app.game.cleared[slot.id] || slot.id===nextLevel(rules,app.game))) return;
      app.album=false;
      if (slot) select(slot.id);
      return;
    }
    if (app.game.phase === 'renew-or-home') {
      if (contains(u.zip,pos)) action(['renew','stay-'+app.game.revision]);
      if (contains(u.tool,pos)) action(['home']);
      return;
    }
    if (app.closed!==null && clearAge()<clearTiming.ready) {
      fastForward(clearTiming.ready);
      return;
    }
    if (app.closed!==null && sectionEnd() && !app.stamped) {
      if (contains(u.zip,pos)) fastForward(ending() ? clearTiming.depart : clearTiming.souvenir);
      return;
    }
    if (contains(u.card,pos)) { app.album=true; app.parcels=false; return; }
    if (app.closed!==null) {
      if (sectionEnd() && contains(u.zip,pos)) feedback.home?.();
      else if (contains(u.next,pos)) select(onward());
      else if (contains(u.replay,pos)) select(app.game.level);
      else if (contains(u.home,pos)) feedback.home?.();
      return;
    }
    if (app.game.phase==='home' && contains(u.zip,pos)) { select(nextLevel(rules,app.game) ?? onward()); return; }
    if (app.game.phase !== 'packing' || app.landing) return;
    if (contains(u.post,pos)) {
      app.parcels = u.parcels.length > 0 && !app.parcels;
      if (!u.parcels.length) note('拖到邮票上寄回家');
      return;
    }
    if (app.parcels) {
      const tile = u.parcels.find(t => contains(t,pos));
      if (tile) { action(['recall',tile.id]); progress(); }
      app.parcels = false; return;
    }
    if (app.offered && remaining() && contains(u.assist,pos)) { app.gesture = begin('ad',pos); return; }
    if (contains(u.zip,pos)) {
      if (remaining()) { note('纸袋里还有东西'); return; }
      app.zipBack = null; app.gesture = begin('zip',pos);
      app.gesture.pull = Math.abs(pos.x-u.track.start)<=24; return;
    }
    const p = hit(content,app.game,u,pos);
    if (p) {
      app.gesture = begin('press',pos,p.id);
      if (level().interlocks?.length) app.gesture.sounded=new Set(seams().joints(app.game.pieces).map(j=>j.key));
      if (p.pose) app.gesture.grab = { x:(pos.x-u.board.x)/u.board.cell-p.pose.x, y:(pos.y-u.board.y)/u.board.cell-p.pose.y };
      if (app.glide?.id === p.id) app.glide = null;
    }
    else if (onCat(pos)) app.gesture=begin('cat',pos);
    else if (contains(u.bag,pos)) app.gesture = begin('scroll',pos);
  }
  function onCat(pos      ) {
    const cat=sleepingCat(), b=ui().board;
    return cat && inside(content.masks[cat.art],Math.floor((pos.x-b.x)/b.cell)-cat.x,Math.floor((pos.y-b.y)/b.cell)-cat.y);
  }
  function move(g         , pos       ) {
    const dx = pos.x-g.sx, dy = pos.y-g.sy, p = piece(g.id);
    if (g.mode==='cat' && Math.hypot(dx,dy)*app.scale>=6) g.mode='ignore';
    if (g.mode === 'zip') {
      g.moved ||= Math.hypot(dx,dy)>=8;
      if (g.pull && g.moved) {
        const t = ui().track;
        g.travel = clamp(dx/(t.end-t.start),0,1);
        zipTick(g);
        if (g.travel >= 1 - 1e-9 && closeZip(1)) {
          app.gesture = null;
        }
      }
    }
    if (g.mode === 'press' && p) {
      if (p.place === 'box' && Math.hypot(dx,dy)*app.scale>=6) g.mode = 'drag';
      if (p.place === 'bag') {
        if (Math.abs(dx)>=8 && Math.abs(dx)>Math.abs(dy)*1.35) g.mode = 'scroll';
        else if (dy<=-8 && -dy>Math.abs(dx)/1.35) g.mode = 'drag';
        else if (dy>=8 && dy>Math.abs(dx)/1.35) g.mode = 'ignore';
      }
    }
    if (g.mode === 'scroll' && pos.x !== g.x) {
      const next = clamp(g.initial+g.sx-pos.x,0,ui().maxScroll);
      g.speed = clamp((next-app.scroll)/Math.max(8,app.time-g.movedAt),-.85,.85);
      g.movedAt = app.time; app.scroll = next;
    }
    Object.assign(g,pos);
    if (g.mode === 'drag' && p) app.preview = preview(g,p);
  }
  function merged(id       , photo        ) {
    feedback.sound(photo?'shutter':'cook');
    if (photo && app.game.level==='lighthouse-1') feedback.profile?.learn('photo');
    if (app.game.level==='market-1' && piece(id)?.type==='onigiri-nori') feedback.profile?.learn('cook');
    app.cooked={id,at:app.time,photo}; progress(); note(level().items[piece(id) .type]);
    const recipe=level().recipes.find(r=>r.id===piece(id)?.made?.recipe);
    if (recipe?.kind==='custom-wrong' && recipe.note) {
      app.card={id:recipe.note,at:app.time};
      if (feedback.get && feedback.set) recordNote({get:k=>feedback.get (k),set:(k,v)=>feedback.set (k,v)},recipe.note);
    }
  }
  function release(g         , pos       ) {
    const p = piece(g.id), v = app.preview;
    if (g.mode==='cat' && onCat(pos)) app.catRoll=app.time;
    if (g.mode === 'scroll' && app.time-g.movedAt<=90) app.speed = g.speed;
    if (g.mode === 'zip') {
      if (!g.moved && contains(ui().zip,pos)) closeZip(0);
      else if (g.travel>0) app.zipBack = { from:g.travel, at:app.time };
    }
    if (g.mode === 'ad' && contains(ui().assist,pos)) void assist();
    if (!p) return;
    if (g.mode === 'press') {
      if (p.pose && app.time-g.at > 250) return;
      const s = shape(content.masks[p.type],orientation(p));
      const ideal = p.pose && turnedPose(s,p.pose);
      if (action(['turn',p.id,Math.min(s.w,s.h)/4])) {
        const pose = piece(p.id)?.pose;
        if (ideal && pose && (ideal.x !== pose.x || ideal.y !== pose.y)) app.glide = {id:p.id,at:app.time,from:ideal};
        feedback.sound('rotate');
        if (lesson()==='rotate') feedback.profile?.learn('rotate');
      } else {
        app.failures++; app.shake = {id:p.id,at:app.time}; note('这里转不开',1400,pos);
      }
    }
    if (g.mode !== 'drag' || !v) return;
    switch (v.kind) {
      case 'merge':
        if (v.target && action(['merge',p.id,v.target])) {
          const product=piece(v.target) ?? piece(p.id) ;
          const recipe=level().recipes.find(r => r.id===product.made?.recipe);
          merged(product.id,recipe?.kind==='photo');
        }
        break;
      case 'valid':
        if (v.dest && action(['pack',p.id,v.dest.x,v.dest.y,orientation(p)])) {
          if (app.game.level==='market-1' && p.type==='onigiri-nori' && p.place==='bag') feedback.profile?.learn('pack');
          if (v.from) {
            app.glide = {id:p.id,at:app.time,from:v.from};
          }
          if (!v.joint) {
            if (v.from) feedback.sound('rotate', .5);
            else feedback.sound('drop');
          }
          if (p.place === 'bag') progress();
        }
        break;
      case 'bag': if (p.place === 'box' && action(['unpack',p.id])) { app.failures++; app.hint = null; } break;
      case 'post':
        if (!canPost(rules,app.game.level,p)) { note(copy.packCamera); break; }
        if (action(['post',p.id])) {
          note(app.postedOnce ? '已寄出 · 点邮票取回' : '寄一件少一星，合盖前可取回',1600);
          app.postedOnce = true; progress();
        }
        break;
      case 'split': if (action(['split',p.id])) { note('已拆回原料'); progress(); } break;
      case 'empty': app.shake={id:p.id,at:app.time}; note(copy.empty,700); break;
      case 'invalid': app.failures++; note('这里放不下',600); break;
    }
  }
  function input(kind       , x        , y        ) {
    tick();
    app.received++;
    if (app.card && !app.paused) {
      const card=app.card;
      if (kind==='down' && app.time-card.at>=cardReadMs) card.press={x,y};
      if (card.press && Math.hypot(card.press.x-x,card.press.y-y)>8) card.press=undefined;
      if (kind==='cancel') card.press=undefined;
      if (kind==='up' && card.press) app.card=null;
      return;
    }
    if (kind === 'cancel') { cancel(); return; }
    if (app.ad && kind === 'down' && contains(ui().assist,{x,y})) {
      rewardToken++; app.ad = false; last = now(); note('已取消帮摆'); return;
    }
    if (app.paused || app.ad || (app.catExit && app.closed===null)) return;
    const pos = {x,y};
    if (kind === 'down') { down(pos); return; }
    const g = app.gesture;
    if (!g) return;
    move(g,pos);
    if (kind === 'up') {
      if (app.gesture) release(g,pos);
      app.gesture = null; app.preview = null; offerHint();
    }
  }
  function pause(hidden         ) {
    tick(); cancel(); checkpoint(); app.paused = hidden; last = now();
    if (app.card) app.card.press=undefined;
    if (hidden && app.ad) { rewardToken++; app.ad = false; }
  }
  return { app, content, select, lesson, level, onward, ending, sectionEnd, clearAge, ui, tick, input, pause, zipProgress, lidProgress, clock };
}
                                                        
