import { roomSections, roomCollection, roomLayout, itemFor } from '../core/room.js';
                                                       
                                                           

const {paper,frame,emptyPot,seededPot,envelope,seeds,items}=roomCollection;
export const roomImages=[...new Set([roomLayout.image,paper,frame,emptyPot,seededPot,envelope,
  ...roomLayout.furniture.map(f=>f.image),...seeds.flatMap(s=>[s.image,s.sprout,s.leaves]),...items.map(i=>i.image)
].filter(file=>/^room\/[a-z0-9-]+\.(png|jpg)$/.test(file)))];

// Only the optional panorama package and missing cross-city keepsakes are loaded here.
export function roomArt(read       ,download                             ){
  const pictures         ={};
  let manifest                            ;
  const pending=new Map                      ();
  function load(path       ,pack        ){
    if(pictures[path])return Promise.resolve();
    const active=pending.get(path);
    if(active)return active;
    const request=(async()=>{
      if(pack)await download(pack);
      pictures[path]=await read.image(path);
    })().finally(()=>pending.delete(path));
    pending.set(path,request);return request;
  }
  return async function prepare(profile             ,p         ,ready         ){
    manifest ??=download('room').then(()=>read.json('room/images.json')).then(raw=>
      Array.isArray(raw)?raw.filter((s)            =>typeof s==='string' && /^[a-z0-9-]+\.(jpg|png)$/.test(s)):[])
      .catch(error=>{manifest=undefined;throw error;});
    const paths=new Map               ();
    for(const item of profile.data.room.items){
      const def=itemFor(item.type);
      if(def?.giftCity && !p[def.id])paths.set(def.image,def.image.split('/')[1]);
    }
    for(const s of roomSections){
      const edition=profile.data.archive[s.issue];
      if(!edition || edition.photos.length || p[s.backdrop])continue;
      const local=s.id==='market',file=(local?'cities/'+s.city+'/market/':'stops/'+s.id+'/')+s.backdrop+'.jpg';
      paths.set(file,local?s.city:s.id);
    }
    await Promise.allSettled([
      manifest.then(files=>Promise.allSettled(files.map(file=>load('room/'+file)))),
      ...Array.from(paths,([file,pack])=>load(file,pack))
    ]);
    if(Object.keys(pictures).some(key=>p[key]!==pictures[key])){
      Object.assign(p,pictures);ready();
    }
  };
}
