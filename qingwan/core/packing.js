import { fits, footprint, freeMap, turnInPlace } from './geometry.js';
                                                                                       
                                          

export function openBag(rules       , levelId        , variant         , carriedGift                 = null)          {
  const level = rules.levels[levelId];
  const ids = new Set        ();
  const refs = [...level.bag, ...(level.variants?.[variant] ?? [])];
  if (variant === 'gift' && carriedGift) {
    const index = refs.findIndex(([,type]) => rules.items[type].role === 'gift');
    if (index < 0) refs.push(carriedGift);
    else refs[index] = carriedGift;
  }
  return refs.map(([id, type]) => {
    if (ids.has(id) || !rules.items[type]) throw Error('重复实例或未知物件 ' + id);
    ids.add(id);
    return { id, type, place: 'bag', pose: null, paper: level.tools?.[type] ?? rules.items[type].paper ?? 0, made: null };
  });
}

export function recipeFor(rules       , game      , from       , to       )                     {
  if (game.phase !== 'packing' || from.id === to.id || from.place === 'post' || to.place === 'post') return;
  const chapter = rules.chapters[game.city], level = rules.levels[game.level];
  return rules.recipes.find(r => chapter.kinds.includes(r.kind) && chapter.recipes.includes(r.id) &&
    level.recipes.includes(r.id) && (!r.keepSource || from.paper > 0) &&
    ((r.from === from.type && r.to === to.type) ||
     (r.order === 'either' && !r.keepSource && r.from === to.type && r.to === from.type)));
}

export function spaceFor(rules       , game      , piece       ) {
  const others = game.pieces.filter(p => p.id !== piece.id && p.pose);
  return freeMap(rules.levels[game.level].box, others.map(p => ({
    ...p.pose , shape: footprint(rules.items[p.type].rows, p.pose .turn)
  })));
}

export function reversible(recipe        ) {
  return recipe.kind !== 'load' && recipe.kind !== 'custom-wrong' && recipe.reversible !== false;
}

export function canSplit(rules       , piece       ) {
  const recipe = piece.made && rules.recipes.find(r => r.id === piece.made .recipe);
  return piece.place !== 'post' && !!recipe && reversible(recipe);
}

export function canPost(rules      , levelId       , p      ) {
  const level=rules.levels[levelId], tools=level.tools ?? {};
  return p.place!=='post' && !Object.hasOwn(tools,p.type) && !rules.recipes.some(r=>
    r.kind==='load' && level.recipes.includes(r.id) && r.to===p.type && Object.hasOwn(tools,r.result));
}

function canPlace(rules       , game      , piece       , pose      ) {
  if (!Number.isInteger(pose.turn) || pose.turn < 0 || pose.turn > 3) return false;
  return fits(spaceFor(rules, game, piece), footprint(rules.items[piece.type].rows, pose.turn), pose.x, pose.y);
}

function inBag(p       )        {
  return { ...p, bagTurn: p.pose?.turn ?? p.bagTurn ?? 0, place: 'bag', pose: null };
}

export function runProducts(game     )          {
  // Older saves retain the finished stickers in the box, without a separate list.
  return game.madeThisRun ?? [...new Set(game.pieces.filter(piece=>piece.made).map(piece=>piece.type))];
}

// Called on a private draft. A committed merge retains the target instance even for an either-order recipe.
export function packAction(rules       , game      , action        ) {
  const p = game.pieces.find(piece => piece.id === action[1]);
  if (!p) return false;
  switch (action[0]) {
    case 'turn': {
      if (p.place === 'post') return false;
      if (p.pose) {
        const pose = turnInPlace(spaceFor(rules, game, p), rules.items[p.type].rows, p.pose, action[2]);
        if (!pose) return false;
        p.pose = pose;
      } else p.bagTurn = ((p.bagTurn ?? 0) + 1) % 4;
      break;
    }
    case 'drag':
      if (p.place === 'post') return false;
      game.held = p.id;
      return true;
    case 'pack': {
      const pose = { x: action[2], y: action[3], turn: action[4] };
      if (p.place === 'post' || !canPlace(rules, game, p, pose)) return false;
      p.place = 'box';
      p.pose = pose;
      break;
    }
    case 'post':
      if (!canPost(rules,game.level,p)) return false;
      p.bagTurn = p.pose?.turn ?? p.bagTurn ?? 0;
      p.place = 'post';
      p.pose = null;
      break;
    case 'recall':
    case 'unpack':
      if (p.place !== (action[0] === 'recall' ? 'post' : 'box')) return false;
      Object.assign(p, inBag(p));
      break;
    case 'merge': {
      const other = game.pieces.find(piece => piece.id === action[2]);
      if (!other) return false;
      const recipe = recipeFor(rules, game, p, other);
      if (!recipe) return false;
      // Both drag directions keep the container instance; the new mask is checked below.
      const reverseLoad = recipe.kind === 'load' && p.type === recipe.to;
      const target = reverseLoad ? p : other, source = reverseLoad ? other : p;
      game.madeThisRun ??= runProducts(game);
      if (!game.madeThisRun.includes(recipe.result)) game.madeThisRun.push(recipe.result);
      const before = inBag(target);
      target.made = { recipe: recipe.id, target: before,
        ...(recipe.keepSource ? { tool: source.id } : { consumed: inBag(source) }) };
      if (recipe.keepSource) source.paper--;
      else game.pieces.splice(game.pieces.indexOf(source), 1);
      if (recipe.kind==='photo') {
        target.bagTurn=0;
        if (target.pose) target.pose={...target.pose,turn:0};
        game.photosByLevel ??= {};
        const local = game.photosByLevel[game.level] ??= [];
        if (!local.includes(recipe.result)) local.push(recipe.result);
        game.photos ??= [];
        if (!game.photos.includes(recipe.result)) game.photos.push(recipe.result);
      }
      target.type = recipe.result;
      target.paper = (recipe.kind === 'load' ? rules.levels[game.level].tools?.[target.type] : undefined)
        ?? rules.items[recipe.result].paper ?? 0;
      if (target.pose && !canPlace(rules, game, target, target.pose)) Object.assign(target, inBag(target));
      break;
    }
    case 'split': {
      const made = p.made;
      if (!made || !canSplit(rules,p)) return false;
      game.madeThisRun ??= runProducts(game);
      Object.assign(p, made.target);
      if (made.consumed) game.pieces.push(made.consumed);
      game.splitCount++;
      break;
    }
    default: return false;
  }
  game.held = null;
  return true;
}
