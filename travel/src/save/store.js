(function(root,make){
  if(typeof module==='object')module.exports=make(require('../progress/game'));else root.TravelStore=make(root.TravelGame);
})(this,function(G){
  'use strict';
  function create(port,clock=Date.now,ready=true){
    let state=port.read()||G.fresh(clock()),last=clock(),visible=true,unsavedMs=0;
    let durable=JSON.stringify(state),reading=false;
    function persist(){
      if(!port.write(state)){state=JSON.parse(durable);throw Error('未能存下这一步，请再试一次');}
      durable=JSON.stringify(state);unsavedMs=0;
    }
    function advance(){
      const now=clock(),delta=Math.max(0,now-last);last=now;
      if(visible){G.tick(state,delta,now,ready&&!reading);unsavedMs+=delta;}
    }
    function act(fn){
      advance();const result=fn(state);persist();return result;
    }
    function update(){
      advance();
      if(unsavedMs>=1000)persist();
    }
    function visibility(on){
      if(visible===on)return;
      if(!on){advance();visible=false;}
      else{last=clock();G.online(state,last,true);visible=true;}
      persist();
    }
    G.online(state,last,true);persist();
    return {get state(){return state;},get visible(){return visible;},act,update,visibility,
      reading(on){if(reading!==on){advance();reading=on;}},
      loaded(){advance();ready=true;}};
  }
  return {create};
});
