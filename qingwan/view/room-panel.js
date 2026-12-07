import { itemFor, seedFor } from '../core/room.js';
                                                 
                                                         
                                                
import { paper, panel } from './story-art.js';
import { art } from './publication.js';
import { decorationImage, editionCard, inkText } from './room-paint.js';
                                                 

                                                                                                                                                                    
export function panelLayout(menu          ,room          ,h       ){
  const height=menu.kind==='edition'?Math.min(470,h*.68):menu.kind==='basket' || menu.kind==='seeds' && room.seeds.length>3?340:250;
  const card={x:34,y:(h-height)/2,w:322,h:height};
  const row=(id       ,text       ,index       ,itemType        )=>({id,text,itemType,x:61,y:card.y+63+index*40,w:268,h:36});
  const buttons                                                    =[];
  let title='',hint='',pages=1,page=0;
  if(menu.kind==='seeds'){
    title='在花盆里种下';hint=room.seeds.length?'':'采风回来，会有人送你一枝花。';
    pages=Math.max(1,Math.ceil(room.seeds.length/5));page=menu.page;
    room.seeds.slice(page*5,page*5+5).forEach((id,i)=>buttons.push(row('seed/'+id,seedFor(id)?.name ?? '',i)));
  }else if(menu.kind==='flower'){
    title=itemFor(seedFor(room.pots[menu.pot] .seed) .decoration) .name;
    buttons.push(row('harvest','搬进屋里摆',0));
  }else if(menu.kind==='basket'){
    title='门边的储物篮';
    const items=room.items.filter(i=>!i.slot);
    pages=Math.max(1,Math.ceil(items.length/5));page=menu.page;
    hint=items.length?'':'篮子里还空着';
    items.slice(page*5,page*5+5).forEach((item,i)=>buttons.push(row('pick/'+item.key,itemFor(item.type) .name,i,item.type)));
  }else if(menu.kind==='edition'){
    page=menu.page;pages=menu.entries.length;
  }
  const y=card.y+card.h-53;
  buttons.push({id:'close',text:'收起',x:150,y,w:90,h:34});
  if(page>0)buttons.push({id:'prev',text:menu.kind==='edition'?'上一期':'上一页',x:55,y,w:80,h:34});
  if(page+1<pages)buttons.push({id:'next',text:menu.kind==='edition'?'下一期':'下一页',x:255,y,w:80,h:34});
  return {card,title,hint,buttons};
}
export function drawPanel(c                         ,p         ,menu          ,room          ,h       ){
  const {card:r,title,hint,buttons}=panelLayout(menu,room,h);
  c.fillStyle='rgba(61,40,30,.56)';c.fillRect(0,0,390,h);
  panel(c,r.x,r.y,r.w,r.h,9,'#efdaba');
  if(menu.kind==='edition')editionCard(c,p,menu.entries[menu.page],{...r,h:r.h-65});
  else{
    inkText(c,title,{...r,y:r.y+12,h:34},21);
    if(hint)inkText(c,hint,{...r,y:r.y+91,h:30},16);
  }
  for(const b of buttons){
    paper(c,b,b.text);
    const item=b.itemType && itemFor(b.itemType);
    const image=item?decorationImage(p,item):b.id.startsWith('seed/')?seedFor(b.id.slice(5))?.image:null;
    if(image)art(c,p,image,{x:b.x+9,y:b.y+3,w:42,h:b.h-6});
  }
}

