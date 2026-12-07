import { readCity } from '../data/city-index.js';
                                                  
import { loadPacking, sectionPath } from '../data/packing-level.js';
                                                                                 
                                                    
import { issues } from '../core/editorial.js';
import { railRoute } from './routes.js';

// Retain just the printed photos and souvenirs when changing cities.
export function cityLibrary(read       ,download                             ) {
  const cities=new Map             (), loaded=new Set        (), prints         ={};
  async function pack(name       ){
    if(loaded.has(name))return;
    await download(name);loaded.add(name);
  }
  async function index(id       ){
    let city=cities.get(id);
    if(!city){
      await pack(id);
      city=readCity(await read.json('cities/'+id+'/city.json'),id);
      cities.set(id,city);
    }
    return city;
  }
  function remember(content               ,archive          ){
    archive.forEach((edition,i)=>{
      if(issues[i].city!==content.city.id)return;
      for(const key of [edition.souvenir,...edition.photos]){
        if(content.pictures[key])prints[content.city.id+'/'+key]=content.pictures[key];
      }
    });
  }
  async function load(id       ,archive          ){
    const city=await index(id);
    const sections=city.sections.filter(s=>!s.locked);
    await Promise.all(['home',...sections.filter(s=>sectionPath(city,s.art).startsWith('stops/')).map(s=>s.art)].map(pack));
    const content=await loadPacking(city,read);
    if(id===railRoute.city){
      const ui='cities/'+id+'/ui/';
      const images=[...[railRoute.map,railRoute.station,railRoute.window].map(key=>[key,ui+key+'.jpg']),
        ['old-photo-fan-window','cities/suzhou/old-photo-fan-window.jpg'],
        ...['post-stamp-slot','bag-tag-counter'].map(key=>[key,ui+key+'.png']),
        ...sections.map(s=>['bag-'+s.art,sectionPath(city,s.art)+'paper-bag.png'])];
      await Promise.all(images.map(async ([key,path])=>{content.pictures[key]=await read.image(path);}));
    }
    remember(content,archive);
    // A cold start in the other city needs only the archived pictures, not its levels.
    const draft=issues[archive.length];
    if(draft?.archivePhoto && draft.city!==id){
      await index(draft.city);
      const key=draft.city+'/'+draft.archivePhoto;
      prints[key]??=await read.image('cities/'+key+'.jpg');
    }
    for(const [i,edition] of archive.entries()){
      const owner=issues[i].city;
      for(const key of [edition.souvenir,...edition.photos]){
        const name=owner+'/'+key;
        if(prints[name])continue;
        const catalog=await index(owner);
        if(key===issues[i].archivePhoto){
          prints[name]=await read.image('cities/'+owner+'/'+key+'.jpg');
          continue;
        }
        const section=catalog.sections.find(s=>!s.locked && (s.souvenir===key || s.assets.includes(key)));
        if(!section)continue;
        const folder=sectionPath(catalog,section.art);
        if(folder.startsWith('stops/'))await pack(section.art);
        prints[name]=await read.image(folder+key+'.png');
      }
    }
    Object.assign(content.pictures,prints);
    return content;
  }
  return {load,remember,catalog:(id       )=>cities.get(id)};
}
