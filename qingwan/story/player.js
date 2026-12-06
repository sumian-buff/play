                                                       

                                                                                                    
export function createPlayer(story      , output            , finish           ) {
  let index=0, elapsed=0, cueIndex=0, done=false;
  function cues() {
    const sounds=story.shots[index].sounds ?? [];
    while (cueIndex<sounds.length && sounds[cueIndex].at<=elapsed) {
      const cue=sounds[cueIndex++]; output.sound(cue.sound,cue.volume);
    }
  }
  function begin() {
    elapsed=0; cueIndex=0;
    const track=story.shots[index].music;
    if (track!==undefined) output.music(track);
    cues();
  }
  function skip() {
    if (done) return;
    done=true; finish();
  }
  function next() {
    if (done) return;
    if (index+1===story.shots.length) { skip(); return; }
    index++; begin();
  }
  function tick(ms       ) {
    if (done) return;
    elapsed+=Math.max(0,ms);
    cues();
    const hold=story.shots[index].hold;
    if (typeof hold==='number' && elapsed>=hold) next();
  }
  begin();
  return {kind:'shots'         ,story, next,skip,tick, get index(){ return index; }, get elapsed(){ return elapsed; }};
}
                                                     
