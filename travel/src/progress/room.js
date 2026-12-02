(function(root,make){
  if(typeof module==='object')module.exports=make(require('../../data/cities'),require('../../data/economy'));
  else root.TravelRoom=make(root.TravelData,root.TravelMoney);
})(this,function(C,E){
  function types(s,surface){return Object.keys(s.collection).filter(id=>C.items[id].surface===surface);}
  // Slot zero is drawn at the center; other slots alternate left and right.
  function arrange(s,surface){
    const sorted=types(s,surface).sort((a,b)=>C.items[b].rank-C.items[a].rank||a.localeCompare(b));
    const fav=s.room.favorites[surface];
    if(fav&&sorted.includes(fav)){sorted.splice(sorted.indexOf(fav),1);sorted.unshift(fav);}
    s.room[surface]=sorted.slice(0,E.capacity[surface]);
  }
  function add(s,loot){
    const changed=new Set();
    for(const [id,count] of Object.entries(loot)){
      if(!s.collection[id])changed.add(C.items[id].surface);
      s.collection[id]=(s.collection[id]||0)+count;
    }
    for(const surface of changed)arrange(s,surface);
  }
  function favorite(s,surface,id){
    if(!types(s,surface).includes(id))return false;
    s.room.favorites[surface]=s.room.favorites[surface]===id?null:id;
    arrange(s,surface);return true;
  }
  function cabinet(s,surface){return types(s,surface).filter(id=>!s.room[surface].includes(id));}
  function swap(s,surface,id,out){
    const i=s.room[surface].indexOf(out);
    if(i<0||s.room.favorites[surface]===out||!cabinet(s,surface).includes(id))return false;
    s.room[surface][i]=id;return true;
  }
  function rate(s){
    return E.baseHourly+Object.keys(s.collection).reduce((n,id)=>n+E.hourlyBonus[id==='maple'?'maple':C.levels.slice(0,5).some(L=>L.pieces.some(it=>it.type===id))?'qingwan':'suzhou'],0);
  }
  return {add,arrange,swap,favorite,cabinet,rate};
});
