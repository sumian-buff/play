(function (root, make) {
  if (typeof module === 'object') module.exports = make();
  else root.BagContent = make();
})(this, function () {
  'use strict';
  const one = [[0, 0]], tall = [[0, 0], [0, 1]], long = [[0, 0], [1, 0]];
  const items = {
    ice:    { name: '小冰块', habit: '想找一瓶汽水吹吹气', shape: one, tilt: -9, mystery: ['柠檬冰', '星星冰'] },
    soda:   { name: '橘子汽水', habit: '最怕被挤，最爱冰凉', shape: tall, tilt: 7, mystery: ['蜜橘汽水', '落日汽水'] },
    cat:    { name: '胖橘', habit: '睡醒前谁也别碰我的鱼', shape: [[0,0],[0,1],[1,1]], tilt: -3, mystery: ['招财橘', '奶油橘'] },
    fish:   { name: '小鱼干', habit: '躲得过冰箱，躲不过猫', shape: long, tilt: -6, mystery: ['黄金鱼干', '蜜汁鱼干'] },
    durian: { name: '小榴莲', habit: '真心想跟大家贴贴', shape: tall, tilt: -9, mystery: ['奶油榴莲', '金枕榴莲'] },
    sock:   { name: '条纹袜', habit: '臭味相投才是朋友', shape: one, tilt: 13, mystery: ['幸运袜', '香芋袜'] },
    clock:  { name: '叮铃钟', habit: '猫咪起床，我就下班', shape: one, tilt: 9, mystery: ['薄荷钟', '旅行钟'] },
    apple:  { name: '小苹果', habit: '做梦都想泡个汽水澡', shape: one, tilt: -8, mystery: ['蜜糖苹果', '晚霞苹果'] }
  };
  // Event order also resolves competing reactions, e.g. a frozen bell cannot wake a cat.
  const reactions = [
    ['hush','ice','clock','冻住铃铛','叮……怎么没声了？',36],
    ['wrap','sock','durian','臭味相投','这味儿，我懂！',42],
    ['wake','clock','cat','叫醒服务','鱼呢？我的梦呢？',-32],
    ['chill','ice','soda','冰镇汽水','透心凉！',45],
    ['feast','fish','cat','猫吞鱼干','这是我的了！',48],
    ['bump','cat','soda','胖肚顶瓶','借过，肚子过不去！',60],
    ['spritz','soda','apple','气泡苹果','咕噜，泡了个甜水澡！',50],
    ['slush','ice','apple','苹果冰沙','我的脸冰红了！',32],
    ['coolfish','ice','fish','冷藏鱼干','新鲜到尾巴都翘了！',26],
    ['snack','apple','cat','饭后甜点','喵，再来一口。',46],
    ['ring','clock','soda','摇摇汽水','铃声把泡泡摇醒啦！',35],
    ['pillow','sock','cat','软袜猫枕','呼噜……别抽走。',30],
    ['smell','durian','*','榴莲来串门','谁把窗户关了？',-18],
    ['lucky','*','*','神秘行李','藏了一颗跳跳糖！',65]
  ].map(([id,a,b,name,line,points]) => ({id,a,b,name,line,points}));
  // Pockets are already packed. Each rectangle is [column,row,width,height].
  // Strings list the actual luggage in tray order. Fixed placements use its index.
  const levels = [
    ['冰镇出发',4,[[2,0,2,4],[0,2,2,2],[1,1,1,1]],'soda ice',[[0,0,0,0]],[130,190]],
    ['胖橘的午餐',4,[[3,0,1,4],[0,2,3,2]],'cat fish apple',[],[200,290]],
    ['气泡野餐',4,[[3,0,1,4],[0,3,3,1]],'ice soda apple cat fish',[],[500,810]],
    ['有味道的旅行',4,[[0,3,4,1]],'durian sock cat fish soda ice apple',[[0,0,0,0]],[620,1050]],
    ['别叫醒胖橘',4,[[0,0,3,1]],'clock cat fish ice apple soda durian sock',[[0,3,0,0]],[750,1300]],
    ['末班冷藏车',5,[[0,0,2,3]],'cat ice fish clock soda durian sock apple ice',[[4,4,1,0]],[920,1550]],
    ['一箱子坏脾气',5,[[0,0,1,4]],'durian soda sock cat fish ice clock apple soda apple',[[0,1,0,0],[6,4,3,0]],[1050,1850]],
    ['全员出逃',5,[],'cat fish ice soda sock durian apple clock cat fish soda',[[0,0,0,0],[5,4,0,0]],[1450,2750]]
  ].map(([name,w,pockets,list,pins,targets],i) => ({
    id:i+1, name,w,h:4,pockets,targets,
    pieces:list.split(' ').map((type,n)=>({id:'p'+n,type})),
    fixed:Object.fromEntries(pins.map(([n,x,y,r])=>['p'+n,{x,y,r}]))
  }));
  function random(seed) {
    return () => { seed = (Math.imul(1664525,seed) + 1013904223) >>> 0; return seed/4294967296; };
  }
  function daily(date, extra=0) {
    const day = Number(date.replace(/-/g,''));
    const pick = random((day ^ Math.imul(extra+1,2654435761))>>>0);
    // A fresh itinerary each day; bonus tickets visit the next case in the route.
    const base = levels[2 + ((day+extra)%6)];
    const flip = pick() < .5;
    const pockets=base.pockets.map(([x,y,w,h])=>flip?[base.w-x-w,base.h-y-h,w,h]:[x,y,w,h]);
    const fixed={};
    for (const [id,p] of Object.entries(base.fixed)) {
      const shape=items[base.pieces.find(it=>it.id===id).type].shape;
      const w=1+Math.max(...shape.map(c=>c[0])), h=1+Math.max(...shape.map(c=>c[1]));
      fixed[id]=flip?{x:base.w-p.x-w,y:base.h-p.y-h,r:2}:{...p};
    }
    const pieces=base.pieces.slice();
    for(let i=pieces.length-1;i>0;i--){const j=Math.floor(pick()*(i+1)); [pieces[i],pieces[j]]=[pieces[j],pieces[i]];}
    return {...base,id:'daily',name:extra?'加开的今日箱':'今日箱子',pockets,fixed,pieces,date,extra};
  }
  return {items,reactions,levels,daily};
});
