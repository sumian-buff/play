const layout = {"image":"room/room-panorama.jpg","width":1944,"height":1152,"startX":1048,"hotspots":{"manuscript":{"x":904,"y":605,"w":143,"h":97},"pouch":{"x":1059,"y":611,"w":82,"h":62},"envelope":{"x":1157,"y":657,"w":73,"h":46},"badge":{"x":828,"y":667,"w":71,"h":39},"phone":{"x":1236,"y":633,"w":57,"h":53},"ticket":{"x":1143,"y":608,"w":90,"h":34},"suitcase":{"x":1552,"y":677,"w":174,"h":191},"watering-can":{"x":93,"y":635,"w":84,"h":79},"basket":{"x":1425,"y":765,"w":125,"h":111},"cat":{"x":481,"y":757,"w":143,"h":105}},"photoLine":[{"x":910,"y":489,"w":60,"h":75},{"x":983,"y":496,"w":60,"h":75},{"x":1056,"y":499,"w":60,"h":75},{"x":1131,"y":496,"w":60,"h":75},{"x":1207,"y":489,"w":60,"h":75}],"clippings":[{"x":850,"y":291,"w":89,"h":128},{"x":960,"y":291,"w":88,"h":128},{"x":1070,"y":291,"w":88,"h":128},{"x":1180,"y":291,"w":88,"h":128}],"columns":[{"x":818,"y":145,"w":132,"h":108},{"x":958,"y":145,"w":132,"h":108},{"x":1098,"y":145,"w":132,"h":108},{"x":1238,"y":145,"w":132,"h":108},{"x":1378,"y":145,"w":132,"h":108},{"x":1518,"y":145,"w":132,"h":108}],"pots":[{"x":138,"y":711,"w":120,"h":134},{"x":250,"y":711,"w":120,"h":134},{"x":362,"y":711,"w":120,"h":134}],"slots":[{"id":"sill-1","surface":"sill","accepts":["s"],"rect":{"x":524,"y":553,"w":60,"h":58}},{"id":"sill-2","surface":"sill","accepts":["s"],"rect":{"x":620,"y":553,"w":62,"h":58}},{"id":"sill-3","surface":"sill","accepts":["s"],"rect":{"x":722,"y":553,"w":51,"h":58}},{"id":"shelf-1","surface":"shelf","accepts":["s","m"],"rect":{"x":1435,"y":313,"w":97,"h":86}},{"id":"shelf-2","surface":"shelf","accepts":["s","m"],"rect":{"x":1542,"y":313,"w":97,"h":86}},{"id":"shelf-3","surface":"shelf","accepts":["s","m"],"rect":{"x":1435,"y":440,"w":97,"h":86}},{"id":"shelf-4","surface":"shelf","accepts":["s","m"],"rect":{"x":1542,"y":440,"w":97,"h":86}},{"id":"floor-1","surface":"floor","accepts":["m","l"],"rect":{"x":55,"y":780,"w":135,"h":145}},{"id":"floor-2","surface":"floor","accepts":["m","l"],"rect":{"x":632,"y":733,"w":135,"h":145}},{"id":"stand-1","surface":"stand","accepts":["m"],"rect":{"x":208,"y":499,"w":84,"h":86},"requires":"editor"},{"id":"stand-2","surface":"stand","accepts":["m"],"rect":{"x":339,"y":499,"w":84,"h":86},"requires":"editor"},{"id":"stand-3","surface":"stand","accepts":["m"],"rect":{"x":215,"y":599,"w":84,"h":86},"requires":"editor"},{"id":"stand-4","surface":"stand","accepts":["m"],"rect":{"x":334,"y":599,"w":84,"h":86},"requires":"editor"}],"furniture":[{"id":"rug","image":"room/furniture-rug.png","rect":{"x":761,"y":1003,"w":588,"h":132},"rank":"assistant-editor"},{"id":"floor-lamp","image":"room/furniture-floor-lamp.png","rect":{"x":1316,"y":503,"w":107,"h":374},"rank":"assistant-editor"},{"id":"plant-stand","image":"room/furniture-plant-stand.png","rect":{"x":197,"y":575,"w":249,"h":139},"rank":"editor"},{"id":"bookshelf","image":"room/furniture-bookshelf.png","rect":{"x":1428,"y":548,"w":237,"h":135},"rank":"senior-editor"}]};
const collection = {"paper":"room/clipping-paper.png","frame":"room/column-frame.png","framePlaque":{"x":0.19,"y":0.866,"w":0.62,"h":0.07},"emptyPot":"room/pot-empty.png","emptyPotHeight":100,"surfaceScale":{"balcony":1.34,"floor":1.08,"shelf":1,"stand":0.9,"sill":1},"seededPot":"room/pot-seeded.png","envelope":"room/envelope.png","seeds":[{"id":"bougainvillea","name":"三角梅插条","city":"qingwan","section":"market","caption":"早市花摊的阿婆塞给我一枝三角梅：『插土里就能活。』","image":"room/seed-bougainvillea.png","sprout":"room/bougainvillea-sprout.png","leaves":"room/bougainvillea-leaves.png","decoration":"bougainvillea"},{"id":"osmanthus","name":"桂花小苗","city":"suzhou","section":"pingjiang","caption":"平江路花店的老板娘给了我一株桂花小苗。","image":"room/seed-osmanthus.png","sprout":"room/osmanthus-sprout.png","leaves":"room/osmanthus-leaves.png","decoration":"osmanthus"}],"items":[{"id":"bougainvillea","name":"三角梅盆花","image":"room/bougainvillea-bloom.png","size":"m","displayHeight":100},{"id":"osmanthus","name":"桂花盆花","image":"room/osmanthus-bloom.png","size":"m","displayHeight":100},{"id":"cat-gift-fish-plush","name":"蓝印花布小鱼","image":"stops/pingjiang/cat-gift-fish-plush.png","size":"s","displayHeight":44,"giftCity":"suzhou"},{"id":"cat-gift-bamboo-ball","name":"竹编铃铛球","image":"stops/guanqian/cat-gift-bamboo-ball.png","size":"s","displayHeight":50,"giftCity":"suzhou"},{"id":"cat-gift-cattail-cushion","name":"蒲草小蒲团","image":"stops/zhuozheng/cat-gift-cattail-cushion.png","size":"s","displayHeight":44,"giftCity":"suzhou"},{"id":"cat-gift-maple-mat","name":"红枫猫抓垫","image":"stops/tianping/cat-gift-maple-mat.png","size":"s","displayHeight":50,"giftCity":"suzhou"}],"furnitureNames":{"floor-lamp":"落地灯","rug":"地毯","plant-stand":"花架","bookshelf":"小书架"}};
const qingwan = {"id":"qingwan","name":"晴湾","stop":"海边早市","levels":["market-1","market-2","market-3","market-4","market-5","lighthouse-1","lighthouse-2","lighthouse-3","lighthouse-4","lighthouse-5","lighthouse-6","night-1","night-2","night-3","night-4","night-5","night-6","ferry-1","ferry-2","ferry-3","ferry-4","ferry-5"],"kinds":["cook","photo"],"sections":[{"art":"market","name":"海边早市","levels":["market-1","market-2","market-3","market-4","market-5"],"card":"stamp-card-market","stamp":"stamp-market-clear","gold":"stamp-section-gold","background":"bg-morning-market","souvenir":"market-bell-badge","souvenirName":"红绳贝壳小铜铃","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["cap","ceramic-mug","clam-pack","clam-soup","egg-sandwich","enamel-kettle","fish","fish-rice","flatbread","fried-egg","grilled-fish-roll","liner-handle-groove","map","morning-milk","nori","onigiri-nori","polaroid-camera","rice","sea-salt-jar","shiso","shiso-fish","shiso-fish-bento","shiso-rice","tangerine-basket","toast"]},{"art":"lighthouse","name":"灯塔步道","levels":["lighthouse-1","lighthouse-2","lighthouse-3","lighthouse-4","lighthouse-5","lighthouse-6"],"card":"stamp-card-lighthouse","titleSplit":true,"stamp":"stamp-lighthouse-clear","gold":"stamp-lighthouse-gold","background":"bg-lighthouse-afternoon","souvenir":"souvenir-lighthouse-keychain","souvenirName":"灯塔铜钥匙扣","slots":[0.128,0.276,0.424,0.573,0.721,0.87],"slotY":0.667,"assets":["binoculars","blueberry-jam","coastal-bench","fresh-lime","jam-toast-box","lighthouse","lighthouse-mailbox","lime-sea-soda","liner-corner-pad","photo-coastal-bench","photo-lighthouse","photo-lighthouse-mailbox","photo-seagull-post","seagull-post","soda-bottle"]},{"art":"night-market","name":"老码头夜市","levels":["night-1","night-2","night-3","night-4","night-5","night-6"],"card":"stamp-card-night","stamp":"stamp-night-clear","gold":"stamp-night-gold","background":"bg-night-market","souvenir":"souvenir-mini-lantern","souvenirName":"手作小花灯","slots":[0.134,0.28,0.425,0.57,0.716,0.864],"slotY":0.66,"assets":["bbq-spice-pack","folding-fan","grilled-squid-skewer","liner-half-divider","mango-chunks","mango-shaved-ice","market-lanterns","night-neon-sign","night-sauce-dish","night-seafood-don","photo-market-lanterns","photo-night-neon-sign","raw-squid","sauce-rice","sauce-squid","seafood-omelette","shaved-ice","shell-windchime","squid-rice"]},{"art":"ferry","name":"末班渡轮","levels":["ferry-1","ferry-2","ferry-3","ferry-4","ferry-5"],"card":"stamp-card-ferry","stamp":"stamp-ferry-clear","gold":"stamp-ferry-gold","background":"bg-ferry-dusk","souvenir":"souvenir-rudder-bookmark","souvenirName":"铜船舵书签","slots":[0.155,0.327,0.5,0.674,0.846],"slotY":0.68,"assets":["boat","ferry-buoy-post","ferry-ticket-folder","ginger-milk-tea","ginger-sugar-pack","knit-scarf","liner-t-divider","photo-boat","photo-ferry-buoy-post","orange-cat","photo-orange-cat","cat-fish-snack","cat-can","yarn-ball"]}]};
const suzhou = {"id":"suzhou","name":"苏州","stop":"平江路","levels":["pingjiang-1","pingjiang-2","pingjiang-3","pingjiang-4","pingjiang-5","guanqian-1","guanqian-2","guanqian-3","guanqian-4","guanqian-5","zhuozheng-1","zhuozheng-2","zhuozheng-3","zhuozheng-4","zhuozheng-5","tianping-1","tianping-2","tianping-3","tianping-4","tianping-5"],"kinds":["cook","photo","load","custom-right","custom-wrong"],"sections":[{"art":"pingjiang","name":"平江路","levels":["pingjiang-1","pingjiang-2","pingjiang-3","pingjiang-4","pingjiang-5"],"card":"stamp-card-pingjiang","stamp":"stamp-pingjiang-clear","gold":"stamp-pingjiang-gold","background":"bg-pingjiang","souvenir":"souvenir-canopy-boat","souvenirName":"白篷小摇橹船摆件","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["biluochun-glass","biluochun-tin","cat-gift-fish-plush","film-pack","jitoumi-raw","jitoumi-sweet","oil-paper-umbrella","osmanthus-cake","photo-boat-pingjiang","pingtan-duo","pingtan-pipa","pingtan-sanxian","polaroid-camera","polaroid-empty","postcard-album","postcard-album-filled","postcard-pingjiang","red-bean-porridge","rock-sugar-water","su-fan","warm-water-kettle","white-canopy-boat"]},{"art":"guanqian","name":"观前街","levels":["guanqian-1","guanqian-2","guanqian-3","guanqian-4","guanqian-5"],"card":"stamp-card-guanqian","stamp":"stamp-guanqian-clear","gold":"stamp-guanqian-gold","background":"bg-guanqian","souvenir":"souvenir-taohuawu-magnet","souvenirName":"桃花坞木版年画冰箱贴","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["aruan-note","baoyu","cat-gift-bamboo-ball","egg-pan","fresh-meat-mooncake","lard-nian-gao","menrou","nian-gao-fried","noodle-baoyu","noodle-dry","noodle-menrou","noodle-red-soup","noodle-tuhuangyou","noodle-white-soup","noodle-xiaren","odd-baoyu-white","odd-menrou-cold","odd-nian-gao-boiled","odd-soup-tuhuangyou","odd-xiaren-red","pine-nut-candy","soup-pot","tuhuangyou","xiaren"]},{"art":"zhuozheng","name":"拙政园","levels":["zhuozheng-1","zhuozheng-2","zhuozheng-3","zhuozheng-4","zhuozheng-5"],"card":"stamp-card-zhuozheng","stamp":"stamp-zhuozheng-clear","gold":"stamp-zhuozheng-gold","background":"bg-zhuozheng","souvenir":"souvenir-window-magnet","souvenirName":"花窗冰箱贴","gift":"cat-gift-cattail-cushion","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["liner-fan-window","liner-moon-gate","liner-begonia-window","cat-sleeping-box","fan-sleeve","su-fan-sleeved","plastic-bag","odd-fan-bagged","embroidery-hoop","silk-thread-fine","embroidery-done","fan-window-view","photo-fan-window","garden-tea","garden-tea-set","lotus-pod-dry","cat-gift-cattail-cushion","orange-cat"]},{"art":"tianping","name":"天平山","levels":["tianping-1","tianping-2","tianping-3","tianping-4","tianping-5"],"card":"stamp-card-tianping","stamp":"stamp-tianping-clear","gold":"stamp-tianping-gold","background":"bg-tianping","backgroundLift":14,"souvenir":"souvenir-maple-dome","souvenirName":"红枫标本玻璃罩","gift":"cat-gift-maple-mat","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["maple-leaf","ginkgo-leaf","leaf-press-book","leaf-specimen","maple-pond","photo-maple-pond","maple-fruit","youle-bookmark","hairy-crab","ginger-vinegar","crab-steamed","yellow-wine","wine-warmer","yellow-wine-warm","iced-beer","dongniang","dried-osmanthus","dongniang-osmanthus","lamb-pot","green-garlic","lamb-soup","zaoni-mabing","haitang-cake","olive-pit-boat","odd-crab-cold","odd-dongniang-boiled","cat-gift-maple-mat"]}]};
import { issues, ranks } from './editorial.js';
                                              
                                       
                                                     

export const roomLayout=layout;
export const roomCollection=collection;
export const roomCities=[qingwan,suzhou];
export const roomSections=roomCities.flatMap(city=>city.sections.map(section=>({
  city:city.id,cityName:city.name,id:section.art,name:section.name,levels:section.levels,
  souvenirName:section.souvenirName ?? '',backdrop:section.background ?? '',locked:'locked' in section && section.locked===true,
  issue:issues.findIndex(i=>i.city===city.id && i.sectionId===section.art)
})));
export function roomWall(archive          ,finished         ) {
  const boards=roomCities.map(city=>{
    const entries=roomSections.flatMap((s,index)=>s.city!==city.id?[]:[{
      ...s,number:index+1,title:issues[s.issue]?.title ?? '',edition:archive[s.issue],
      ready:!s.locked && finished.includes(s.city+'/'+s.id)
    }]);
    return {city:city.id,name:city.name,entries};
  });
  const complete=(b                      )=>b.entries.length===4 && b.entries.every(e=>e.edition);
  return {columns:boards.filter(complete),board:boards.find(b=>!complete(b))};
}
export function rankAllows(job       ,requires        ) {
  if(!requires)return true;
  const min=ranks.findIndex(r=>r.id===requires);
  return min>=0 && ranks.findIndex(r=>r.id===job)>=min;
}
export function furnitureFor(job       ){return layout.furniture.filter(f=>rankAllows(job,f.rank));}
export function furnishingLine(job       ) {
  const names=Object.entries(collection.furnitureNames).filter(([id])=>layout.furniture.some(f=>f.id===id && f.rank===job));
  return names.length?'这个月添置：'+names.map(([,name])=>name).join('、'):'';
}
export const seedFor=(id       )=>collection.seeds.find(s=>s.id===id);
export const itemFor=(id       )=>collection.items.find(item=>item.id===id);
export function flowerStage(points       ){return points>=9?'bloom':points>=5?'leaves':points>=2?'sprout':'seeded';}
                                                   
                                                                         
                            
                                                                                                      
                                                                                                        
 
const stringList=(v        )         =>Array.isArray(v)?[...new Set(v.filter(s=>typeof s==='string'))]:[];
export function readRoom(raw                                  ,archive          ,pinPending=false)           {
  const room          ={
    pots:layout.pots.map((_,i)=>{
      const p=raw?.pots?.[i];
      return p && seedFor(p.seed) && Number.isSafeInteger(p.points) && p.points>=0?{seed:p.seed,points:p.points}:null;
    }),
    watered:typeof raw?.watered==='string'?raw.watered:'',
    seeds:stringList(raw?.seeds).filter(id=>seedFor(id)),finished:stringList(raw?.finished),cleared:{},
    items:[],seedNotices:stringList(raw?.seedNotices),furnitureSeen:stringList(raw?.furnitureSeen),
    landings:stringList(raw?.landings),firstPin:raw?.firstPin ?? (archive.length>(pinPending?1:0))
  };
  const ids=new Set        (),occupied=new Set        ();
  for(const item of Array.isArray(raw?.items)?raw.items:[]){
    if(!item || typeof item.key!=='string' || ids.has(item.key) || !itemFor(item.type))continue;
    const slot=layout.slots.find(s=>s.id===item.slot && s.accepts.includes(itemFor(item.type) .size));
    const position=slot && !occupied.has(slot.id)?slot.id:null;
    ids.add(item.key);if(position)occupied.add(position);
    room.items.push({key:item.key,type:item.type,slot:position});
  }
  for(const [city,n] of Object.entries(raw?.cleared ?? {}))if(Number.isSafeInteger(n) && n>=0)room.cleared[city]=n;
  for(const city of roomCities){
    const published=roomSections.filter(s=>s.city===city.id && archive[s.issue]);
    room.cleared[city.id]=Math.max(room.cleared[city.id] ?? 0,published.reduce((n,s)=>n+s.levels.length,0));
    for(const s of roomSections.filter(s=>s.city===city.id)){
      if(archive[s.issue] || room.finished.includes(s.city+'/'+s.id))finishSection(room,s.city,s.id);
    }
  }
  return room;
}
function finishSection(room          ,city       ,id       ){
  const key=city+'/'+id;
  if(!room.finished.includes(key))room.finished.push(key);
  const seed=collection.seeds.find(s=>s.city===city && s.section===id);
  if(seed && !room.seeds.includes(seed.id)){
    room.seeds.push(seed.id);
    if(!room.seedNotices.includes(seed.id))room.seedNotices.push(seed.id);
  }
}
export function growFromGame(room          ,game     ,sections                               =roomCities.find(c=>c.id===game.city)?.sections ?? []) {
  const count=Object.keys(game.cleared).length,delta=count-(room.cleared[game.city] ?? 0);
  let changed=false;
  if(delta>0){
    for(const pot of room.pots)if(pot)pot.points+=delta;
    room.cleared[game.city]=count;changed=true;
  }
  for(const s of sections){
    if(!s.levels.length || room.finished.includes(game.city+'/'+s.art))continue;
    if(s.levels.every(id=>Object.hasOwn(game.cleared,id))){finishSection(room,game.city,s.art);changed=true;}
  }
  return changed;
}
export function plantSeed(room          ,index       ,id       ) {
  if(room.pots[index]!==null || !room.seeds.includes(id) || !seedFor(id))return false;
  room.pots[index]={seed:id,points:0};return true;
}
export function localDay(date     ){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function water(room          ,date     ){
  if(room.watered===localDay(date))return 'again';
  if(!room.pots.some(Boolean))return 'empty';
  room.watered=localDay(date);
  for(const pot of room.pots)if(pot)pot.points+=2;
  return 'watered';
}
function accepts(type       ,slot       ,job       ){
  const s=layout.slots.find(s=>s.id===slot),item=itemFor(type);
  return !!s && !!item && rankAllows(job,s.requires) && s.accepts.includes(item.size);
}
export function addDecoration(room          ,key       ,type       ,job       ){
  if(!itemFor(type) || room.items.some(item=>item.key===key))return false;
  const slot=layout.slots.find(s=>accepts(type,s.id,job) && !room.items.some(i=>i.slot===s.id));
  room.items.push({key,type,slot:slot?.id ?? null});
  room.landings.push(key);return true;
}
export function bringGifts(room          ,game     ,job       ){
  let changed=false;
  const packed=game.phase==='sealed'?game.lastCompletedBox?.packed ?? []:[];
  for(const gift of [...game.inventory,...packed]){
    if(itemFor(gift.type)?.giftCity!==game.city)continue;
    if(addDecoration(room,'gift/'+game.city+'/'+gift.type+'/'+gift.id,gift.type,job))changed=true;
  }
  return changed;
}
export function harvest(room          ,index       ,job       ){
  const p=room.pots[index];
  if(!p || flowerStage(p.points)!=='bloom')return false;
  const type=seedFor(p.seed) .decoration;
  let n=room.items.length+1;
  while(room.items.some(i=>i.key==='flower/'+n))n++;
  if(!addDecoration(room,'flower/'+n,type,job))return false;
  room.pots[index]=null;return true;
}
export function canPlace(room          ,key       ,to       ,job       ){
  const item=room.items.find(i=>i.key===key),other=room.items.find(i=>i.slot===to);
  return !!item && accepts(item.type,to,job) && (!other || !item.slot || accepts(other.type,item.slot,job));
}
export function moveDecoration(room          ,key       ,to            ,job       ){
  const item=room.items.find(i=>i.key===key);
  if(!item || item.slot===to || (to && !canPlace(room,key,to,job)))return false;
  const other=to?room.items.find(i=>i.slot===to):undefined;
  if(other)other.slot=item.slot;
  item.slot=to;return true;
}
