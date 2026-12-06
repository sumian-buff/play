import { act } from '../core/game.js';
import { interlocks } from '../core/box.js';
import { fits, footprint, freeMap } from '../core/geometry.js';
                                                           
import { recipeFor } from '../core/packing.js';
                                                                       

export function freePairHint(rules      , game     ) {
  const pieces=game.pieces.filter(p=>p.place!=='post');
  const pair=interlocks(rules,game.level).hint(pieces);
  if (pair) return pair;
  // A marked product may still be in pieces. Highlight its ingredients first.
  for (const id of rules.levels[game.level].recipes) {
    const r=rules.recipes.find(recipe=>recipe.id===id) ;
    if (r.kind==='custom-wrong') continue;
    const a=pieces.find(p=>p.type===r.from), b=pieces.find(p=>p.type===r.to);
    if (a && b && recipeFor(rules,game,a,b)===r) return {pieces:[a.id,b.id],fittings:[]};
  }
  return null;
}

export function atAnswer(piece       , goal        ) {
  return piece.type === goal.type && piece.pose?.x === goal.x && piece.pose.y === goal.y && piece.pose.turn === goal.turn;
}
// Trial the core actions on independent states. As in the prototype, only overlapping stickers
// may return to the bag, and no ingredient or position changes until the whole assist succeeds.
export function nextHint(content                , game      ) {
  const { rules } = content, level = content.levels[game.level];
  if (game.phase !== 'packing' || !game.pieces.some(p => p.place === 'bag')) return null;
  for (const index of new Set([...level.hintOrder,...level.finish.keys()])) {
    const goal = level.finish[index];
    if (game.pieces.some(p => atAnswer(p,goal))) continue;
    const shell = rules.levels[game.level].box, dest = footprint(rules.items[goal.type].rows,goal.turn);
    if (!fits(shell,dest,goal.x,goal.y)) continue;
    const withGoal = freeMap(shell,[{shape:dest,x:goal.x,y:goal.y}]);
    const available = (p       ) => p.place !== 'post' && !level.finish.some(a => atAnswer(p,a));
    // Restrict recipe search to ancestors of this goal. Cooking consumes a piece and photography consumes paper.
    const ingredients = new Set([goal.type]);
    for (const _ of level.recipes) for (const r of level.recipes) {
      if (ingredients.has(r.result)) { ingredients.add(r.from); ingredients.add(r.to); }
    }
                                                         
    function place(state      , mix      )                                 {
      for (const p of state.pieces) {
        if (p.type !== goal.type || !available(p)) continue;
        let draft = state;
        for (const other of state.pieces) {
          if (other.id !== p.id && other.pose &&
              !fits(withGoal,footprint(rules.items[other.type].rows,other.pose.turn),other.pose.x,other.pose.y)) {
            draft = act(rules,draft,['unpack',other.id]);
          }
        }
        const placed = act(rules,draft,['pack',p.id,goal.x,goal.y,goal.turn]);
        if (placed !== draft) return {placed,mix};
      }
      for (const source of state.pieces) for (const target of state.pieces) {
        if (source.place==='post' || !available(target)) continue;
        const recipe = recipeFor(rules,state,source,target);
        if (!recipe || recipe.kind==='custom-wrong' || (!recipe.keepSource && !available(source)) || !ingredients.has(recipe.result)) continue;
        const result = place(act(rules,state,['merge',source.id,target.id]),mix ?? {
          from:source.type,to:target.type,result:recipe.result
        });
        if (result) return result;
      }
      return null;
    }
    const plan = place(game);
    if (plan) return {goal,...plan};
  }
  return null;
}
