const credits = {"title":"音乐","paragraphs":["Gentle_Theme / Memories2 /\nCafe_Seaside\n— PeriTune (peritune.com)","\"Oppressive Gloom\" \"Carefree\"\n\"Almost Bliss\" \"Bittersweet\" \"Fretless\"\n— Kevin MacLeod (incompetech.com)","Licensed under Creative Commons:\nBy Attribution 4.0 License\ncreativecommons.org/licenses/by/4.0/","游戏内为剪辑后的循环片段"]};
import { caseRect } from './suitcase.js';
import { label, panel, paper } from './story-art.js';
                                          

export function musicTagRect(height       ) {
  const box=caseRect(height);
  return {x:245,y:box.y+box.h+24,w:88,h:40};
}

export function drawMusicTag(c    ,height       ) {
  const tag=musicTagRect(height);
  c.strokeStyle='#c6a475'; c.lineWidth=2;
  c.beginPath(); c.moveTo(298,tag.y-46); c.quadraticCurveTo(281,tag.y-14,tag.x+7,tag.y+7); c.stroke();
  paper(c,tag,credits.title);
}

export function drawMusicCredits(c    ,height       ) {
  const width=340, x=(390-width)/2, font=16, line=24, gap=13;
  // Each written line stays on one row; long Latin lines shrink instead of breaking mid-word.
  const fit=(row       ) => {
    let size=font;
    while (size>12) { c.font='500 '+size+'px sans-serif'; if (c.measureText(row).width<=width-40) break; size-=.5; }
    return {row,size};
  };
  const paragraphs=credits.paragraphs.map(text=>text.split('\n').map(fit));
  const cardHeight=97+paragraphs.reduce((sum,rows)=>sum+rows.length*line,0)+gap*(paragraphs.length-1);
  const top=(height-cardHeight)/2;
  c.fillStyle='rgba(38,28,22,.60)'; c.fillRect(0,0,390,height);
  panel(c,x+3,top+7,width,cardHeight,6,'#392b28');
  panel(c,x,top,width,cardHeight,6,'#e8c998');
  c.strokeStyle='#b28b5f'; c.lineWidth=1;
  c.strokeRect(x+10,top+10,width-20,cardHeight-20);
  label(c,credits.title,195,top+36,24,'#523d2d','center',true);
  c.beginPath(); c.moveTo(x+24,top+58); c.lineTo(x+width-24,top+58); c.stroke();
  let y=top+80;
  for (const rows of paragraphs) {
    for (const {row,size} of rows) { label(c,row,195,y,size,'#493327','center'); y+=line; }
    y+=gap;
  }
}
