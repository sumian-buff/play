import { mount } from './screen.js';
import { ticketText } from '../view/suitcase.js';
const files = {"music":{"memories":"memories.mp3","trouble":"trouble.mp3","qingwan":"home.mp3","market":"market.mp3","lighthouse":"lighthouse.mp3","night-market":"night-market.mp3","ferry":"ferry.mp3","home":"home.mp3","writing":"writing.mp3"},"effects":{"drop":"drop.wav","latch":"latch.wav","finish":"finish.wav","clear":"clear.wav","promotion":"promotion.wav","star-1":"star-1.wav","star-2":"star-2.wav","star-3":"star-3.wav","cook":"cook.wav","rotate":"rotate.wav","zip":"zip.wav","buzz":"buzz.wav","message":"message.wav","shutter":"shutter.wav","heartbeat":"heartbeat.wav","crowd":"crowd.wav","applause":"applause.wav","wind":"wind.wav","pen":"pen.wav"}};
import { createAudio } from './audio.js';
                                                     

const canvas = document.querySelector('canvas');
if (!canvas) throw Error('缺少游戏画布');
// Unlock reusable media elements inside the first real gesture, before asynchronous downloads.
const ready                   =[];
const audioURLs=new Map               ();
const audio=createAudio((path,loop) => {
  const url=audioURLs.get(path);
  if (!url) return null;
  const clip=ready.pop() ?? new Audio();
  clip.src=url; clip.loop=loop;
  const play=() => { void clip.play().catch(() => {}); };
  return {get volume(){return clip.volume;}, set volume(value){clip.volume=value;},
    play, pause:() => clip.pause(), restart(){ clip.currentTime=0; play(); }};
}, () => {
  // A silent PCM sample needs no file or network access during activation.
  for (const _ of new Set([...Object.values(files.effects),...Object.values(files.music)])) {
    const clip=new Audio('data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAgD4AAAB9AAACABAAZGF0YQIAAAAAAA==');
    void clip.play().catch(() => {}); ready.push(clip);
  }
});
const game = mount(canvas,{
  size: () => ({ width:canvas.clientWidth,height:canvas.clientHeight,ratio:Math.min(3,window.devicePixelRatio || 1) }),
  download: async () => {},
  async prepareAudio(path) {
    const response=await fetch('./'+path,{priority:'low'});
    if (!response.ok) throw Error(path);
    audioURLs.set(path,URL.createObjectURL(await response.blob()));
  },
  async json(path) {
    const response = await fetch('./'+path);
    if (!response.ok) throw Error('城市下载失败 '+path);
    return response.json();
  },
  image: path => new Promise((resolve,reject) => {
    const img = new Image();
    img.onload = () => resolve(img); img.onerror = () => reject(Error(path)); img.src = './'+path;
  }),
  frame: callback => window.requestAnimationFrame(callback), now: () => performance.now(),
  get: key => window.localStorage.getItem(key), set: (key,value) => window.localStorage.setItem(key,value),
  audio,
  vibrate: () => window.navigator.vibrate?.(15),
  reward: () => new Promise(resolve => setTimeout(() => resolve(true),1000))
}, state => {
  canvas.dataset.phase = state.phase;
  let label       ;
  if (state.phase==='story') label=state.panel===undefined ? '剧情 · 第 '+state.shot+' 镜' :
    (state.id==='prologue'?'序章漫画':state.id==='suzhou-departure'?'出发漫画':'编辑部漫画')+' · 第 '+state.shot+' 页'+(state.panel?' · 第 '+state.panel+' 格':'');
  else if (state.phase==='city') label=state.city.name+' · '+state.city.stop+'装箱';
  else if (state.phase==='home') label='晴湾小屋';
  else label=state.creditsOpen ? '音乐署名' : ticketText(state);
  canvas.setAttribute('aria-label',label);
  canvas.setAttribute('aria-disabled',String(state.phase === 'loading'));
});
for (const [event,kind] of Object.entries({pointerdown:'down',pointermove:'move',pointerup:'up',pointercancel:'cancel',lostpointercapture:'cancel'})                    ) {
  canvas.addEventListener(event, raw => {
    const e = raw                ;
    if (!e.isPrimary || (kind === 'down' && e.button !== 0)) return;
    if (kind === 'down') canvas.setPointerCapture(e.pointerId);
    const r = canvas.getBoundingClientRect();
    game.touch(kind,e.pointerId,e.clientX-r.left,e.clientY-r.top);
  });
}
canvas.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); game.activate(); }
});
window.addEventListener('resize',game.resize);
document.addEventListener('visibilitychange',() => game.visibility(document.hidden));
window.addEventListener('pagehide',() => game.visibility(true));
window.addEventListener('pageshow',() => game.visibility(document.hidden));
if (new URLSearchParams(window.location.search).has('replay')) {
  Object.assign(window,{ suitcaseReplay:game.snapshot });
}
