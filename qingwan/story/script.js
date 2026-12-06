const audio = {"music":{"memories":"memories.mp3","trouble":"trouble.mp3","qingwan":"home.mp3","market":"market.mp3","lighthouse":"lighthouse.mp3","night-market":"night-market.mp3","ferry":"ferry.mp3","home":"home.mp3","writing":"writing.mp3"},"effects":{"drop":"drop.wav","latch":"latch.wav","finish":"finish.wav","clear":"clear.wav","promotion":"promotion.wav","star-1":"star-1.wav","star-2":"star-2.wav","star-3":"star-3.wav","cook":"cook.wav","rotate":"rotate.wav","zip":"zip.wav","buzz":"buzz.wav","message":"message.wav","shutter":"shutter.wav","heartbeat":"heartbeat.wav","crowd":"crowd.wav","applause":"applause.wav","wind":"wind.wav","pen":"pen.wav"}};

                                             
                                               
                                                     
                                                                                                                       
                   
                                                                
                                                                              
                                                                           
                                                                   
         
                                                              
                       
                                                        
                                                        
                                                          
                                                        
                                                                          
 
                                                                                             

const record = (value        )                                  =>
  typeof value==='object' && value!==null && !Array.isArray(value);
const nonempty = (v        ) => typeof v==='string' && v.trim().length>0;
const finite = (v        )              => typeof v==='number' && Number.isFinite(v);
const positive = (v        ) => finite(v) && v>0;
const opacity = (v        ) => finite(v) && v>=0 && v<=1;
const point = (v        ) => Array.isArray(v) && v.length===3 && v.every(finite) && positive(v[2]);
const strings = (v        ) => Array.isArray(v) && v.every(nonempty);
const only = (data                       , names       ) =>
  Object.keys(data).every(key => names.split(' ').includes(key));

function validPhone(v        )         {
  if (!record(v)) return false;
  switch (v.page) {
    case 'lock': return only(v,'page time missed notices') && nonempty(v.time) && (v.missed===undefined || nonempty(v.missed)) &&
      strings(v.notices) && (v.notices            ).length>0;
    case 'trends': return only(v,'page title author headline body') && [v.title,v.author,v.headline,v.body].every(nonempty);
    case 'chat': return only(v,'page title text rejected delay') && [v.title,v.text,v.rejected].every(nonempty) && finite(v.delay) && v.delay>=0;
    case 'feed': return only(v,'page title messages interval') && nonempty(v.title) && positive(v.interval) &&
      strings(v.messages) && (v.messages            ).length>0;
    case 'video': return only(v,'page title author headline comments quote') && [v.title,v.author,v.headline].every(nonempty) && strings(v.comments) && (v.quote===undefined || nonempty(v.quote));
    case 'sms': return only(v,'page sender text underlay') && [v.sender,v.text].every(nonempty) &&
      (v.underlay===undefined || record(v.underlay) && v.underlay.page==='video' && validPhone(v.underlay));
    default: return false;
  }
}

export function readStory(name       , data        )       {
  if (!record(data) || !only(data,'id at shots') || data.id!==name ||
      !(data.at==='opening' || data.at==='arrival' || data.at==='promotion' || Number.isSafeInteger(data.at) && positive(data.at)) ||
      !Array.isArray(data.shots) || !data.shots.length) throw Error(name+' · 剧情编号、时机或镜头列表无效');
  for (const [index,s] of data.shots.entries()) {
    function check(ok        , field       ) {
      if (!ok) throw Error(name+' · 第 '+(index+1)+' 镜 · '+field+' 无效');
    }
    check(record(s) && only(s,'scene hold background camera tint caption phone music sounds'),'镜头字段');
    check(nonempty(s.scene),'scene');
    check(s.hold==='tap' || positive(s.hold),'hold');
    if ('background' in s) check(typeof s.background==='string' && /^story\/[a-z][a-z0-9-]*\.(png|jpg)$/.test(s.background),'background');
    if ('camera' in s) check(record(s.camera) && only(s.camera,'from to ms') && point(s.camera.from) && point(s.camera.to) && positive(s.camera.ms),'camera');
    if ('tint' in s) check(record(s.tint) && only(s.tint,'color from to ms') && typeof s.tint.color==='string' && /^#[\da-f]{6}$/i.test(s.tint.color) &&
      opacity(s.tint.from) && opacity(s.tint.to) && positive(s.tint.ms),'tint');
    if ('caption' in s) check(record(s.caption) && only(s.caption,'speaker text') && nonempty(s.caption.text) &&
      (s.caption.speaker===undefined || nonempty(s.caption.speaker)),'caption');
    if ('phone' in s) check(validPhone(s.phone),'phone');
    if ('music' in s) check(s.music===null || typeof s.music==='string' && Object.hasOwn(audio.music,s.music),'music');
    if ('sounds' in s) {
      check(Array.isArray(s.sounds),'sounds');
      let last = -1;
      for (const cue of s.sounds) {
        check(record(cue) && only(cue,'sound at volume') && typeof cue.sound==='string' && Object.hasOwn(audio.effects,cue.sound) &&
          finite(cue.at) && cue.at>=0 && cue.at>=last && (s.hold==='tap' || cue.at<s.hold) &&
          (cue.volume===undefined || opacity(cue.volume)),'sounds');
        last = cue.at;
      }
    }
  }
  return data                    ;
}
