const policy = {"start":3,"floor":1,"perPosted":1,"freeSplits":1,"excessPenaltyTable":[0,1,2]};
import { openBag, packAction } from './packing.js';
                                                                             

                                                                                          
                                                                                          

function tripGift(rules       , pieces                )                      {
  const item = pieces.find(p => rules.items[p.type].role === 'gift');
  return item ? [item.id, item.type] : null;
}

export function startGame(rules       , level        , arrival          = {})       {
  const variant = arrival.variant ?? 'ordinary';
  const pieces = openBag(rules, level, variant, arrival.carriedGift);
  const remainingMs = arrival.remainingMs ?? rules.economy.dayMs;
  if (!Number.isFinite(remainingMs) || remainingMs < 0) throw Error('剩余时间无效');
  return {
    revision: 0, trip: 1, run: 1, city: rules.levels[level].city, level, variant,
    phase: remainingMs === 0 ? 'renew-or-home' : 'packing', splitCount: 0, held: null, pieces, remainingMs,
    homeBox: [], lastCompletedBox: null, ledger: [], inventory: (arrival.inventory ?? []).map(p => ({ ...p })),
    wallet: arrival.wallet ?? 0, startupPaid: arrival.startupPaid ?? false, cleared: { ...arrival.cleared },
    pendingUnique: [...(arrival.pendingUnique ?? [])], claimedUnique: [...(arrival.claimedUnique ?? [])],
    carriedGift: tripGift(rules, pieces)
  };
}

export function scoreBox(splits        , posted        ) {
  const excess = Math.max(0, splits - policy.freeSplits);
  const penalty = policy.excessPenaltyTable[Math.min(excess, policy.excessPenaltyTable.length - 1)];
  return Math.max(policy.floor, policy.start - posted * policy.perPosted - penalty);
}

export function nextLevel(rules       , game      ) {
  return rules.chapters[game.city].levels.find(level => !Object.hasOwn(game.cleared, level)) ?? null;
}

export function stayOptions(rules       , game      ) {
  return { choices: game.phase === 'renew-or-home' ? ['renew', 'home'] : [],
    canRenew: game.phase === 'renew-or-home' && game.wallet >= rules.economy.nightCost };
}

function record(g      , entry                    ) {
  g.wallet += entry.amount;
  g.ledger.push({ ...entry, run: g.run });
}

function unused(g      , receipt        ) {
  return Boolean(receipt) && !g.ledger.some(e => e.receipt === receipt);
}

function ordinary(rules       , type        ) {
  return rules.items[type].role === 'ordinary' && (rules.items[type].sellPrice ?? 0) > 0;
}

function seal(rules       , g      ) {
  if (g.phase !== 'packing' || g.held || g.pieces.some(p => p.place === 'bag')) return false;
  const packed = g.pieces.filter(p => p.pose).map(p => ({ id: p.id, type: p.type, run: g.run, pose: { ...p.pose  } }));
  const posted = g.pieces.filter(p => p.place === 'post').map(p => ({ id: p.id, type: p.type, run: g.run }));
  const stars = scoreBox(g.splitCount, posted.length);
  const best = g.cleared[g.level] ?? 0;
  g.lastCompletedBox = { packed, posted, stars, newRecord: stars>best, run: g.run, level: g.level, adClaimed: [] };
  g.phase = 'sealed';
  g.cleared[g.level] = Math.max(best, stars);
  record(g, { reason: 'seal', level: g.level, stars, amount: 0 });
  if (g.level === rules.economy.startupLevel && !g.startupPaid) {
    record(g, { reason: 'startup', amount: rules.economy.startupFunds });
    g.startupPaid = true;
  }
  for (const reward of rules.rewards) {
    if (reward.region !== (rules.levels[g.level].region ?? g.city) || g.claimedUnique.includes(reward.id)) continue;
    if ((g.cleared[reward.requires.level] ?? 0) >= reward.requires.stars && !g.pendingUnique.includes(reward.id)) {
      g.pendingUnique.push(reward.id);
    }
    if (g.level === reward.checkout && g.pendingUnique.includes(reward.id)) {
      g.pendingUnique = g.pendingUnique.filter(id => id !== reward.id);
      g.claimedUnique.push(reward.id);
      record(g, { reason: 'reward', reward: reward.id, amount: 0 });
    }
  }
  return true;
}

function receive(g      , asset       , reason               , receipt         ) {
  g.inventory.push(asset);
  record(g, { reason, asset, amount: 0, ...(receipt ? { receipt } : {}) });
}

function perform(rules       , g      , action        ) {
  const economy = rules.economy;
  switch (action[0]) {
    case 'elapse': return false; // Accounted before the action, including ties at the deadline.
    case 'seal': return seal(rules, g);
    case 'adRecall': {
      const [, id, result, receipt] = action, box = g.lastCompletedBox;
      if (g.phase !== 'sealed' || !box || result !== 'completed' || !unused(g, receipt) || box.adClaimed.includes(id)) return false;
      const asset = box.posted.find(p => p.id === id);
      if (!asset || !ordinary(rules, asset.type)) return false;
      box.adClaimed.push(id);
      receive(g, asset, 'ad', receipt);
      return true;
    }
    case 'renew':
      if (!stayOptions(rules, g).canRenew || !unused(g, action[1])) return false;
      record(g, { reason: 'renew', amount: 0 - economy.nightCost, receipt: action[1] });
      g.remainingMs = economy.dayMs;
      g.phase = 'packing';
      return true;
    case 'advance':
    case 'selectLevel':
    case 'revisit': {
      const revisit = g.phase === 'home';
      const next = nextLevel(rules, g);
      let level = next;
      if (action[0] === 'selectLevel') {
        level = action[1];
        if (g.phase === 'renew-or-home' || !rules.chapters[g.city].levels.includes(level) ||
            (level !== next && !Object.hasOwn(g.cleared,level)) ||
            (g.phase === 'packing' && g.level === level)) return false;
      } else if (g.phase !== (action[0] === 'revisit' ? 'home' : 'sealed')) return false;
      if (!level || (revisit && g.wallet < economy.revisitFare)) return false;
      g.run++;
      if (revisit) {
        g.trip++;
        g.lastCompletedBox = null;
        g.remainingMs = economy.dayMs;
        record(g, { reason: 'fare', amount: 0 - economy.revisitFare });
      }
      g.level = level;
      g.held = null;
      g.splitCount = 0;
      g.madeThisRun = [];
      g.pieces = openBag(rules, level, g.variant, g.carriedGift);
      g.carriedGift = tripGift(rules, g.pieces);
      g.phase = 'packing';
      return true;
    }
    case 'home':
      if (g.phase === 'home') return false;
      g.homeBox = (g.lastCompletedBox?.packed ?? []).map(({ id, type, run }) => ({ id, type, run }));
      for (const asset of g.homeBox) {
        const role = rules.items[asset.type].role;
        if (role === 'unique' || (role === 'gift' && g.inventory.some(p => p.id === asset.id && p.type === asset.type))) continue;
        receive(g, asset, 'home');
      }
      g.pieces = [];
      g.held = null;
      g.phase = 'home';
      return true;
    case 'sell': {
      if (g.phase !== 'home' || !unused(g, action[2])) return false;
      const i = g.inventory.findIndex(p => p.id === action[1] && (action[3] === undefined || p.run === action[3]));
      const asset = g.inventory[i];
      if (!asset || !ordinary(rules, asset.type)) return false;
      g.inventory.splice(i, 1);
      record(g, { reason: 'sale', asset, amount: rules.items[asset.type].sellPrice , receipt: action[2] });
      return true;
    }
    case 'wage':
      if (g.phase !== 'home' || !Number.isSafeInteger(action[1]) || action[1] <= 0 || !unused(g, action[2])) return false;
      record(g, { reason: 'wage', amount: action[1] * economy.wagePerHour, receipt: action[2] });
      return true;
    default: return g.phase === 'packing' && packAction(rules, g, action);
  }
}

                           
                     
                                                                          
               
 

/** Supply monotonic elapsed time since the previous boundary. The caller owns the clock.
 * State is one transaction; a rejected action with no elapsed time returns the original object. */
export function act(rules       , game      , action        , interval           = {})       {
  if (interval.run !== undefined && interval.run !== game.run) return game;
  const elapsed = action[0] === 'elapse' ? action[1] : interval.elapsedMs ?? 0;
  if (!Number.isFinite(elapsed) || elapsed < 0) return game;
  const foreground = !interval.activity || interval.activity === 'foreground';
  const ticking = foreground && game.phase === 'packing' && elapsed > 0;
  const remainingMs = ticking ? Math.max(0, game.remainingMs - elapsed) : game.remainingMs;
  if (ticking && remainingMs === 0) {
    return { ...game, phase: 'renew-or-home', remainingMs, held: null, revision: game.revision + 1 };
  }
  if (action[0] === 'elapse') return ticking ? { ...game, remainingMs, revision: game.revision + 1 } : game;
  if (!foreground && action[0] !== 'adRecall') return game;
  const draft       = JSON.parse(JSON.stringify(game));
  draft.remainingMs = remainingMs;
  const accepted = perform(rules, draft, action);
  if (!accepted && !ticking) return game;
  draft.revision++;
  return draft;
}
