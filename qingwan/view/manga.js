                                                                 
import { label, panel, paper } from './story-art.js';
                                          

export const pagePaper = '#f8f0e2';
// The page never runs under the buttons: a paper strip at the bottom holds them.
export const controlBar=46;
export function mangaControls(h       ) {
  return {skip:{x:315,y:h-40,w:65,h:34}, speaker:{x:262,y:h-45,w:46,h:45}};
}
function sheet(c    , h       , page                            , picture                  , revealed       , offset       ) {
  c.save();
  c.translate(offset,0);
  c.fillStyle=pagePaper; c.fillRect(0,0,390,h);
  const image=picture                    ;
  const room=h-controlBar;
  const scale=Math.min(390/image.width,room/image.height);
  const w=image.width*scale, height=image.height*scale;
  c.translate((390-w)/2,(room-height)/2);
  c.drawImage(image,0,0,w,height);
  for (const p of page.panels.slice(revealed)) {
    c.fillStyle=p.opaque?pagePaper:'rgba(248,240,226,0.94)';
    if (p.polygon) {
      c.beginPath();
      p.polygon.forEach(([x,y],i)=>{ if (i===0) c.moveTo(x*w,y*height); else c.lineTo(x*w,y*height); });
      c.closePath(); c.fill();
    } else {
      const [x,y,pw,ph]=p.rect; c.fillRect(x*w,y*height,pw*w,ph*height);
    }
  }
  c.restore();
}
export function drawManga(c    ,h       ,reader            ) {
  const {story,index,from,picture,revealed}=reader;
  const t=picture ? Math.min(1,reader.turn) : 0;
  const travel=t*t*(3-2*t), direction=from && from.index>index ? -1 : 1;
  if (from) sheet(c,h,story.pages[from.index],from.picture,from.revealed,-direction*390*travel);
  if (picture) sheet(c,h,story.pages[index],picture,revealed,from ? direction*390*(1-travel) : 0);
  if (!picture && (!from || reader.failed || reader.elapsed>200)) {
    panel(c,87,h/2-20,216,40,6,pagePaper);
    label(c,story.pending?'本篇漫画待入库 · 轻点继续':reader.failed?'这页没打开 · 轻点重试':'正在打开漫画…',195,h/2,15,'#4f4133','center',true);
  } else if (!from && index===0 && revealed===1) {
    label(c,'轻点读下一格 · 左滑回上一页',14,h-controlBar/2,13,'#665440','left',true);
  }
  paper(c,mangaControls(h).skip,'跳过 ›');
}
