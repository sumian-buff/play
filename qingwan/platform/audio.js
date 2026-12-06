const files = {"music":{"memories":"memories.mp3","trouble":"trouble.mp3","qingwan":"home.mp3","market":"market.mp3","lighthouse":"lighthouse.mp3","night-market":"night-market.mp3","ferry":"ferry.mp3","home":"home.mp3","writing":"writing.mp3"},"effects":{"drop":"drop.wav","latch":"latch.wav","finish":"finish.wav","clear":"clear.wav","promotion":"promotion.wav","star-1":"star-1.wav","star-2":"star-2.wav","star-3":"star-3.wav","cook":"cook.wav","rotate":"rotate.wav","zip":"zip.wav","buzz":"buzz.wav","message":"message.wav","shutter":"shutter.wav","heartbeat":"heartbeat.wav","crowd":"crowd.wav","applause":"applause.wav","wind":"wind.wav","pen":"pen.wav"}};
                                                       

                        
                                                           
 
                                                     
export function createAudio(voice                                       , prime          = () => {}) {
  const tracks=new Map              (), effects=new Map             ();
  const playing=new Set        (), available=new Map               ();
  let wanted            =null, unlocked=false, muted=false, hidden=false;
  function audible() { return unlocked && !muted && !hidden; }
  function resumeMusic() {
    if (!audible() || !wanted) return;
    const path=available.get(wanted);
    if (!path) return;
    let current=tracks.get(wanted);
    if (!current) {
      current=voice(path,true) ?? undefined;
      if (!current) return;
      current.volume=0; tracks.set(wanted,current);
    }
    if (!playing.has(wanted)) { current.play(); playing.add(wanted); }
  }
  function silence() {
    for (const clip of effects.values()) clip.pause();
    for (const name of playing) { const clip=tracks.get(name) ; clip.pause(); clip.volume=0; }
    playing.clear();
  }
  return {
    unlock() { if (!unlocked) { prime(); unlocked=true; resumeMusic(); } },
    library(pack          ,names         ) {
      for (const name of names) available.set(name,pack+'/'+name);
      resumeMusic();
    },
    music(track           ) {
      const file=track && files.music[track];
      if (wanted!==file) { wanted=file; resumeMusic(); }
    },
    mute(value        ) { muted=value; if (muted) silence(); else resumeMusic(); },
    visibility(value        ) { hidden=value; if (hidden) silence(); else resumeMusic(); },
    tick(ms       ) {
      if (!audible()) return;
      const step=Math.max(0,ms)/650;
      for (const name of playing) {
        const clip=tracks.get(name) ;
        clip.volume = name===wanted ? Math.min(1,clip.volume+step) : Math.max(0,clip.volume-step);
        if (name!==wanted && clip.volume===0) { clip.pause(); playing.delete(name); }
      }
    },
    sound(name      , volume=1) {
      if (!audible()) return;
      const path=available.get(files.effects[name]);
      if (!path) return;
      let clip=effects.get(name);
      if (!clip) {
        clip=voice(path,false) ?? undefined;
        if (!clip) return;
        effects.set(name,clip);
      }
      clip.volume=volume; clip.restart();
    }
  };
}
                                                      
