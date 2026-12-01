'use strict';

const Rules = (() => {
  const config = {
    side: 5, baseValue: 1, failedValue: 1, beltSpeed: 2.25, interval: 1.4, minInterval: 0.45,
    maxLevel: 9, upgradeCost: 52, priceGrowth: 2.2, upgradeGrowth: 1.15,
    fairSpeed: 4, fairSeconds: 10, laterBatches: 156, offlineCap: 28800, adSeconds: 3,
    machines: {
      cut: { name:'切刀', price:15, shop:0, tip:'裱花、冷冻前切，一批最多切成八份' },
      oven: { name:'烤箱', price:40, shop:0, tip:'烤一次金面包，两次焦糖脆包，三次成炭' },
      cream: { name:'奶油机', price:120, shop:1, tip:'烤熟后挤奶油，每层翻倍，最多三层' },
      berry: { name:'草莓机', price:280, shop:1, tip:'奶油上放草莓，每级 ×2.5，最多两级' },
      freezer: { name:'冷冻机', price:900, shop:2, tip:'冰镇熟甜品 ×3，焦糖脆包直接冰镇有惊喜' }
    }
  };
  const shops = [
    {name:'元气面包铺', short:'面包铺', tiers:['帆布小推车','原木暖灯面包屋','牛角包旗舰店'], costs:[0,180,2200], tip:'熟面包招牌，升档售价 ×2、再 ×2.5'},
    {name:'草莓奶油屋', short:'奶油屋', tiers:['草莓甜品亭','裱花蛋糕店','草莓城堡旗舰店'], costs:[320,1800,12000], tip:'奶油或草莓 ×2.5，人气双倍；解锁黄金砖'},
    {name:'雪球冰淇淋站', short:'冰淇淋站', tiers:['蓝伞雪糕摊','圆顶冰屋','极光冰堡旗舰店'], costs:[4500,18000,48000], tip:'冰品 ×3，三店同卖；解锁双喜砖'}
  ];
  // Each spread is a collectible family. Both soft failures keep individual discovery stamps.
  const book = [
    ['bread','金面包','让面团暖和一次。','bread'], ['crisp','焦糖脆包','金面包还想晒一次太阳。','crisp'],
    ['frosted','云朵奶油包','熟面包戴上云朵帽。','frosted'], ['cake','草莓小蛋糕','草莓喜欢软软的落脚点。','cake'],
    ['tower','双层草莓塔','一颗草莓怎么够？','tower'], ['snow','雪球冰品','给金面包吹吹冷风。','snow'],
    ['sundae','草莓雪顶圣代','让草莓蛋糕去冰柜度假。','sundae'], ['lava','冰火熔岩杯','烤两次的脆包突然掉进冰柜呢？','lava'],
    ['crumb','碎渣渣拼盘','裱好花再切会怎样？','crumb'], ['coal','黑炭委屈包','小面包怕第三个太阳。','coal'],
    ['soft','糊饼姐妹','生面团挤奶油，或挤好奶油再烤。','melt'], ['ice','硬邦邦冰疙瘩','生面团掉进冰柜，咚！','ice']
  ];
  const names = Object.fromEntries(book.map(([id,name])=>[id,name]));
  Object.assign(names,{dough:'小面团',melt:'化掉奶油饼',batter:'生面糊糊'});
  const art = Object.fromEntries(book.map(([id,,,sprite])=>[id,sprite]));
  Object.assign(art,{dough:'dough',melt:'melt',batter:'batter'});
  const kinds = Object.keys(config.machines);
  const guide = [0,1,2,3,8,13,18,23,24];
  const creamRoute=[0,1,2,3,8,7,12,13,18,23,24];
  const coldRoute=[0,1,2,3,4,9,8,7,12,13,18,23,24];
  const adjacent = (a,b) => Math.abs(a%5-b%5)+Math.abs(Math.floor(a/5)-Math.floor(b/5))===1;
  const cellOK = n => Number.isInteger(n) && n>=0 && n<25;
  const valid = p => Array.isArray(p) && p[0]===0 && p[p.length-1]===24 && new Set(p).size===p.length &&
    p.every((v,i)=>cellOK(v) && (!i || adjacent(v,p[i-1])));
  function stroke(path,n) {
    if (!cellOK(n) || (!path.length && n!==0)) return path;
    if (!path.length) return [0];
    if (n===path[path.length-2]) return path.slice(0,-1);
    return adjacent(path[path.length-1],n) && !path.includes(n) ? path.concat(n) : path;
  }
  const countShops = s => s.shops.filter(Boolean).length;
  const aura = s => s.shops.every(t=>t>=2);
  const unlocked = (s,k) => kinds.includes(k) && s.shops[config.machines[k].shop]>0;
  const factor = lv => (1+0.15*(lv-1)) * (lv>=15 ? 4 : lv>=10 ? 3 : lv>=5 ? 2 : 1);
  const interval = level => Math.max(config.minInterval, config.interval / 1.15**level);
  const raw = () => ({kind:'dough',unit:config.baseValue,pieces:1,cuts:0,bakes:0,cream:0,berries:0,frozen:false,failed:false,gold:false,packed:false,last:null});
  function process(item,type,level=1) {
    if (!kinds.includes(type) || item.failed) return item;
    const p = {...item,last:type};
    function fail(kind) { return {...p,kind,failed:true,unit:config.failedValue}; }
    switch(type) {
      case 'cut':
        if (p.cream || p.berries || p.frozen) return fail('crumb');
        if (p.cuts<3) {
          p.cuts++; p.pieces=2**p.cuts + Number(p.packed);
          p.unit*=factor(level)*(level>=5 ? 1.5 : 1);
        }
        break;
      case 'oven':
        if (p.cream) return fail('melt');
        if (p.frozen) return p;
        if (++p.bakes>=3) return fail('coal');
        p.kind=p.bakes===1 ? 'bread' : 'crisp'; p.unit*=2*factor(level); break;
      case 'cream':
        if (!p.bakes) return fail('batter');
        if (!p.frozen && p.cream<3) { p.cream++; if (!p.berries) p.kind='frosted'; p.unit*=2*factor(level); }
        break;
      case 'berry':
        if (p.cream && !p.frozen && p.berries<2) { p.berries++; p.kind=p.berries===1 ? 'cake' : 'tower'; p.unit*=2.5*factor(level); }
        break;
      case 'freezer':
        if (p.frozen) return p;
        p.frozen=true;
        if (!p.bakes) return fail('ice');
        p.kind=p.bakes===2 && item.last==='oven' && !p.cream ? 'lava' : p.berries ? 'sundae' : 'snow';
        p.unit*=(p.kind==='lava' ? 5 : 3)*factor(level); break;
    }
    return p;
  }
  function atCell(s,item,cell,machines=s.machines) {
    let p=process(item,machines[cell],s.levels[cell] || 1);
    if (cell===12 && s.shops[1]) p={...p,gold:true};
    if (cell===4 && s.shops[2]) p={...p,packed:true,pieces:p.pieces+1};
    return p;
  }
  const batch = (s,route=s.route,machines=s.machines) => route.reduce((p,n)=>atCell(s,p,n,machines),raw());
  const value = p => p.unit*p.pieces*(p.gold ? 2 : 1);
  const fairPrice = s => countShops(s)+2;
  function quote(s,p) {
    const lead = !p.failed && p.frozen && s.shops[2] ? 2 : !p.failed && p.cream && s.shops[1] ? 1 : 0;
    const signature = !p.failed && !!p.bakes;
    const base=value(p)*(aura(s)?1.5:1);
    // The lead shop buys the batch. Each other open counter adds a small shared-menu order.
    const shares=s.shops.map((tier,i)=>!tier ? 0 : base*[0,1,2,5][tier]*
      (i===lead ? [1,2.5,3][lead] : 0.10));
    return {lead,signature,shares,amount:shares.reduce((a,b)=>a+b,0)};
  }
  const rate = (s,route=s.route,machines=s.machines) => valid(route) ? quote(s,batch(s,route,machines)).amount/interval(s.level) : 0;
  function recordBest(s) {return {...s,best:Math.max(s.best,rate(s))};}
  function dayKey(ms) {
    const d=new Date(ms);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  const dayIndex=key=>Math.floor(Date.parse(key+'T00:00:00Z')/86400000);
  function fresh(ms,id) {
    const day=dayKey(ms);
    return {version:3,id:String(id).padStart(4,'0'),firstDay:day,day,days:[day],visitDays:[],opens:0,
      seconds:0,runs:0,edits:0,boxes:0,best:0,peak:0,ads:{offline:0,boost:0,skip:0,fair:0,guest:0},
      coins:0,earned:0,route:[],machines:{3:'oven'},levels:{3:1},stock:Object.fromEntries(kinds.map(k=>[k,[]])),
      bought:{cut:0,oven:1,cream:0,berry:0,freezer:0},level:0,shops:[1,0,0],found:{},firstCake:false,
      popularity:0,fairs:0,fair:null,report:null,citySeen:false,guestReady:0,offline:0,offlineSeconds:0,savedAt:ms,shiftStarted:false,sound:true};
  }
  function restore(old,ms,id) {
    if (old?.version === 3 && Array.isArray(old.shops) && old.shops.length === 3 &&
        Array.isArray(old.route) && (!old.route.length || valid(old.route)) &&
        old.levels && old.machines && old.bought && old.found &&
        kinds.every(kind => Array.isArray(old.stock?.[kind]))) return old;
    const s=fresh(ms,old?.id ?? id);
    if (!old) return s;
    for (const k of ['firstDay','days','visitDays','opens','seconds','runs','edits','boxes','best','firstCake','sound'])
      if (old[k]!==undefined) s[k]=old[k];
    return {...s,ads:{...s.ads,...old.ads}};
  }
  function calendar(s,ms) {
    const day=dayKey(ms);return day===s.day ? s : {...s,day,days:s.days.includes(day)?s.days:s.days.concat(day)};
  }
  function open(s,ms) {
    const elapsed = Math.max(0, (ms - s.savedAt) / 1000);
    const day = dayKey(ms);
    const base = rate(s);
    const bankedSeconds = s.offlineSeconds || 0;
    const paidSeconds = base > 0 ? Math.min(elapsed, Math.max(0, config.offlineCap - bankedSeconds)) : 0;
    return {
      ...calendar(s, ms),
      opens: s.opens + 1,
      visitDays: s.visitDays.includes(day) ? s.visitDays : s.visitDays.concat(day),
      offline: s.offline + Math.floor(base * paidSeconds),
      offlineSeconds: bankedSeconds + paidSeconds,
      savedAt: ms,
      popularity: elapsed >= 1800 ? 1 : s.popularity
    };
  }
  const earn = (s, amount) => ({...s, coins: s.coins + amount, earned: s.earned + amount});
  const claimOffline = (s, multiplier = 1) => ({...earn(s, s.offline * multiplier), offline: 0, offlineSeconds: 0});
  function setRoute(s,route) {
    if (!valid(route) || route.join()===s.route.join() && s.shiftStarted) return s;
    return recordBest({...s,route:route.slice(),runs:s.runs+Number(!s.shiftStarted),
      edits:s.edits+Number(s.shiftStarted && s.route.length>0),shiftStarted:true});
  }
  const price=(s,k)=>k==='level' ? Math.ceil(config.upgradeCost*1.15**s.level) :
    Math.ceil(config.machines[k].price*config.priceGrowth**s.bought[k]-1e-9);
  function buy(s,k) {
    if (k==='level' ? s.level>=config.maxLevel : !unlocked(s,k)) return s;
    const cost=price(s,k);if (s.coins<cost) return s;
    if (k==='level') return recordBest({...s,coins:s.coins-cost,level:s.level+1});
    return {...s,coins:s.coins-cost,stock:{...s.stock,[k]:s.stock[k].concat(1)},bought:{...s.bought,[k]:s.bought[k]+1}};
  }
  function place(s,k,cell,from=null) {
    if (!unlocked(s,k) || !cellOK(cell) || s.machines[cell] || (from===null ? !s.stock[k].length : s.machines[from]!==k)) return s;
    const machines={...s.machines},levels={...s.levels},stock={...s.stock};
    let lv;
    if (from===null) {lv=stock[k][0];stock[k]=stock[k].slice(1);}
    else {lv=levels[from];delete machines[from];delete levels[from];}
    machines[cell]=k;levels[cell]=lv;
    return recordBest({...s,machines,levels,stock});
  }
  function shelve(s,cell) {
    const k=s.machines[cell];if (!k) return s;
    const stock={...s.stock,[k]:s.stock[k].concat(s.levels[cell])},machines={...s.machines},levels={...s.levels};
    delete machines[cell];delete levels[cell];return recordBest({...s,machines,levels,stock});
  }
  const upgradePrice=(s,n)=>Math.ceil(config.machines[s.machines[n]].price*0.5*config.upgradeGrowth**(s.levels[n]-1));
  function upgrade(s,n) {
    if (!s.machines[n]) return s;
    const cost=upgradePrice(s,n);if (s.coins<cost) return s;
    return recordBest({...s,coins:s.coins-cost,levels:{...s.levels,[n]:s.levels[n]+1}});
  }
  function shopCost(s,i) {return shops[i]?.costs[s.shops[i]] ?? Infinity;}
  function buildShop(s,i) {
    const cost=shopCost(s,i);if (s.coins<cost || (i>0 && !s.shops[i-1])) return s;
    const tiers=s.shops.slice();tiers[i]++;return recordBest({...s,coins:s.coins-cost,shops:tiers});
  }
  const lights=s=>Math.min(10,Math.floor(s.popularity*10+1e-8));
  function deliver(s, product) {
    const sale = quote(s, product);
    const multiplier = s.fair?.mult || 1;
    const amount = sale.amount * multiplier;
    const normalGain = s.fairs ? 1 / config.laterBatches : 0.9 / 24;
    const popularity = s.popularity + normalGain * (sale.lead === 1 ? 2 : 1);
    const firstLamp = !s.fairs && !s.popularity ? 0.1 : 0;
    const next = {
      ...earn(s, amount),
      boxes: s.boxes + 1,
      found: s.found[product.kind] ? s.found : {...s.found, [product.kind]: true},
      firstCake: s.firstCake || (product.berries > 0 && !product.failed),
      popularity: s.fair ? s.popularity : Math.min(1, Math.max(popularity, firstLamp))
    };
    if (s.fair) {
      next.fair = {
        ...s.fair,
        coins: s.fair.coins + amount,
        signatures: s.fair.signatures + (sale.signature ? product.pieces : 0),
        totals: s.fair.totals.map((total, i) => total + sale.shares[i] * multiplier)
      };
    }
    return next;
  }

  function startFair(s) {
    if (s.fair || s.report || !valid(s.route) || lights(s) < 10) return s;
    return {
      ...s, popularity: 0,
      fair: {left: config.fairSeconds, mult: fairPrice(s), coins: 0, signatures: 0, totals: [0, 0, 0]}
    };
  }

  function elapseFair(s, dt) {
    if (!s.fair) return s;
    const left = s.fair.left - dt;
    if (left > 1e-8) return {...s, fair: {...s.fair, left}};
    return {...s, fairs: s.fairs + 1, fair: null, report: {...s.fair, left: 0}};
  }

  const cityReady = s => s.fairs >= 2 && s.shops.includes(3) && countShops(s) === 3;

  function canAd(s, kind, ms) {
    if (kind === 'offline') return s.offline > 0;
    if (kind === 'fair') return !!s.report;
    return kind === 'guest' && ms >= s.guestReady && !s.fair && rate(s) > 0;
  }

  function adReward(s, kind, ms) {
    if (!canAd(s, kind, ms)) return s;
    if (kind === 'offline') return claimOffline(s, 3);
    if (kind === 'fair') return {...earn(s, s.report.coins), report: null};
    return {
      ...earn(s, Math.floor(rate(s) * 120)),
      popularity: Math.min(1, s.popularity + 0.5),
      guestReady: ms + 180000
    };
  }

  function nearStore(s) {
    return shops.some((shop, i) => {
      const cost = shopCost(s, i);
      return (!i || s.shops[i - 1]) && Number.isFinite(cost) && s.coins < cost && s.coins >= cost * 0.65;
    });
  }
  const discovered=(s,id)=>id==='soft' ? s.found.batter || s.found.melt : !!s.found[id];
  return {config,shops,kinds,names,art,book,guide,creamRoute,coldRoute,nearStore,valid,adjacent,stroke,raw,process,atCell,batch,value,interval,rate,quote,
    factor,unlocked,countShops,aura,fairPrice,lights,dayKey,dayIndex,fresh,restore,calendar,open,claimOffline,
    recordBest,setRoute,price,buy,place,shelve,upgradePrice,upgrade,shopCost,buildShop,deliver,startFair,elapseFair,cityReady,canAd,adReward,discovered};
})();
if (typeof module!=='undefined') module.exports=Rules;
