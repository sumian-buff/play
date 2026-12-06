const editorial = {"issues":[{"section":"早市篇","title":"系在摊头的红绳","readers":8000,"letters":["铜铃一响，我就知道阿婆出摊了。","我也给女儿的车篮系了红绳。"],"home":["market-home"],"promotion":"assistant-editor","reward":"编辑部篇开启 · 小满会来找你","city":"qingwan","sectionId":"market","number":1,"office":"office-1","destination":"manuscript"},{"section":"灯塔篇","title":"守塔人的铃铛","readers":15000,"letters":["钥匙扣叮当响，像爸爸回家开门。"],"home":["lighthouse-home"],"city":"qingwan","sectionId":"lighthouse","number":2,"office":"office-2","destination":"pouch"},{"section":"夜市篇","title":"掌心里的一盏灯","readers":21000,"letters":["爷爷糊的小花灯，原来还有人记得。"],"home":["night-market-home"],"city":"qingwan","sectionId":"night-market","number":3,"office":"office-3","destination":"pouch"},{"section":"渡轮篇","title":"夹在末班船的那一页","readers":58000,"letters":["船舵书签还夹在我离乡那天。","看见那枚铜舵，我给家里打了电话。"],"home":["ferry-evening","ferry-home"],"promotion":"editor","reward":"晴湾四期收齐 · 下一站由你定","city":"qingwan","sectionId":"ferry","number":4,"office":"office-4","destination":"pouch","cover":"ferry-cover"},{"city":"suzhou","sectionId":"pingjiang","section":"平江路","number":1,"title":"水巷里的第一盏茶","readers":66000,"letters":["原来碧螺春要用温水泡，我泡了十年滚水。"],"home":[],"destination":"pouch"},{"city":"suzhou","sectionId":"guanqian","section":"观前街","number":2,"title":"一碗头汤面","readers":103000,"letters":["看完连夜买票去苏州，秃黄油真的只能拌面！"],"home":[],"destination":"pouch"}],"people":[{"id":"gu","name":"顾长海","role":"主编","thought":"他还留着那期老封面。","story":"office-report"},{"id":"xiaoman","name":"林小满","role":"美编","thought":"她要给我排最好看的版。","story":"office-1"},{"id":"majun","name":"马骏","role":"老编辑","thought":"又把校对推给我了。","story":"office-1"},{"id":"shenli","name":"沈砺","role":"执行主编","thought":"她也盯着那条五万的线。","story":"office-3"}]};
const jobs = [{"id":"intern-editor","name":"实习编辑","hourlyWage":10},{"id":"assistant-editor","name":"助理编辑","hourlyWage":12},{"id":"editor","name":"编辑","hourlyWage":15},{"id":"senior-editor","name":"资深编辑"},{"id":"column-chief","name":"栏目主编"},{"id":"lead-writer","name":"主笔"},{"id":"department-head","name":"编辑部主任"},{"id":"deputy-chief","name":"副主编"},{"id":"executive-chief","name":"执行主编"},{"id":"chief-editor","name":"主编"},{"id":"editor-in-chief","name":"总编"}];
                                                     
                                                               
                                       

export const issues=editorial.issues;
export const staff=editorial.people;
export const ranks=jobs;
export const officeStory=(index       )=>issues[index]?.office;
export const rankName=(id       )=>ranks.find(rank=>rank.id===id) .name;
export const badgeArt=(id       )=>'desk-badge-'+id;
                                                             
                             
                                                                                                
                                                                                                     
                                   
 
export function assignment(content               ,game     ,index       )            {
  const issue=issues[index];
  const destination=issue.destination                        ;
  if(issue.city!==content.city.id){
    // The next city's images and photo recipes are only available after boarding.
    const section={art:issue.sectionId,name:issue.section,souvenir:'',souvenirName:''};
    return {issue:index,available:false,section,possible:[],photos:[],cleared:0,finished:false,owned:false,needed:0,destination};
  }
  const section=content.city.sections.find(s=>s.art===issue.sectionId && !s.locked);
  if (!section) throw Error('找不到刊物小节 '+issue.sectionId);
  const possible=[...new Set(section.levels.flatMap(id=>content.levels[id].recipes.filter(r=>r.kind==='photo').map(r=>r.result)))];
  const shots=new Set(section.levels.flatMap(id=>game.photosByLevel?.[id] ?? []));
  const cleared=section.levels.filter(id=>Object.hasOwn(game.cleared,id)).length;
  const finished=cleared===section.levels.length;
  const photos=possible.filter(id=>shots.has(id));
  return {issue:index,available:true,section,possible,photos,cleared,finished,owned:finished || game.claimedUnique.includes(section.souvenir),
    needed:finished?photos.length:possible.length,destination}         ;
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
  const subject=issues[index].section+' · 纪念品 '+Number(task.owned)+'/1';
  return task.possible.length ? subject+' · 照片 '+task.photos.length+'/'+task.needed : subject;
}
