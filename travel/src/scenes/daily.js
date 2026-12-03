(function(root, make) {
  if (typeof module === 'object') module.exports = make(require('../../data/cities'), require('../../data/economy'), require('../../data/economy-daily'), require('../progress/daily'), require('../progress/game'), require('../progress/room'));
  else root.TravelDailyScenes = make(root.TravelData, root.TravelMoney, root.TravelDailyMoney, root.TravelDaily, root.TravelGame, root.TravelRoom);
})(this, function(C, E, config, Daily, G, Room) {
  'use strict';
  function action(s, id, arg, now, notify) {
    switch (id) {
      case 'market': case 'express':
        if (s.box || (id==='express' && s.trip) || s.scene==='dailyAd') return true;
        if (s.scene!==id) s.dailyReturn = s.scene;
        s.scene = id;
        return true;
      case 'dailyBack':
        if (['express','market'].includes(s.scene)) {
          s.scene = s.dailyReturn || (s.trip ? 'city' : 'home');
          delete s.dailyReturn;
        }
        return true;
      case 'marketBuy':
        if (Daily.buyMarket(s,arg,now)) notify(C.items[arg].name+'已收进'+(s.trip?'返程箱。':'小屋。'));
        return true;
      case 'expressStart':
        Daily.startExpress(s,now);
        return true;
      case 'abandon':
        if (s.scene!=='pause' || !s.box?.express) return false;
        s.box = null;
        s.scene = 'express';
        return true;
      case 'claim': {
        const cash = G.claim(s);
        notify(cash ? '工资到账　+¥'+cash : '在家离线后，工资会存进这里。');
        return true;
      }
      case 'overtime':
        if (!Daily.beginAd(s,'overtime',now)) notify('在家离线满 '+config.overtimeMinHours+' 小时并领薪后，当天可领一次津贴。');
        return true;
      case 'ad':
        Daily.beginAd(s,'extension',now,G.canExtend);
        return true;
      case 'adCancel':
        Daily.cancelAd(s);
        return true;
      case 'adFinish': {
        const kind = s.adPrompt?.kind, before = s.wallet;
        if (Daily.finishAd(s,now,G.more)) notify(kind==='extension' ? '城内时间已增加 '+E.adMs/60000+' 分钟。' : '加班津贴到账　+¥'+(s.wallet-before));
        return true;
      }
      default: return false;
    }
  }
  function draw(d,s,ui,now,drawBase) {
    const {title,button,text,box,sprite,line,paragraph,ink,green,red} = d;
    const back = () => button('dailyBack','返回',48,1168,654,82,'paper');
    if (s.scene==='market') {
      const city = E.cities[Daily.marketCity(s)], offers = Daily.marketOffers(s,now);
      title((city?.name || '')+'  /  清晨市集','明码直购摊',Daily.dayKey(now)+'　·　当地午夜换货');
      text('旅费　¥'+s.wallet,704,54,23,ink,'right',true);
      offers.forEach((offer,i) => {
        const y = 315+i*212, owned = (s.collection[offer.id] || 0)+(s.trip?.loot[offer.id] || 0);
        box(47,y,656,181,'#fff8e7',16,'#c4b195');
        sprite(offer.id,63,y+20,131,137);
        text(C.items[offer.id].name,216,y+50,30,ink,'left',true,435);
        text('已收藏 '+owned+' 件',216,y+100,23,green);
        text('¥'+offer.price,216,y+140,28,red,'left',true);
        const short = s.wallet<offer.price, disabled = offer.sold || short;
        button('marketBuy',offer.sold ? '今日已售' : short ? '旅费不足' : '买下',489,y+89,182,63,disabled?'off':'green',offer.id);
      });
      text('每款每天一件，购买后'+(s.trip?'放进返程箱。':'收进小屋。'),48,1012,24,green);
      back();
      return true;
    }
    if (s.scene==='express') {
      const offer = Daily.expressOffer(s,now), level = offer.level;
      title('晴湾邮局  /  每日班次','今日特快箱',offer.date+'　·　同一个当地日期，同一道题');
      box(49,318,652,486,'#fffae9',18,'#bca384');
      text('当日托运单',81,373,26,green,'left',true);
      text(level.name,80,445,40,ink,'left',true,584);
      line(80,499,671,499,'#d5c5a6',2);
      const pieces = level.pieces.slice(0,4);
      pieces.forEach((it,i) => sprite(it.type,86+i*143,529,121,119));
      text('装好合盖　·　旅费 +¥'+offer.reward,82,731,31,red,'left',true);
      paragraph('每天免费一班，旅居期间也能寄。特快单独结算，普通关卡的星章和展品要在旅行中收集。',53,890,640,24,38);
      button('expressStart',offer.done?'今日已送达':'免费装箱',49,1023,652,85,offer.done?'off':'green');
      back();
      return true;
    }
    if (s.scene==='result' && s.box?.express) {
      const b = s.box;
      title('晴湾邮局  /  特快回执','特快已送达',b.express.date+'　·　'+C.byId[b.id].name);
      text('★'.repeat(b.result.stars)+'☆'.repeat(3-b.result.stars),76,300,51,'#b87a30');
      text(b.result.score+' 分',674,300,52,ink,'right',true);
      box(48,831,654,185,'#fff8e7',17,'#c4b195');
      text('当班运费已入钱包',74,885,26,green);
      text('+¥'+b.reward.express,74,953,43,red,'left',true);
      text('钱包 ¥'+s.wallet,672,953,26,ink,'right');
      button('dismiss','收好回执',48,1093,654,92);
      return true;
    }
    if (s.scene==='dailyAd' && s.adPrompt) {
      const ad = s.adPrompt;
      if (drawBase) drawBase(d,{...s,scene:ad.from},ui,now);
      d.hits.length = 0;
      box(0,0,750,1334,'rgba(55,40,32,.49)',0);
      box(64,432,622,457,'#fff7e5',20,'#bdab8d');
      text('试玩版　·　自愿观看',375,501,25,green,'center',true);
      text('这里将来是广告',375,586,42,ink,'center',true);
      const overtime = ad.kind==='overtime';
      text(overtime?'加班津贴　+'+config.overtimeHours+' 小时工资':'再逛 '+E.adMs/60000+' 分钟',375,662,30,red,'center',true);
      const seconds = Math.max(0, Math.ceil((config.adPreviewMs-now+ad.startedAt)/1000));
      button('adFinish',seconds ? seconds+' 秒后可领' : '完成试玩 · 领取',157,728,436,71,seconds?'off':'green');
      button('adCancel','关闭',264,813,222,56,'paper');
      return true;
    }
    return false;
  }
  return {action,draw};
});
