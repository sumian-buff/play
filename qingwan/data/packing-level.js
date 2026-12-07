import { boxMask, interlocks, shellRows } from '../core/box.js';
                                                           
import { noteText } from '../core/notes.js';
import { checkRows } from '../core/geometry.js';
                                                      
                                                               
                                            

                                                     
                               
                                                           
                                                                               
                                                                                                 
                      
                                                   
                              
                               
                  
                                                                   
                                                       
 
export const commonArt = ['case','lid','paper-bag','zip-button','reset-tag'];
                                                         
                                 
                                                                                                                  
 

export function levelRules(city      , ordered                , masks                      )        {
  const items                 = {}, levels                  = {}, recipes = new Map                ();
  // Both camera states use the Qingwan camera frame. Other products keep their own sticker masks.
  if (city.id==='suzhou' && masks['polaroid-camera'] && masks['polaroid-empty'])
    masks['polaroid-empty']=masks['polaroid-camera'];
  for (const level of ordered) for (const r of level.recipes) {
    if (r.kind==='load') {
      if (r.keepSource || r.reversible || r.result===r.to || r.from===r.to) throw Error('装入配方无效 '+r.id);
    }
    if (r.kind==='custom-wrong' && (!r.note || !Object.hasOwn(noteText,r.note) || r.reversible || r.keepSource))
      throw Error('配错需要有效的阿沅字条和锁定成品 '+r.id);
  }
  for (const level of ordered) {
    const {box} = level;
    const shell = shellRows(box);
    const fittings=box.fittings.map(f => ({...f,id:f.id ?? f.art,rows:masks[f.art]}));
    const {rows} = boxMask({shell:{rows:shell}, fittings});
    for (const [type,paper] of Object.entries(level.tools ?? {})) {
      const loaded=level.recipes.some(r=>r.kind==='load' && r.result===type);
      if ((!loaded && !level.bag.some(([,kind])=>kind===type)) || !Number.isSafeInteger(paper) || paper<0)
        throw Error(level.id+' · 工具或相纸数无效 '+type);
    }
    for (const type of Object.keys(level.items)) {
      checkRows(masks[type]);
      items[type] ??= {rows:masks[type],role:'ordinary',sellPrice:1};
      if (level.gifts?.includes(type)) items[type] = {rows:masks[type],role:'gift'};
      if (Object.hasOwn(level.tools ?? {},type)) items[type] = {rows:masks[type],role:'tool'};
    }
    for (const r of level.recipes) {
      if (r.kind==='custom-wrong') items[r.result].role='odd';
      if (r.kind==='photo' && level.recipes.some(load=>load.kind==='load' && load.to===r.from))
        throw Error('空相机不能拍照 '+r.id);
      if (recipes.has(r.id) && JSON.stringify(recipes.get(r.id)) !== JSON.stringify(r)) throw Error('配方重名 '+r.id);
      recipes.set(r.id,r);
    }
    levels[level.id] = {city:city.id,box:rows,tools:level.tools,bag:level.bag,recipes:level.recipes.map(r => r.id)};
    if (level.interlocks) {
      if (level.interlocks.length<2 || level.interlocks.length>4 || new Set(fittings.map(f=>f.id)).size!==fittings.length)
        throw Error('每关需要 2–4 对嵌合，固定配件须有独立编号 '+level.id);
      Object.assign(levels[level.id],{interlocks:level.interlocks,fittings});
    }
  }

  const rules       = {items,levels,recipes:[...recipes.values()],
    chapters:{[city.id]:{kinds:city.kinds ?? [],recipes:[...recipes.keys()],levels:ordered.map(l => l.id)}},
    rewards:city.sections.filter(s=>!s.locked).map(s => ({id:s.souvenir,region:city.id,requires:{level:s.levels.at(-1) ,stars:3},checkout:s.levels.at(-1) })),
    economy:{startupLevel:ordered[0].id,startupFunds:0,nightCost:0,dayMs:ordered[0].dayMs,revisitFare:0,wagePerHour:0}};
  for (const level of ordered) if (level.interlocks) interlocks(rules,level.id);
  return rules;
}

                         
                                       
                                                  
 
export function sectionPath(city     , art       ) {
  return art==='market' ? 'cities/'+city.id+'/market/' : 'stops/'+art+'/';
}
export const homeArt=['desk-ticket-suzhou','room-manuscript-paper','desk-badge-intern-editor','desk-badge-assistant-editor','desk-badge-editor','personnel-folder','file-paper','reader-postcard','promotion-ribbon','promotion-seal','promotion-stairs','magazine-spread','ferry-cover','photo-pouch','portrait-zhiyi','room-cat'];
export const portraits=['person-gu','person-xiaoman','person-majun','person-shenli'];
homeArt.push('desk-badge-senior-editor');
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
      if (section.locked) continue;
      const base=sectionPath(city,section.art);
      if (section.levels.some((id,i) => levels[id].art!==section.art || levels[id].stampSlot!==i)) throw Error('集章卡章位无效');
      for (const type of section.assets) {
        tasks.push(read.json(base+type+'.json').then(value => { masks[type]=shellRows(value         ); }));
      }
      const stickers=[...section.assets,section.card,section.stamp,section.gold,section.souvenir];
      if (section.art==='market') stickers.push('post-stamp-slot','bag-tag-counter');
      for (const id of stickers) tasks.push(picture(id,base+id+'.png'));
      tasks.push(picture(section.background,base+section.background+'.jpg'));
    }
    const available=await read.json('home/portraits.json').catch(()=>[])            ;
    for (const id of portraits.filter(name=>Array.isArray(available) && available.includes(name))) tasks.push(picture(id,'home/'+id+'.png').catch(()=>{}));
    await Promise.all([...tasks,...commonArt.map(id => picture(id,'shared/'+id+'.png')),
      ...homeArt.map(id => picture(id,'home/'+id+'.png'))]);
    return {city,levels,rules:levelRules(city,ordered,masks),pictures,masks};
  })();
}
