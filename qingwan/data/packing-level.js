import { boxMask } from '../core/box.js';
import { checkRows } from '../core/geometry.js';
                                                      
                                                               
                                            

                                                     
                               
                                                           
                                                                                                         
                               
                                                                   
                                                       
 
export const commonArt = ['case','lid','paper-bag','zip-button','reset-tag'];
                                                         
                                 
                                                                                                                  
 

export function levelRules(city      , ordered                , masks                      )        {
  const items                 = {}, levels                  = {}, recipes = new Map                ();
  for (const level of ordered) {
    const {box} = level;
    const shell = box.rows ?? Array        (box.height).fill('#'.repeat(box.width));
    const {rows} = boxMask({shell:{rows:shell}, fittings:box.fittings.map(f => ({...f,id:f.art,rows:masks[f.art]}))});
    for (const [type,paper] of Object.entries(level.tools ?? {})) {
      if (!level.bag.some(([,kind])=>kind===type) || !Number.isSafeInteger(paper) || paper<0)
        throw Error(level.id+' · 工具或相纸数无效 '+type);
    }
    for (const type of Object.keys(level.items)) {
      checkRows(masks[type]);
      items[type] ??= {rows:masks[type],role:'ordinary',sellPrice:1};
      if (Object.hasOwn(level.tools ?? {},type)) items[type] = {rows:masks[type],role:'tool'};
    }
    for (const r of level.recipes) {
      if (recipes.has(r.id) && JSON.stringify(recipes.get(r.id)) !== JSON.stringify(r)) throw Error('配方重名 '+r.id);
      recipes.set(r.id,r);
    }
    levels[level.id] = {city:city.id,box:rows,tools:level.tools,bag:level.bag,recipes:level.recipes.map(r => r.id)};
  }

  return {items,levels,recipes:[...recipes.values()],
    chapters:{[city.id]:{kinds:city.kinds ?? [],recipes:[...recipes.keys()],levels:ordered.map(l => l.id)}},
    rewards:city.sections.map(s => ({id:s.souvenir,region:city.id,requires:{level:s.levels.at(-1) ,stars:3},checkout:s.levels.at(-1) })),
    economy:{startupLevel:ordered[0].id,startupFunds:0,nightCost:0,dayMs:ordered[0].dayMs,revisitFare:0,wagePerHour:0}};
}

                         
                                       
                                                  
 
export function sectionPath(city     , art       ) {
  return art==='market' ? 'cities/'+city.id+'/market/' : 'stops/'+art+'/';
}
export const homeArt=['room-manuscript-paper','desk-badge-intern-editor','desk-badge-assistant-editor','desk-badge-editor','personnel-folder','file-paper','reader-postcard','promotion-ribbon','promotion-seal','promotion-stairs','magazine-spread','ferry-cover','photo-pouch','portrait-zhiyi','pot-empty','pot-sprout','pot-leaves','pot-bloom','room-cat'];
export const portraits=['person-gu','person-xiaoman','person-majun','person-shenli'];
export function loadPacking(city      , read        )                          {
  const base = 'cities/' + city.id + '/';
  return (async () => {
    const ordered = await Promise.all(city.levels.map(async id => {
      const level = await read.json(base + id + '.json')                ;
      if (level.id !== id) throw Error('关卡编号不符 '+id);
      return level;
    }));
    const levels=Object.fromEntries(ordered.map(l => [l.id,l]));
    const pictures         ={}, masks                    ={};
    async function picture(id       ,path       ) { pictures[id]=await read.image(path); }
    const tasks                =[];
    for (const section of city.sections) {
      const base=sectionPath(city,section.art);
      if (section.levels.some((id,i) => levels[id].art!==section.art || levels[id].stampSlot!==i)) throw Error('集章卡章位无效');
      for (const type of section.assets) {
        tasks.push(read.json(base+type+'.json').then(value => { masks[type]=(value               ).rows; }));
      }
      const stickers=[...section.assets,section.card,section.stamp,section.gold,section.souvenir];
      if (section.art==='market') stickers.push('post-stamp-slot','bag-tag-counter');
      for (const id of stickers) tasks.push(picture(id,base+id+'.png'));
      tasks.push(picture(section.background,base+section.background+'.jpg'));
    }
    const available=await read.json('home/portraits.json').catch(()=>[])            ;
    for (const id of portraits.filter(name=>Array.isArray(available) && available.includes(name))) tasks.push(picture(id,'home/'+id+'.png').catch(()=>{}));
    await Promise.all([...tasks,...commonArt.map(id => picture(id,'shared/'+id+'.png')),
      ...homeArt.map(id => picture(id,'home/'+id+'.png')),picture('bg-qingwan-room','home/bg-qingwan-room.jpg')]);
    return {city,levels,rules:levelRules(city,ordered,masks),pictures,masks};
  })();
}
