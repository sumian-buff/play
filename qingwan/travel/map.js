import { nextLevel } from '../core/game.js';
                                                           
import { contains } from '../view/packing-layout.js';
                                                 
import { art } from '../view/publication.js';
import { label, panel, paper } from '../view/story-art.js';
import { railRoute } from './routes.js';

export function mapLayout(p            ){
  const h=p.app.height;
  return {
    file:{x:26,y:h*.12,w:160,h:42},home:{x:236,y:h*.12,w:123,h:42},
    stops:p.content.city.sections.map((s,i)=>{
      const x=i%2===0?50:103,y=h*(.266+.18*i);
      return {x,y,marker:{x:x-12,y:y-20,w:220,h:37},slots:s.levels.map((id,j)=>({id,x:x+37+j*42,y:y+17,w:40,h:42}))};
    })
  };
}
const nextCityLabel=(h       )=>({x:77,y:h-44,w:236,h:32});
export function mapTarget(p            ,point      ,seasonComplete=false){
  if(seasonComplete && contains(nextCityLabel(p.app.height),point))return;
  const u=mapLayout(p),game=p.app.game,next=nextLevel(p.content.rules,game);
  if(contains(u.file,point))return 'file';
  if(contains(u.home,point))return 'home';
  const stop=u.stops.find(s=>contains(s.marker,point));
  if(stop)return stop.slots.find(r=>r.id===next)?.id ?? stop.slots.find(r=>game.cleared[r.id])?.id;
  return u.stops.flatMap(s=>s.slots).find(r=>(game.cleared[r.id] || r.id===next) && contains(r,point))?.id;
}
export function drawMap(c                         ,p            ,seasonComplete=false){
  const {city,pictures}=p.content,h=p.app.height,u=mapLayout(p),game=p.app.game;
  const next=nextLevel(p.content.rules,game);
  art(c,pictures,railRoute.map,{x:0,y:0,w:390,h},true);
  panel(c,38,h*.025,210,49,6,'rgba(240,222,183,.92)');
  label(c,city.name+' · 采风路线',143,h*.025+25,24,'#554635','center',true);
  paper(c,u.file,'人事档案');paper(c,u.home,'回晴湾小屋');
  c.beginPath();u.stops.forEach(({x,y},i)=>{if(!i)c.moveTo(x,y);else c.lineTo(x,y);});
  c.setLineDash([5,6]);c.lineWidth=3;c.strokeStyle='#8e7860';c.stroke();c.setLineDash([]);
  city.sections.forEach((s,i)=>{
    const {x,y,slots}=u.stops[i],locked=s.locked || !slots.some(r=>game.cleared[r.id] || r.id===next);
    c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fillStyle=locked?'#898b7a':'#9c5744';c.fill();
    panel(c,x+16,y-19,190,36,5,'rgba(244,229,198,.95)');
    label(c,s.name,x+28,y,20,'#4e4033','left',true);
    if(locked)label(c,s.locked?'暂未开放':'待解锁',x+195,y,14,'#756d5a','right',true);
    slots.forEach(r=>{
      const stars=game.cleared[r.id] ?? 0,enabled=stars>0 || r.id===next;
      panel(c,r.x+1,r.y+2,r.w-2,r.h-4,5,enabled?'#eed2a2':'#d9cfb7');
      label(c,String(city.levels.indexOf(r.id)+1),r.x+r.w/2,r.y+14,16,enabled?'#653e30':'#797667','center',true);
      label(c,stars?'★'.repeat(stars):enabled?'出发':'锁',r.x+r.w/2,r.y+30,11,'#815b3c','center',true);
    });
  });
  if(seasonComplete)paper(c,nextCityLabel(h),'下一座城 · 敬请期待');
}
