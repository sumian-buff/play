(function(root, make) {
  if (typeof module === 'object') module.exports = make();
  else root.TravelData = make();
})(this, function() {
  'use strict';
  const one = [[0,0]], long = [[0,0],[1,0]], tall = [[0,0],[0,1]], elbow = [[0,0],[0,1],[1,1]];
  // 表面、陈列优先级；同款只占一个展示位置，收藏册记录件数。
  const rows = [
    ['cat','胖橘猫',elbow,'shelf',4], ['soda','冰镇汽水',tall,'shelf',2],
    ['ice','方方冰块',one,'shelf',1], ['fish','香酥小鱼干',one,'wall',1],
    ['apple','脆甜红苹果',one,'shelf',2], ['sock','毛绒家居袜',one,'wall',2],
    ['durian','金枕榴莲',tall,'shelf',3], ['clock','周末小闹钟',one,'shelf',3],
    ['console','掌上游戏机',long,'shelf',4], ['milk','芝士厚奶茶',one,'shelf',3],
    ['tea','碧螺春茶杯',one,'shelf',5], ['cake','桂花糕',one,'shelf',3],
    ['seeds','桂花鸡头米',one,'shelf',4], ['fan','苏扇',long,'wall',7],
    ['umbrella','油纸伞',long,'wall',8], ['pipa','评弹小琵琶',tall,'wall',9],
    ['noodles','苏式面碗',long,'shelf',6], ['pork','焖肉',one,'shelf',3],
    ['friedfish','爆鱼',one,'shelf',3], ['shrimp','虾仁',one,'shelf',3],
    ['roe','秃黄油',one,'shelf',6], ['crab','大闸蟹',one,'shelf',7],
    ['wine','黄酒',one,'shelf',5], ['maple','天平红枫标本玻璃罩',one,'shelf',20]
  ];
  const items = Object.fromEntries(rows.map(([id,name,shape,surface,rank])=>[id,{id,name,shape,surface,rank}]));
  items.seeds.story='初秋鲜剥，冻着留鲜。清水加冰糖和干桂花煮开后，鲜鸡头米只煮一两分钟，不勾芡。';
  items.noodles.story='街坊进门就报浇头。平价面馆多是红汤，白汤、过桥、秃黄油在老字号名店更常见。';
  items.maple.story='11 月中旬到 12 月上旬，天平山脚就能赏枫。拾片落叶封进玻璃罩，留住姑苏晚秋。';
  const redTeaHint='红汤酱香太霸道，怕串了碧螺春的清香。';
  const crabHint='蟹钳太硬扎手，先用黄酒泡成醉蟹更好剥。';
  const orders={
    red:{label:'红汤面', boost:{pork:{multiplier:1.5},friedfish:{multiplier:1.5}},
      hint:'焖肉、爆鱼贴面碗，基础分 ×1.5。茶杯另放。'},
    white:{label:'白汤面', boost:{shrimp:{combo:1}},
      hint:'河虾仁贴面碗，连锁额外 +1。茶杯可以挨着。'},
    dry:{label:'拌面', boost:{roe:{combo:2}},
      hint:'秃黄油小碟单上，贴面碗连锁额外 +2。'}
  };
  const orderIds=Object.keys(orders);
  const pairs = [
    ['ice','durian','冰镇榴莲冻',125,'guard'], ['milk','durian','榴莲芝士饮',120,'guard'],
    ['sock','clock','软袜消音罩',110,'guard'], ['console','clock','戴麦免打扰',115,'guard'],
    ['cat','fish','满足大圆橘',150,'grow'], ['ice','soda','呲啦冰快乐',105],
    ['ice','milk','芝士冰沙杯',100], ['ice','apple','冰镇脆果切',90],
    ['cat','sock','软袜踩奶局',110], ['cat','console','抱猫打通关',120],
    ['console','soda','肥宅双绝',105], ['console','milk','沙发续命组',110],
    ['milk','apple','果茶清甜配',95], ['soda','apple','苹果气泡饮',90], ['fish','soda','宵夜小零嘴',85],
    ['tea','cake','一盏配一糕',115], ['tea','seeds','茶香桂花露',105], ['seeds','cake','桂香双甜',90],
    ['tea','fan','扇底茶香',100], ['fan','umbrella','扇骨伞骨',90], ['fan','pipa','拨弦拂扇',105],
    ['umbrella','pipa','伞下听曲',125], ['tea','pipa','临水听评弹',120], ['umbrella','tea','伞下茶席',105],
    ['noodles','pork','焖肉入面',120], ['noodles','friedfish','爆鱼入面',110],
    ['noodles','shrimp','虾仁入面',105], ['noodles','roe','蟹香拌面',135],
    ['noodles','tea','面后清茶',80], ['wine','crab','黄酒醉蟹',115,'guard'],
    ['wine','tea','茶酒相会',80], ['crab','umbrella','雨打花窗，持螯赏秋',90,'safeCrab']
  ].map(([a,b,name,base,effect])=>({a,b,name,base,effect}));
  const hazards = [
    {from:'durian',to:['cat','soda','sock'],name:'霸道气味弹',points:-45},
    {from:'clock',to:['cat','milk'],name:'周末催命铃',points:-50},
    {from:'crab',to:['*'],name:'蟹钳扎手',points:-45}
  ];
  // 数字/字母是物件下标，# 是夹层，. 是可留白的格子。地图从上往下读。
  function box(id, name, types, layout, pins, hint, extra={}) {
    const pieces = types.split(' ').map((type,i)=>({type,id:i.toString(16)}));
    const fixed={}, pockets=[];
    const footprint = i => layout.flatMap((line,y)=>[...line].flatMap((ch,x)=>ch===i?[[x,y]]:[]));
    for (const id of pins) {
      const cells=footprint(id), x=Math.min(...cells.map(c=>c[0])), y=Math.min(...cells.map(c=>c[1]));
      let offsets=items[pieces.find(p=>p.id===id).type].shape;
      for(let r=0;r<4;r++) {
        if(offsets.length===cells.length && offsets.every(([u,v])=>cells.some(([a,b])=>a===x+u&&b===y+v))) {
          fixed[id]={x,y,r}; break;
        }
        const rotated=offsets.map(([u,v])=>[-v,u]);
        const left=Math.min(...rotated.map(c=>c[0])), top=Math.min(...rotated.map(c=>c[1]));
        offsets=rotated.map(([u,v])=>[u-left,v-top]);
      }
      if(!fixed[id])throw Error('检查固定行李 '+name+' / '+id);
    }
    for(const [x,y] of footprint('#'))pockets.push([x,y,1,1]);
    const city=id[0]==='q'?'qingwan':'suzhou';
    return {id,name,city,pieces,fixed,pockets,hint,w:layout[0].length,h:layout.length,starter:'0',
      sun:city==='qingwan'?[[1,1],[2,2]]:[],...extra};
  }
  const levels=[
    box('q1','楼下橘猫零食铺','ice soda fish cat',['#10#','#123','#.33','####'],'13',
      '把冰块拖到汽水旁，看绿线怎样点亮鱼干和胖橘。',{initial:{'2':{x:2,y:1,r:0}},tutorial:{x:2,y:0,r:0}}),
    box('q2','晚风夜市小吃街','ice soda fish cat apple sock',['014#','312#','335.','####'],'1',
      '鱼干贴着胖橘，胖橘吃饱会占住鱼干那一格，再碰新邻居。'),
    box('q3','转角手作奶茶店','milk durian ice soda apple cat fish',['110#','2334','5.6#','55##'],'15',
      '让冰块或奶茶贴着金枕榴莲，先化解气味，再把接力传出去。'),
    box('q4','阳台午睡太阳角','cat clock sock console milk ice fish soda apple',['01.##','00.##','23374','5687.'],'0174',
      '袜子或掌机贴闹钟就能静音。长按已装物件，再点「设为起点」。',{freeStart:true}),
    box('q5','周末城市野餐坪','ice cat fish soda apple sock durian console milk clock cat',['1.36.','1136a','277aa','45890'],'13694',
      '让胖橘接鱼、闹钟静音、榴莲冰镇，再试试换一个起点。',{freeStart:true}),
    box('s1','平江路 · 临河茶社','tea cake seeds fan umbrella pipa',['0125','3345','#44#'],'35',
      '让茶杯挨着茶点，扇、伞和琵琶也能接力。头一道茶额外加一连。'),
    box('s2','头汤面馆','noodles pork friedfish shrimp roe tea',['012#','0345','..##'],'0',
      '汤面挑红白汤，拌面挑浇头。'),
    box('s3','拙政园 · 花窗','tea umbrella pipa crab wine fan',['0#22','3#11','455.'],'2',
      '茶、伞、琵琶能隔花窗接力。黄酒贴大闸蟹，醉蟹更好剥。',{windows:[[1,0],[1,1]]})
  ];
  const byId=Object.fromEntries(levels.map(l=>[l.id,l])),noodleLevel=byId.s2;
  const orderLevels=Object.fromEntries(orderIds.map(id=>[id,{...noodleLevel,hint:orders[id].hint,
    pieces:id==='dry'?noodleLevel.pieces.map(it=>it.type==='noodles'?{...it,art:'noodles-dry'}:it)
      :noodleLevel.pieces.filter(it=>it.type!=='roe')
  }]));
  function levelFor(id,soup){return id==='s2'&&orderIds.includes(soup)?orderLevels[soup]:byId[id];}
  return {items,pairs,hazards,levels,byId,levelFor,orders,orderIds,redTeaHint,crabHint};
});
