export const firstCity = 'qingwan';

                          
                                                                                                      
                                                                                      
                                                                                                           
                      
                                                                                                                     
                         
                  
 
                       
             
               
               
                   
                     
                   
 

export function readCity(value         , id        )       {
  if (!value || typeof value !== 'object' ||
      !('id' in value) || value.id !== id ||
      !('name' in value) || typeof value.name !== 'string' || !value.name.trim() ||
      !('stop' in value) || typeof value.stop !== 'string' || !value.stop.trim() ||
      !('levels' in value) || !Array.isArray(value.levels) || !value.levels.length ||
      !value.levels.every(id => typeof id === 'string' && /^[a-z0-9-]+$/.test(id)) ||
      new Set(value.levels).size !== value.levels.length) {
    throw new Error('城市资料不完整');
  }
  const raw = ('sections' in value ? value.sections : [])             ;
  if (!Array.isArray(raw)) throw Error('小节列表无效');
  const sections = raw.map(s => {
    if (!s?.locked) return s;
    if (s.locked !== true || !/^[a-z0-9-]+$/.test(s.art) || !s.name?.trim() ||
        !Array.isArray(s.levels) || s.levels.length) throw Error('未开放小节无效');
    return {...s, assets:[], slots:[], slotY:0, card:'', stamp:'', gold:'', background:'', souvenir:'', souvenirName:''};
  });
  if (!Array.isArray(sections) || !sections.length || sections.filter(s=>!s?.locked).some(s => !s || !Array.isArray(s.levels) || !s.levels.length ||
      typeof s.name!=='string' || !s.name.trim() || typeof s.souvenirName!=='string' || !s.souvenirName.trim() ||
      !Array.isArray(s.assets) || !Array.isArray(s.slots) || s.slots.length!==s.levels.length ||
      ![s.art,s.card,s.stamp,s.gold,s.background,s.souvenir,...s.assets].every(key => typeof key==='string' && /^[a-z0-9-]+$/.test(key)) ||
      ![...s.slots,s.slotY].every(n => Number.isFinite(n) && n>0 && n<1))) throw Error('小节集章卡无效');
  if (new Set(sections.map(s=>s.art)).size !== sections.length) throw Error('小节编号重复');
  const assets=sections.flatMap(s=>s.assets);
  if (new Set(assets).size!==assets.length) throw Error('贴纸归属重复');
  if (JSON.stringify(sections.flatMap(s => s.levels))!==JSON.stringify(value.levels)) throw Error('小节顺序无效');
  const city     ={id,name:value.name,stop:value.stop,levels:[...value.levels],sections};
  if ('kinds' in value) {
    if (!Array.isArray(value.kinds) || !value.kinds.every(k => typeof k === 'string')) throw Error('章节许可无效');
    city.kinds = [...value.kinds];
  }
  return city;
}
