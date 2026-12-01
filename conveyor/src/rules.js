'use strict';

const Rules = (() => {
  // All prices are coins. Speed is measured in board cells per second.
  const config = {
    side: 5, baseValue: 3, ovenMultiplier: 2, toastMultiplier: 1.5,
    creamMultiplier: 2, berryMultiplier: 3, failedValue: 2, maxPieces: 4,
    beltSpeed: 3.9, interval: 1.38, levelFactor: 0.82, maxLevel: 6,
    upgradeCost: 52, priceGrowth: 1.85, boost: 5, boostSeconds: 120,
    skipSeconds: 1800, offlineCap: 8 * 3600, adSeconds: 3,
    machines: {
      cut: { name: '切刀', price: 18, tip: '先切再裱花，一份变两份' },
      oven: { name: '烤箱', price: 38, tip: '烤熟翻倍，再烤一次更香' },
      cream: { name: '奶油机', price: 30, tip: '熟面包挤奶油，售价翻倍' },
      berry: { name: '草莓机', price: 66, tip: '奶油上放草莓，售价翻三倍' }
    }
  };
  const kinds = Object.keys(config.machines);
  const guide = [0, 1, 2, 7, 12, 13, 14, 19, 24];
  const adjacent = (a, b) => Math.abs(a % 5 - b % 5) + Math.abs(Math.floor(a / 5) - Math.floor(b / 5)) === 1;
  const cellOK = n => Number.isInteger(n) && n >= 0 && n < 25;
  const valid = path => Array.isArray(path) && path[0] === 0 && path[path.length - 1] === 24 &&
    new Set(path).size === path.length && path.every((n, i) => cellOK(n) && (!i || adjacent(path[i - 1], n)));
  function stroke(path, n) {
    if (!cellOK(n) || (!path.length && n !== 0)) return path;
    if (!path.length) return [0];
    const last = path[path.length - 1];
    if (n === path[path.length - 2]) return path.slice(0, -1);
    return adjacent(last, n) && !path.includes(n) ? path.concat(n) : path;
  }
  function raw() { return { kind: 'dough', unit: config.baseValue, pieces: 1, toasted: false }; }
  function process(item, machine) {
    const p = { ...item };
    if (machine === 'cut') {
      p.pieces = Math.min(config.maxPieces, p.pieces * 2);
      if (['frosted', 'cake'].includes(p.kind)) { p.kind = 'melt'; p.unit = config.failedValue; }
    } else if (machine === 'oven') {
      if (p.kind === 'dough') { p.kind = 'bread'; p.unit *= config.ovenMultiplier; }
      else if (p.kind === 'bread' && !p.toasted) { p.toasted = true; p.unit *= config.toastMultiplier; }
      else if (p.kind === 'frosted' || p.kind === 'cake') { p.kind = 'melt'; p.unit = config.failedValue; }
    } else if (machine === 'cream') {
      if (p.kind === 'bread') { p.kind = 'frosted'; p.unit *= config.creamMultiplier; }
      if (p.kind === 'dough') { p.kind = 'melt'; p.unit = config.failedValue; }
    } else if (machine === 'berry' && p.kind === 'frosted') {
      p.kind = 'cake'; p.unit *= config.berryMultiplier;
    }
    return p;
  }
  const batch = (route, machines) => route.reduce((p, n) => process(p, machines[n]), raw());
  const value = p => p.unit * p.pieces;
  const interval = level => config.interval * Math.pow(config.levelFactor, level);
  function rate(s, route = s.route, machines = s.machines) {
    return valid(route) ? value(batch(route, machines)) / interval(s.level) : 0;
  }
  function dayKey(ms) {
    const d = new Date(ms);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  }
  const dayIndex = key => Math.floor(Date.parse(key + 'T00:00:00Z') / 86400000);
  function daily(key) {
    const menu = [['bread', 1, 18, '香烤小面包'], ['cake', 1, 12, '草莓小蛋糕'], ['frosted', 1, 16, '云朵奶油包'], ['cake', 2, 20, '双份草莓糕']];
    const [kind, pieces, target, name] = menu[(dayIndex(key) % menu.length + menu.length) % menu.length];
    return { key, kind, pieces, target, name, count: 0, claimed: false };
  }
  function fresh(ms, id) {
    const day = dayKey(ms);
    return {
      version: 1, id: String(id).padStart(4, '0'), firstDay: day, days: [day], visitDays: [], opens: 0,
      seconds: 0, runs: 0, edits: 0, boxes: 0, best: 0, ads: { offline: 0, boost: 0, skip: 0 },
      coins: 0, route: [], machines: { 0: 'oven' }, stock: { cut: 0, oven: 0, cream: 0, berry: 0 },
      bought: { cut: 0, oven: 0, cream: 0, berry: 0 }, level: 0, creamGift: false, berryGift: false,
      firstCake: false, boostLeft: 0, offline: 0, savedAt: ms, daily: daily(day), shiftStarted: false, sound: true
    };
  }
  function calendar(s, ms) {
    const day = dayKey(ms);
    return { ...s, days: s.days.includes(day) ? s.days : s.days.concat(day),
      daily: s.daily.key === day ? s.daily : daily(day) };
  }
  function open(s, ms) {
    const elapsed = Math.max(0, (ms - s.savedAt) / 1000);
    const paid = Math.min(elapsed, config.offlineCap);
    const base = rate(s);
    const earned = Math.floor(base * (paid + (config.boost - 1) * Math.min(s.boostLeft, paid)));
    const key = dayKey(ms), visits = s.visitDays || [s.firstDay];
    return { ...calendar(s, ms), visitDays: visits.includes(key) ? visits : visits.concat(key),
      opens: s.opens + 1, offline: s.offline + earned,
      boostLeft: Math.max(0, s.boostLeft - elapsed), savedAt: ms };
  }
  function claimOffline(s, factor = 1) {
    return { ...s, coins: s.coins + s.offline * factor, offline: 0 };
  }
  function recordBest(s) { return { ...s, best: Math.max(s.best, rate(s)) }; }
  function setRoute(s, route) {
    if (!valid(route) || route.join() === s.route.join()) return s;
    const previous = s.route.length ? s.route : (s.erasedRoute || []);
    return recordBest(awardBerry({ ...s, route: route.slice(), erasedRoute: [], runs: s.runs + (s.shiftStarted ? 0 : 1),
      edits: s.edits + (s.shiftStarted && previous.length && previous.join() !== route.join() ? 1 : 0), shiftStarted: true }));
  }
  function newShift(s) { return { ...s, shiftStarted: false, route: [], erasedRoute: [] }; }
  function erase(s) {
    return s.route.length ? { ...s, route: [], erasedRoute: s.route.slice() } : s;
  }
  function shelve(s, cell) {
    const type = s.machines[cell];
    if (!type) return s;
    const machines = { ...s.machines }; delete machines[cell];
    return recordBest({ ...s, machines, stock: { ...s.stock, [type]: s.stock[type] + 1 } });
  }
  function price(s, type) {
    return type === 'level' ? Math.ceil(config.upgradeCost * Math.pow(config.priceGrowth, s.level)) :
      Math.ceil(config.machines[type].price * Math.pow(config.priceGrowth, s.bought[type]));
  }
  function buy(s, type) {
    if ((!kinds.includes(type) && type !== 'level') || (type === 'level' && s.level >= config.maxLevel)) return s;
    const cost = price(s, type);
    if (s.coins < cost) return s;
    if (type === 'level') return recordBest({ ...s, coins: s.coins - cost, level: s.level + 1 });
    return { ...s, coins: s.coins - cost, stock: { ...s.stock, [type]: s.stock[type] + 1 },
      bought: { ...s.bought, [type]: s.bought[type] + 1 } };
  }
  // Put the gift dispenser beside the belt. Prefer a corner that can be rerouted by one square.
  function giftSpot(s, creamCell) {
    const path = s.route;
    const start = Math.max(0, path.indexOf(creamCell));
    for (let i = start; i + 2 < path.length; i++) {
      const other = path[i] + path[i + 2] - path[i + 1];
      if (cellOK(other) && adjacent(other, path[i]) && adjacent(other, path[i + 2]) && !path.includes(other) && !s.machines[other]) return other;
    }
    const cells = Array.from({ length: 25 }, (_, n) => n).filter(n => !s.machines[n] && n !== 24);
    return cells.find(n => !path.includes(n) && path.slice(start).some(p => adjacent(n, p))) ?? cells.find(n => !path.includes(n)) ?? cells.find(n => path.indexOf(n) > start);
  }
  function awardBerry(s) {
    if (s.berryGift || !s.creamGift) return s;
    const creamCell = s.route.find(n => s.machines[n] === 'cream');
    if (creamCell === undefined) return s;
    const spot = giftSpot(s, creamCell);
    return spot === undefined ? { ...s, berryGift: true, stock: { ...s.stock, berry: s.stock.berry + 1 } } :
      { ...s, berryGift: true, machines: { ...s.machines, [spot]: 'berry' } };
  }
  function place(s, type, cell, from = null) {
    if (!kinds.includes(type) || !cellOK(cell) || s.machines[cell]) return s;
    if (from === null ? s.stock[type] < 1 : s.machines[from] !== type) return s;
    const machines = { ...s.machines, [cell]: type }, stock = { ...s.stock };
    if (from === null) stock[type]--; else delete machines[from];
    return recordBest(awardBerry({ ...s, machines, stock }));
  }
  function deliver(s, product) {
    const amount = value(product), d = s.daily;
    const count = product.kind === d.kind && product.pieces >= d.pieces ? Math.min(d.target, d.count + product.pieces) : d.count;
    return { ...s, boxes: s.boxes + 1, coins: s.coins + amount, daily: { ...d, count },
      firstCake: s.firstCake || product.kind === 'cake', creamGift: true,
      stock: s.creamGift ? s.stock : { ...s.stock, cream: s.stock.cream + 1 } };
  }
  function claimOrder(s) {
    if (s.daily.claimed || s.daily.count < s.daily.target) return s;
    return { ...s, boostLeft: s.boostLeft + 30, daily: { ...s.daily, claimed: true } };
  }
  function canSkip(s, type) {
    const gap = price(s, type) - s.coins;
    return rate(s) > 0 && gap > 0 && gap <= Math.ceil(price(s, type) * 0.5);
  }
  function adReward(s, kind) {
    if (kind === 'offline') return claimOffline(s, 3);
    if (kind === 'boost') return { ...s, boostLeft: Math.max(config.boostSeconds, s.boostLeft) };
    if (kind === 'skip') return { ...s, coins: s.coins + Math.floor(rate(s) * config.skipSeconds) };
    return s;
  }
  return { config, kinds, guide, valid, adjacent, stroke, raw, process, batch, value, interval, rate,
    dayKey, dayIndex, daily, fresh, calendar, open, claimOffline, recordBest, setRoute, newShift, price,
    buy, place, shelve, erase, deliver, claimOrder, canSkip, adReward };
})();
if (typeof module !== 'undefined') module.exports = Rules;

