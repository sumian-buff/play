(function(root, make) {
  if (typeof module === 'object') module.exports = make(require('../../data/cities'), require('../../data/economy'), require('../../data/economy-daily'), require('./room'));
  else root.TravelDaily = make(root.TravelData, root.TravelMoney, root.TravelDailyMoney, root.TravelRoom);
})(this, function(C, E, config, Room) {
  'use strict';
  const hour = 3600000;
  function dayKey(now) {
    const d = new Date(now);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  }
  function calendarDay(now) {
    const d = new Date(now);
    return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  }
  function cityLevels(city) {
    return C.cityLevels ? C.cityLevels(city) : C.levels.filter(l => l.city === city);
  }
  function dailyStats(s) {
    return s.stats.daily ||= {
      marketCount:0, marketSpent:0, expressWins:0, expressEarned:0, replayEarned:0,
      adClicks:{overtime:0,extension:0}, adFinishes:{overtime:0,extension:0}, overtimeEarned:0
    };
  }
  // Distinct ledgers allow an overnight express box to settle for its departure date.
  // A clock turned back cannot reopen a previously exhausted allowance.
  function allowance(s, field, now) {
    const day = dayKey(now), saved = s.daily?.[field];
    return saved?.day === day ? saved : {day, count:0, blocked:Boolean(saved && day < saved.day)};
  }
  function remember(s, field, value) { (s.daily ||= {})[field] = value; }
  function awardReplay(s, id, now=s.seen) {
    const ledger = allowance(s,'replay',now);
    const pay = Math.min(config.replayRewards[id] || 0, config.replayDailyCap-ledger.count);
    if (s.trip || ledger.blocked || pay <= 0) return 0;
    remember(s,'replay',{day:ledger.day,count:ledger.count+pay});
    s.wallet += pay;
    dailyStats(s).replayEarned += pay;
    return pay;
  }

  function expressOffer(s, now) {
    const levels = cityLevels('qingwan'), day = calendarDay(now);
    const level = levels[((day % levels.length) + levels.length) % levels.length];
    const tier = E.highestTier(s);
    return {date:dayKey(now), level, reward:config.expressRewards[tier],
      done:(s.daily?.lastExpress || '') >= dayKey(now)};
  }
  function startExpress(s, now) {
    if (s.scene !== 'express' || s.trip || s.box) return false;
    const {date,level,reward,done} = expressOffer(s,now);
    if (done || !level) return false;
    s.box = {serial:++s.serial, id:level.id, soup:null, start:level.starter,
      placed:{...level.fixed,...level.initial}, result:null, express:{date,reward}};
    s.scene = 'pack';
    return true;
  }
  function settleExpress(s) {
    const b = s.box;
    if (s.scene !== 'show' || !b?.express || !b.result || s.trip) return false;
    const {date,reward} = b.express;
    const pay = (s.daily?.lastExpress || '') < date ? reward : 0;
    if (pay > 0) {
      remember(s,'lastExpress',date);
      s.wallet += pay;
      const stats = dailyStats(s);
      stats.expressEarned += pay;
      stats.expressWins++;
    }
    b.reward = {items:{},sell:[],express:pay};
    s.scene = 'result';
    return true;
  }

  function marketCity(s) {
    return s.trip?.city || s.residence?.city || s.destination || 'suzhou';
  }
  function marketOffers(s, now) {
    const city = marketCity(s), cityData = E.cities[city];
    if (!cityData) return [];
    const materials = new Set(cityLevels(city).flatMap(l => l.pieces.map(p => p.type)));
    const ids = [...materials].filter(id => ['ordinary','fine'].includes(E.itemKind(city,id)));
    if (!ids.length) return [];
    const slots = Math.min(ids.length, config.marketSlots), start = calendarDay(now) * slots % ids.length;
    const ledger = allowance(s,'market',now);
    return Array.from({length:slots}, (_,i) => {
      const id = ids[(start+i+ids.length)%ids.length];
      return {id, price:E.cityPrices(city).market, sold:ledger.blocked || !!ledger.sold?.[city]?.includes(id)};
    });
  }
  function buyMarket(s, id, now) {
    if (s.scene !== 'market') return false;
    const offer = marketOffers(s,now).find(o => o.id===id);
    if (!offer || offer.sold || s.wallet < offer.price) return false;
    const ledger = allowance(s,'market',now), city = marketCity(s);
    const sold = {...ledger.sold,[city]:[...(ledger.sold?.[city] || []),id]};
    remember(s,'market',{day:ledger.day,sold});
    s.wallet -= offer.price;
    if (s.trip) s.trip.loot[id] = (s.trip.loot[id] || 0)+1;
    else Room.add(s,{[id]:1});
    const stats = dailyStats(s);
    stats.marketSpent += offer.price;
    stats.marketCount++;
    return true;
  }

  function qualifyOvertime(s, now, bankedMs, cash) {
    if (!s.trip && !s.residence && cash>0 && bankedMs >= config.overtimeMinHours*hour) {
      remember(s,'eligibleOvertime',dayKey(now));
    }
  }
  function canOvertime(s, now) {
    const ledger = allowance(s,'overtime',now);
    return !s.trip && !s.residence && s.daily?.eligibleOvertime===dayKey(now) &&
      !ledger.blocked && ledger.count < config.overtimePerDay;
  }
  function beginAd(s, kind, now, canExtend) {
    if (s.adPrompt) return false;
    const valid = kind==='overtime' ? s.scene==='home' && canOvertime(s,now) :
      kind==='extension' && ['pause','night'].includes(s.scene) && canExtend(s);
    if (!valid) return false;
    dailyStats(s).adClicks[kind]++;
    s.adPrompt = {kind,from:s.scene,startedAt:now,date:dayKey(now)};
    s.scene = 'dailyAd';
    return true;
  }
  function cancelAd(s) {
    if (s.scene !== 'dailyAd') return false;
    s.scene = s.adPrompt?.from || (s.trip ? 'city' : 'home');
    delete s.adPrompt;
    return true;
  }
  function finishAd(s, now, extendCity) {
    const ad = s.adPrompt;
    if (s.scene!=='dailyAd' || !ad || now-ad.startedAt < config.adPreviewMs) return false;
    cancelAd(s);
    if (ad.kind==='overtime') {
      if (ad.date!==dayKey(now) || !canOvertime(s,now)) return false;
      const ledger = allowance(s,'overtime',now);
      remember(s,'overtime',{day:ledger.day,count:ledger.count+1});
      const pay = Math.floor(Room.rate(s)*config.overtimeHours);
      s.wallet += pay;
      dailyStats(s).overtimeEarned += pay;
      s.stats.ads++;
    } else if (!extendCity(s,true)) return false;
    dailyStats(s).adFinishes[ad.kind]++;
    return true;
  }
  return {dayKey, awardReplay, expressOffer, startExpress, settleExpress, marketCity, marketOffers,
    buyMarket, qualifyOvertime, canOvertime, beginAd, finishAd, cancelAd};
});
