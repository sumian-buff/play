(function (root, make) {
  if (typeof module === 'object') module.exports = make();
  else root.BagContent = make();
})(this, function () {
  'use strict';
  const one = [[0, 0]], tall = [[0, 0], [0, 1]], long = [[0, 0], [1, 0]];
  const items = {
    ice:    { name: '小冰块', habit: '想找一瓶汽水吹吹气', shape: one, tilt: -9 },
    soda:   { name: '橘子汽水', habit: '最怕被挤，最爱冰凉', shape: tall, tilt: 7 },
    cat:    { name: '胖橘', habit: '睡醒前谁也别碰我的鱼', shape: [[0,0],[0,1],[1,1]], tilt: -3 },
    fish:   { name: '小鱼干', habit: '躲得过冰箱，躲不过猫', shape: long, tilt: -6 },
    durian: { name: '小榴莲', habit: '真心想跟大家贴贴', shape: tall, tilt: -9 },
    sock:   { name: '条纹袜', habit: '臭味相投才是朋友', shape: one, tilt: 13 },
    clock:  { name: '叮铃钟', habit: '猫咪起床，我就下班', shape: one, tilt: 9 },
    apple:  { name: '小苹果', habit: '做梦都想泡个汽水澡', shape: one, tilt: -8 }
  };
  const reactions = [
    ['chill','ice','soda','冰镇汽水','透心凉！',100,'谁给橘子汽水开了冷气？'],
    ['feast','cat','fish','猫吞鱼干','这是我的了！',120,'少了两格鱼，多了一圈肚皮。'],
    ['bump','cat','soda','胖肚顶瓶','借过，肚子过不去！',140,'吃饱了再去挤瓶子试试。'],
    ['spritz','soda','apple','气泡苹果','咕噜，泡了个甜水澡！',110,'苹果只肯泡冒泡或冰凉的澡。'],
    ['slush','ice','apple','苹果冰沙','我的脸冰红了！',80,'红扑扑的脸贴了个冰袋。'],
    ['coolfish','ice','fish','冷藏鱼干','新鲜到尾巴都翘了！',70,'鱼干也想住冷藏室。'],
    ['snack','apple','cat','饭后甜点','喵，再来一口。',90,'谁在猫碗里放了水果？'],
    ['ring','clock','soda','摇摇汽水','铃声把泡泡摇醒啦！',90,'瓶盖里藏着一场起床号。'],
    ['pillow','sock','cat','软袜猫枕','呼噜……别抽走。',80,'袜子上怎么全是猫毛？'],
    ['wrap','sock','durian','臭味相投','这味儿，我懂！',130,'找个弹力十足的防臭罩。'],
    ['hush','ice','clock','冻住铃铛','叮……怎么没声了？',90,'冰箱里谁在按贪睡键？'],
    ['muffle','sock','clock','袜套消音','捂严实了，睡懒觉！',80,'给闹铃戴一顶软帽子。'],
    ['platter','apple','fish','海鲜果盘','意外地很搭嘛！',70,'海味拼盘上还缺一口脆甜。'],
    ['smell','durian','*','榴莲串门','谁把窗户关了？',-40,'隔壁没穿袜，大家眼冒金星。'],
    ['wake','clock','cat','吓飞胖橘','鱼呢？我的梦呢？',-50,'猫做的美梦最怕几点钟？']
  ].map(([id,a,b,name,line,points,clue])=>({id,a,b,name,line,points,clue}));
  const reactionEffects={
    chill:'汽水变冰爽，可接力给苹果',
    feast:'胖橘吞鱼，占住鱼干的格子',
    bump:'吃饱的胖橘把汽水顶起泡',
    spritz:'冰爽或起泡的汽水接力给苹果',
    slush:'冰块冻苹果，再接力',
    coolfish:'冰块冻鱼干，再接力',
    snack:'胖橘咬苹果，再接力',
    ring:'闹钟把汽水摇起泡',
    pillow:'胖橘抱住袜子，再接力',
    wrap:'袜子封住榴莲，阻止熏晕',
    hush:'冰块冻住闹钟，阻止吓猫',
    muffle:'袜子套住闹钟，阻止吓猫',
    platter:'苹果和鱼干互相接力',
    smell:'邻居熏晕停传，每件扣 40 分',
    wake:'胖橘吓懵停传，扣 50 分'
  };
  const stickers=[
    ['crystal','双倍冰晶','冰块反应基础分 +80','❄'],
    ['fuse','加冰导火索','冰块反应额外 +1 连爆','ϟ',true],
    ['bag','隔味真空袋','榴莲不再熏晕邻居','袋'],
    ['food','大胃王猫粮','吞鱼后，后续反应得分 ×1.5','鱼',true],
    ['party','气泡派对','汽水激活就起泡，能接苹果','泡'],
    ['ear','静音耳塞','闹钟与猫改为 +100 的好反应','♪'],
    ['boost','多米诺助推','达到 ×5 后，每条边再加 1 连爆','»',true],
    ['twins','双起点贴纸','可指定第二个起点，共用倍率','ϟϟ',true],
    ['wrap','防震泡泡纸','每次同时分叉额外 +250 分','⑂'],
    ['candy','幸运跳跳糖','收尾奖励为最高连爆 ×60 分','糖']
  ].map(([id,name,desc,icon,gold=false])=>({id,name,desc,icon,gold}));
  const stickerById=Object.fromEntries(stickers.map(s=>[s.id,s]));
  function template(id,station,name,w,pockets,list,targets,pins=[],guide=null,starterType=station===2?'sock':'ice'){
    const pieces=list.split(' ').map((type,i)=>({id:'p'+i,type}));
    const fixed=Object.fromEntries(pins.map(([i,x,y,r=0])=>['p'+i,{x,y,r}]));
    return {id,station,name,w,h:4,pockets,pieces,targets,fixed,guide,
      starter:pieces.find(it=>it.type===starterType).id};
  }
  function firstStation(id,name,y,flipped){
    const x=flipped?3:0,catX=flipped?0:2,singleX=flipped?2:1;
    const pockets=[[0,y===0?2:0,4,2],[flipped?0:3,y,1,1]];
    const guide={ice:[[singleX,y],[singleX,y+1]],apple:[[singleX,y+1],[singleX,y]],cat:[[catX,y,flipped?3:0]]};
    return template(id,1,name,4,pockets,'soda ice apple cat',[250,550,900],[[0,x,y]],guide);
  }
  const lessons=[
    lesson(1,'soda','ice soda',[[0,0,1]],[1,1,1],'挨着放，⚡会把劲儿传过去','挨着放就能接力'),
    lesson(2,'apple','ice soda apple',[[0,0,1],[1,1,1]],[2,2,2],'被点亮的才会接着传，越往后分越高',
      '被点亮的才会接着传',[3,2]),
    lesson(3,'fish','cat fish soda',[[0,0,1],[2,3,1]],[1,1,1],'胖橘吃饱会变大，碰到新邻居','胖橘吃饱能碰到新邻居'),
    lesson(4,'sock','ice soda durian sock apple',[[0,0,1],[1,1,1],[2,2,1],[4,1,3]],[3,3,1],
      '臭榴莲会熏晕邻居，用袜子包住它','给榴莲套袜子，接力就通了')
  ];
  function lesson(index,type,list,pins,[piece,x,y],hint,takeaway,wrong){
    const L=template('lesson-'+index,1,'新手旅行',4,[],list,[250,550,900],pins,
      {[type]:[[x,y,0],...(wrong?[[...wrong,0]]:[])]},list.split(' ')[0]);
    return {...L,lesson:{piece:'p'+piece,target:{x,y,r:0},wrong:wrong&&{x:wrong[0],y:wrong[1],r:0},hint,takeaway}};
  }
  const pools=[
    [firstStation('1a','冰镇出发',0,false),firstStation('1b','午后站台',2,true)],
    [template('2a',2,'榴莲过安检',4,[[0,0,4,1],[0,1,2,1]],'sock durian cat clock ice soda',[450,1200,2100],[[5,0,3,1]]),
     template('2b',2,'袜子值班',4,[[0,3,4,1],[2,2,2,1]],'sock durian cat ice clock soda',[450,1200,2100],[[1,0,0,1]])],
    [template('3a',3,'海边野餐',4,[[0,0,4,1]],'ice soda cat fish apple clock sock apple',[800,2200,3800],[[1,3,1]]),
     template('3b',3,'山间汽水铺',4,[[0,3,4,1]],'ice fish cat soda clock apple sock ice',[800,2200,3800])],
    [template('4a',4,'夜市换乘',5,[[0,0,5,1],[4,1,1,1]],'ice clock cat fish soda sock durian apple apple',[1000,2800,4800]),
     template('4b',4,'海风夜班',5,[[0,3,5,1],[0,2,1,1]],'ice clock cat soda fish sock durian apple ice',[1000,2800,4800])],
    [template('5a',5,'环游终点',5,[],'ice cat fish soda sock durian clock apple cat fish soda',[1600,3700,6400]),
     template('5b',5,'落日码头',5,[],'ice fish cat soda apple clock sock cat soda durian durian',[1600,3700,6400])]
  ];
  const levels=pools.flat(),byId=Object.fromEntries(levels.map(l=>[l.id,l]));
  function random(seed){
    return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  }
  function shuffle(list,pick){
    const out=list.slice();
    for(let i=out.length-1;i>0;i--){const j=Math.floor(pick()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
    return out;
  }
  function itinerary(seed){
    const pick=random(seed);return pools.map(pool=>pool[Math.floor(pick()*pool.length)].id);
  }
  function offers(owned,stars,seed,previous=[]){
    // On a refresh, keep unseen choices ahead of previously displayed choices.
    const pick=random(seed),pool=shuffle(stickers.filter(s=>!owned.includes(s.id)),pick);
    pool.sort((a,b)=>Number(previous.includes(a.id))-Number(previous.includes(b.id)));
    const cards=pool.slice(0,3);
    if(stars===3&&!cards.some(s=>s.gold)){
      const rare=pool.find(s=>s.gold);if(rare)cards[2]=rare;
    }
    return cards.map(s=>s.id);
  }
  function daily(date,extra=0){
    const seed=(Number(date.replace(/-/g,''))^Math.imul(extra+1,2654435761))>>>0,pick=random(seed);
    const base=pools[4][Math.floor(pick()*pools[4].length)];
    const pieces=shuffle(base.pieces,pick);
    return {...base,id:'daily',name:extra?'今日特快箱':'今日旅程',date,extra,pieces,
      targets:extra?[2500,4600,7200]:base.targets,initial:shuffle(stickers,pick).slice(0,2).map(s=>s.id),seed};
  }
  return {items,reactions,reactionEffects,stickers,stickerById,pools,levels,byId,lessons,random,itinerary,offers,daily};
});
