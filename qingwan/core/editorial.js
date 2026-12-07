const editorial = {"issues":[{"section":"早市篇","title":"系在摊头的红绳","readers":8000,"letters":["铜铃一响，我就知道阿婆出摊了。","我也给女儿的车篮系了红绳。"],"home":["market-home"],"promotion":"assistant-editor","reward":"编辑部篇开启 · 小满会来找你","city":"qingwan","sectionId":"market","number":1,"office":"office-1","destination":"manuscript"},{"section":"灯塔篇","title":"守塔人的铃铛","readers":15000,"letters":["钥匙扣叮当响，像爸爸回家开门。"],"home":["lighthouse-home"],"city":"qingwan","sectionId":"lighthouse","number":2,"office":"office-2","destination":"pouch"},{"section":"夜市篇","title":"掌心里的一盏灯","readers":21000,"letters":["爷爷糊的小花灯，原来还有人记得。"],"home":["night-market-home"],"city":"qingwan","sectionId":"night-market","number":3,"office":"office-3","destination":"pouch"},{"section":"渡轮篇","title":"夹在末班船的那一页","readers":58000,"letters":["船舵书签还夹在我离乡那天。","看见那枚铜舵，我给家里打了电话。"],"home":["ferry-evening","ferry-home"],"promotion":"editor","reward":"晴湾四期收齐 · 下一站由你定","city":"qingwan","sectionId":"ferry","number":4,"office":"office-4","destination":"pouch","cover":"ferry-cover"},{"city":"suzhou","sectionId":"pingjiang","section":"平江路","number":1,"title":"水巷里的第一盏茶","readers":66000,"office":"suzhou-office-5","letters":["原来碧螺春要用温水泡，我泡了十年滚水。"],"home":[],"destination":"pouch"},{"city":"suzhou","sectionId":"guanqian","section":"观前街","number":2,"title":"一碗头汤面","readers":103000,"office":"suzhou-office-6","letters":["看完连夜买票去苏州，秃黄油真的只能拌面！"],"home":[],"destination":"pouch"},{"city":"suzhou","sectionId":"zhuozheng","section":"拙政园","number":3,"title":"同一扇窗","readers":128000,"letters":["我外婆说，三十年前她就是在这扇窗前拍的照片。"],"requiredPhoto":"photo-fan-window","archivePhoto":"old-photo-fan-window","office":"suzhou-office-7","home":[],"destination":"pouch"},{"city":"suzhou","sectionId":"tianping","section":"天平山","number":4,"title":"一片红枫","readers":156000,"letters":["黄酒要温、冬酿不能煮，这个我记住了！"],"promotion":"senior-editor","reward":"游记栏目有了自己的刊头","office":"suzhou-office-8","home":["suzhou-finale"],"destination":"pouch"}],"people":[{"id":"gu","name":"顾长海","role":"主编","thought":"他还留着那期老封面。","story":"office-report"},{"id":"xiaoman","name":"林小满","role":"美编","thought":"她要给我排最好看的版。","story":"office-1"},{"id":"majun","name":"马骏","role":"老编辑","thought":"又把校对推给我了。","story":"office-1"},{"id":"shenli","name":"沈砺","role":"执行主编","thought":"她也盯着那条五万的线。","story":"office-3"}]};
const jobs = [{"id":"intern-editor","name":"实习编辑","hourlyWage":10},{"id":"assistant-editor","name":"助理编辑","hourlyWage":12},{"id":"editor","name":"编辑","hourlyWage":15},{"id":"senior-editor","name":"资深编辑"},{"id":"column-chief","name":"栏目主编"},{"id":"lead-writer","name":"主笔"},{"id":"department-head","name":"编辑部主任"},{"id":"deputy-chief","name":"副主编"},{"id":"executive-chief","name":"执行主编"},{"id":"chief-editor","name":"主编"},{"id":"editor-in-chief","name":"总编"}];
const suzhou = {"id":"suzhou","name":"苏州","stop":"平江路","levels":["pingjiang-1","pingjiang-2","pingjiang-3","pingjiang-4","pingjiang-5","guanqian-1","guanqian-2","guanqian-3","guanqian-4","guanqian-5","zhuozheng-1","zhuozheng-2","zhuozheng-3","zhuozheng-4","zhuozheng-5","tianping-1","tianping-2","tianping-3","tianping-4","tianping-5"],"kinds":["cook","photo","load","custom-right","custom-wrong"],"sections":[{"art":"pingjiang","name":"平江路","levels":["pingjiang-1","pingjiang-2","pingjiang-3","pingjiang-4","pingjiang-5"],"card":"stamp-card-pingjiang","stamp":"stamp-pingjiang-clear","gold":"stamp-pingjiang-gold","background":"bg-pingjiang","souvenir":"souvenir-canopy-boat","souvenirName":"白篷小摇橹船摆件","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["biluochun-glass","biluochun-tin","cat-gift-fish-plush","film-pack","jitoumi-raw","jitoumi-sweet","oil-paper-umbrella","osmanthus-cake","photo-boat-pingjiang","pingtan-duo","pingtan-pipa","pingtan-sanxian","polaroid-camera","polaroid-empty","postcard-album","postcard-album-filled","postcard-pingjiang","red-bean-porridge","rock-sugar-water","su-fan","warm-water-kettle","white-canopy-boat"]},{"art":"guanqian","name":"观前街","levels":["guanqian-1","guanqian-2","guanqian-3","guanqian-4","guanqian-5"],"card":"stamp-card-guanqian","stamp":"stamp-guanqian-clear","gold":"stamp-guanqian-gold","background":"bg-guanqian","souvenir":"souvenir-taohuawu-magnet","souvenirName":"桃花坞木版年画冰箱贴","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["aruan-note","baoyu","cat-gift-bamboo-ball","egg-pan","fresh-meat-mooncake","lard-nian-gao","menrou","nian-gao-fried","noodle-baoyu","noodle-dry","noodle-menrou","noodle-red-soup","noodle-tuhuangyou","noodle-white-soup","noodle-xiaren","odd-baoyu-white","odd-menrou-cold","odd-nian-gao-boiled","odd-soup-tuhuangyou","odd-xiaren-red","pine-nut-candy","soup-pot","tuhuangyou","xiaren"]},{"art":"zhuozheng","name":"拙政园","levels":["zhuozheng-1","zhuozheng-2","zhuozheng-3","zhuozheng-4","zhuozheng-5"],"card":"stamp-card-zhuozheng","stamp":"stamp-zhuozheng-clear","gold":"stamp-zhuozheng-gold","background":"bg-zhuozheng","souvenir":"souvenir-window-magnet","souvenirName":"花窗冰箱贴","gift":"cat-gift-cattail-cushion","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["liner-fan-window","liner-moon-gate","liner-begonia-window","cat-sleeping-box","fan-sleeve","su-fan-sleeved","plastic-bag","odd-fan-bagged","embroidery-hoop","silk-thread-fine","embroidery-done","fan-window-view","photo-fan-window","garden-tea","garden-tea-set","lotus-pod-dry","cat-gift-cattail-cushion","orange-cat"]},{"art":"tianping","name":"天平山","levels":["tianping-1","tianping-2","tianping-3","tianping-4","tianping-5"],"card":"stamp-card-tianping","stamp":"stamp-tianping-clear","gold":"stamp-tianping-gold","background":"bg-tianping","backgroundLift":14,"souvenir":"souvenir-maple-dome","souvenirName":"红枫标本玻璃罩","gift":"cat-gift-maple-mat","slots":[0.19,0.356,0.521,0.684,0.848],"slotY":0.675,"assets":["maple-leaf","ginkgo-leaf","leaf-press-book","leaf-specimen","maple-pond","photo-maple-pond","maple-fruit","youle-bookmark","hairy-crab","ginger-vinegar","crab-steamed","yellow-wine","wine-warmer","yellow-wine-warm","iced-beer","dongniang","dried-osmanthus","dongniang-osmanthus","lamb-pot","green-garlic","lamb-soup","zaoni-mabing","haitang-cake","olive-pit-boat","odd-crab-cold","odd-dongniang-boiled","cat-gift-maple-mat"]}]};
                                                           
                                                               
                                       

// The preview city gave the two locked stops longer IDs. Keep their wall entries in place across the merge.
export const issues=editorial.issues.map(issue=>issue.city==='suzhou'
  ? {...issue,sectionId:suzhou.sections.find(s=>s.name===issue.section)?.art ?? issue.sectionId} : issue);
export const staff=editorial.people;
export const ranks=jobs;
export const officeStory=(index       )=>issues[index]?.office;
export const rankName=(id       )=>ranks.find(rank=>rank.id===id) .name;
export const badgeArt=(id       )=>'desk-badge-'+id;
                                                             
                             
                            
                                                                                                
                                                                                                     
                                   
 
export function assignment(content               ,game     ,index       ,awayGame           ,awayCity      )            {
  const issue=issues[index];
  const destination=issue.destination                        ;
  const section=content.city.sections.find(s=>!s.locked && (s.art===issue.sectionId || s.name===issue.section));
  if(issue.city!==content.city.id || !section){
    // The next city's images and photo recipes are only available after boarding.
    const section={art:issue.sectionId,name:issue.section,souvenir:'',souvenirName:''};
    const levels=issue.requiredPhoto && awayGame?.city===issue.city && awayCity?.id===issue.city
      ? awayCity.sections.find(s=>s.name===issue.section)?.levels ?? [] : [];
    const finished=levels.length>0 && levels.every(id=>Object.hasOwn(awayGame .cleared,id));
    const missingPhotoLevel=finished && issue.requiredPhoto && !awayGame?.photosByLevel?.[levels[1]]?.includes(issue.requiredPhoto)?levels[1]:undefined;
    return {issue:index,available:false,section,possible:[],photos:[],cleared:0,finished,owned:false,needed:0,destination,missingPhotoLevel};
  }
  const possible=[...new Set(section.levels.flatMap(id=>content.levels[id].recipes.filter(r=>r.kind==='photo').map(r=>r.result)))];
  const shots=new Set(section.levels.flatMap(id=>game.photosByLevel?.[id] ?? []));
  const cleared=section.levels.filter(id=>Object.hasOwn(game.cleared,id)).length;
  const finished=cleared===section.levels.length;
  const required=issue.requiredPhoto;
  const photoLevel=section.levels[1];
  const missingPhotoLevel=required && !game.photosByLevel?.[photoLevel]?.includes(required) ? photoLevel : undefined;
  const photos=possible.filter(id=>shots.has(id) && !(missingPhotoLevel && id===required));
  return {issue:index,available:true,section,possible,photos,cleared,finished,owned:finished || game.claimedUnique.includes(section.souvenir),
    needed:finished?photos.length+Number(!!missingPhotoLevel):possible.length,destination,missingPhotoLevel}         ;
}
// A completed route brings its subject home even when its three-star stamp was missed.
export function receiveSubject(game     ,task           )      {
  const id=task.section.souvenir;
  if (!task.finished || game.claimedUnique.includes(id)) return game;
  return {...game,revision:game.revision+1,claimedUnique:[...game.claimedUnique,id],
    pendingUnique:game.pendingUnique.filter(item=>item!==id),
    ledger:[...game.ledger,{reason:'reward',reward:id,amount:0,run:game.run}]};
}
export function progressLine(task           ,index       ) {
  if(task.missingPhotoLevel && task.finished)return '需补拍 · 第 12 关扇窗照片';
  const subject=issues[index].section+' · 纪念品 '+Number(task.owned)+'/1';
  return task.possible.length ? subject+' · 照片 '+task.photos.length+'/'+task.needed : subject;
}
