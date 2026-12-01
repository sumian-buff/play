'use strict';

const BakeryMenu = (() => {
  const R = typeof require==='function' ? require('./rules') : Rules;
  const P = typeof require==='function' ? require('./paint') : Paint;
  const back=['close','回到流水线','#d8eacb'];
  const money=n=>P.number(n)+' 金';
  function goal(s) {
    const product=R.batch(s);
    if (!s.route.length) return '画线卖面包开新店！从左上沿虚线拖到右下礼盒';
    if (product.failed) return {
      coal:'烤过头啦！把第三台烤箱拖回架上，改卖焦糖脆包',
      crumb:'甜品切碎了！把切刀移到奶油机和冷冻机之前',
      ice:'面团冻硬啦！把烤箱摆到冷冻机之前',
      batter:'生面团挤成糊啦！把烤箱摆到奶油机之前',
      melt:'奶油遇热化啦！把烤箱移到奶油机之前'
    }[product.kind];
    if (!product.bakes) return '把烤箱接上这条线，卖金面包';
    if (s.shops[1]===0) {
      if (product.cuts<2) return product.cuts ? '再拖一台切刀到烤箱前，一炉变四份' : '攒 15 金，把切刀拖到烤箱前的路上';
      if (s.shops[0]===1) return '攒 180 金，点街上的面包推车，把它变成木屋';
      return '攒 320 金，点中间的空地开草莓奶油屋';
    }
    if (!s.fairs && !s.fair && R.lights(s)===10) return '十盏灯笼亮满了！准备好就点下方「开庙会」';
    if (!product.cream && !product.frozen) return '烤箱后接奶油机，重画线经过中间的黄金砖';
    if (s.shops[1] && !product.gold) return '点擦线重画，绕过桌面正中的黄金砖，每份卖双倍';
    if (!s.shops[2]) return '攒 4,500 金，在街道右侧开雪球冰淇淋站';
    if (!product.frozen) return '甜品最后接冷冻机，绕过右上双喜砖多装一份';
    if (!product.packed) return '把路线绕到右上双喜砖，每批额外多装一份';
    if (!s.shops.includes(3)) return '点店面升档，建一座亮灯的旗舰店';
    if (!R.aura(s) && s.fairs>=2) return '把三家店都升到二档，点亮网红打卡街';
    if (!s.citySeen) return '攒灯笼再开庙会，去看看街尾的下一站';
    return '点后厨机器升级，冲到 5 级有银边！也可换线试新配方';
  }
  function menu(g) {
    const s=g.s,m=g.overlay;if (!m) return null;
    const day=1+R.dayIndex(s.day)-R.dayIndex(s.firstDay);
    const rows=[],actions=[];
    if (m.kind==='settings') return {title:'工坊设置',art:'oven',rows:[['本班出货',P.number(s.boxes-(s.shiftBoxes||0))+' 批']],
      actions:[['records','试玩记录'],['sound','音效 · '+(s.sound?'开':'关')],...(s.route.length?[['shift','收工，再开一班']]:[]),back]};
    if (m.kind==='shift') return {title:'再开一班',art:'hopper',rows:['下一笔接到出口时开始新班，旧线继续营业。'],actions:[['newShift','开始下一班'],back]};
    if (m.kind==='records') return {title:'试玩记录  #'+s.id,art:'gift',rows:[
      ['营业日 / 打开次数','第 '+day+' 天 / '+s.opens+' 次'],
      ['实际游玩日 / 次日回来',s.days.length+' 天 / '+(s.visitDays.some(d=>R.dayIndex(d)===R.dayIndex(s.firstDay)+1)?'是':'尚无记录')],
      ['游玩时长 / 开工班数',(s.seconds/60).toFixed(1)+' 分 / '+s.runs+' 班'],
      ['改线 / 累计出货',s.edits+' 次 / '+P.number(s.boxes)+' 批'],
      ['机器种类 / 入口',R.kinds.filter(k=>s.bought[k] || s.stock[k].length).length+' 种 / Lv.'+(s.level+1)],
      ['首盒草莓糕',s.firstCake?'已出炉':'待出炉'],['最高常速收益',P.speed(s.best)+' 金/秒'],['最高实收一秒',money(s.peak)],
      ['店数 / 三店档位',R.countShops(s)+' 家 / '+s.shops.join(' · ')],['庙会 / 搬城预告',s.fairs+' 场 / '+(s.citySeen?'看过':'未看')],
      ['广告 · 庙会 / 离线 / 大食客',[s.ads.fair,s.ads.offline,s.ads.guest].join(' / ')+' 次'],
      ['旧广告 · 全厂加速 / 跳半小时',s.ads.boost+' / '+s.ads.skip+' 次']
    ],actions:[back]};
    if (m.kind==='store') {
      const i=m.i,shop=R.shops[i],tier=s.shops[i],cost=R.shopCost(s,i);
      rows.push(shop.tip, ['现在',tier?shop.tiers[tier-1]:'待开店']);
      if (i && !s.shops[i-1]) rows.push('先开出'+R.shops[i-1].name);
      else if (tier<3) {
        rows.push(['下一档',shop.tiers[tier]],['手头 / 所需',money(s.coins)+' / '+money(cost)]);
        if (s.coins>=cost) actions.push(['build',tier?'升档装修':'开门营业']);
      } else rows.push('旗舰店已经亮起招牌。');
      return {title:shop.name,art:'shop'+i+'-'+Math.min(3,tier+1),rows,actions:[...actions,back]};
    }
    if (m.kind==='shop') {
      const k=m.type,entry=k==='level',cap=entry && s.level>=R.config.maxLevel;
      const lock=!entry && !R.unlocked(s,k),cost=R.price(s,k);
      rows.push(entry?'让入口更快吐出下一颗面团。':R.config.machines[k].tip);
      if (lock) rows.push('开出'+R.shops[R.config.machines[k].shop].name+'解锁');
      else if (cap) rows.push('入口已达到最快速度。');
      else {
        rows.push(['手头 / 所需',money(s.coins)+' / '+money(cost)]);
        if (s.coins>=cost) actions.push(['buy',entry?'升级入口':'买一台，选格摆放']);
      }
      return {title:entry?'入口提速':R.config.machines[k].name,art:entry?'hopper':k,rows,actions:[...actions,back]};
    }
    if (m.kind==='machine') {
      const n=m.cell,k=s.machines[n],lv=s.levels[n],cost=R.upgradePrice(s,n);
      rows.push(R.config.machines[k].tip,['当前等级','Lv.'+lv],['加工系数',R.factor(lv).toFixed(2)+' → '+R.factor(lv+1).toFixed(2)],
        '5、10、15 级突破，系数分别乘 2、3、4。',['升级所需',money(cost)]);
      if (s.coins>=cost) actions.push(['improve','升级这台机器']);
      return {title:R.config.machines[k].name,art:k,rows,actions:[...actions,['move','搬到另一个格子'],['shelve','收回机器架'],back]};
    }
    if (m.kind==='report') {
      const r=s.report,lead=r.totals.indexOf(Math.max(...r.totals));
      return {title:'庙会大丰收',art:'lantern',color:'#ffca8e',rows:[['本场赚到',money(r.coins)],['卖出招牌甜品',r.signatures+' 份'],
        ['最火爆的小店',R.shops[lead].name],['本场售价','×'+r.mult]],actions:[['takeFair','开心收下'],['ad/fair','本场金币 ×2 · 试玩广告']]};
    }
    if (m.kind==='city') return {title:'下一站：海边城',art:'coast',scene:true,rows:['海风吹慢烤箱一半，冰品售价 ×3。','搬城带走图鉴和永久 2 倍老店名气。','新城金币和机器从头攒。',['本城店面',s.shops.join(' · ')+' 档'],
      ['庙会 / 本城总收入',s.fairs+' 场 / '+money(s.earned)],['最高实收一秒',money(s.peak)],['通关纪念','圆滚滚流水线  #'+s.id]],actions:[['close','留在本城继续营业']]};
    if (m.kind==='second') return {title:'加开 2 号灶台',art:'oven',rows:['开出第 4 家店即可双线同开，产能翻倍！'],actions:[back]};
    if (m.kind==='book') return {title:'甜品图鉴',art:'tower',gallery:true,rows:[],actions:[back]};
    if (m.kind==='recipe') {
      const [id,name,hint,art]=R.book[m.i],seen=R.discovered(s,id);
      return {title:seen?name:'神秘甜品',art:seen?art:'gift',rows:[hint,...(id==='soft'?[['生面糊糊',s.found.batter?'已做出':'待发现'],['化掉奶油饼',s.found.melt?'已做出':'待发现']]:[])],actions:[['book','回到图鉴']]};
    }
    if (m.kind==='guest') return {title:'大食客游街',art:'bear',rows:['请大食客带街坊们一起来买甜品。',['一口气买下',money(Math.floor(R.rate(s)*120))],
      '点亮半条街（5 盏灯），每 3 分钟可请一次。',...(g.now()<s.guestReady?['还要等 '+Math.ceil((s.guestReady-g.now())/1000)+' 秒']:[])],
      actions:[...(R.canAd(s,'guest',g.now())?[['ad/guest','召唤大食客 · 试玩广告']]:[]),back]};
    if (m.kind==='offline') return {title:'离线小金库',art:'gift',rows:[['街坊替你卖了',money(s.offline)],'按离开时的常速营业，最多攒 8 小时。',...(R.lights(s)===10?['街上十盏灯笼已经亮满！']:[])],
      actions:[['collect','直接领取'],['ad/offline','小金库 ×3 · 试玩广告']]};
    if (m.kind==='ad') return {title:'试玩版广告',art:'gift',rows:['这里模拟一段激励视频。',['奖励倒计时',Math.ceil(m.left)+' 秒']],actions:[['cancelAd','放弃奖励']]};
    return null;
  }
  return {menu,goal};
})();
if (typeof module!=='undefined') module.exports=BakeryMenu;
