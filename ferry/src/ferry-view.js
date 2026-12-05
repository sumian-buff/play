(function () {
  'use strict';
  const data=typeof module==='object' ? require('./data') : globalThis.GridData;
  const rules=typeof module==='object' ? require('./rules') : globalThis.GridRules;
  const timing=typeof module==='object' ? require('./timing') : globalThis.GridTiming;
  const glyphs="晴湾装箱末班渡轮精重本关正在打开行李卷拍下塔与船，收好明信片再捏个饭团。纸袋轻点旋转拖到一起合成胶相机灯模型彩照邮册纪念米紫苏小银鱼肉渔夫帽旅眼罩还空着严丝缝拉上链已玩留影这里放不有东西过去碰边了手记完往带走的·％%0123456789★？?／/ 选要把风景和路吃都塞进吧寄回家取入件每少星戳击领海港折图没扣紧锁定可盖子";
  const atlasRows=Math.ceil(glyphs.length/16);
  const files={};
  for(const type of Object.keys(data.ferry.shapes)) files[type]=type.replace(/[A-Z]/g,ch=>'-'+ch.toLowerCase())+'.png';
  for(const key of ['case','lid','paper-bag','level-tag','reset-tag','zip-button','title-ticket','lettering']) files[key]=key+'.png';
  files.room='harbour-room.jpg';

  // A small sheet of inked Kai glyphs keeps the lettering identical on phones and desktop.
  function ink(c,app,text,x,y,size,align='left',light=false) {
    const chars=[...text],advance=ch=>/[0-9 %/]/.test(ch)?size*.58:size;
    const width=chars.reduce((sum,ch)=>sum+advance(ch),0);
    let cursor=x-(align==='center'?width/2:align==='right'?width:0);
    for(const ch of chars) {
      const i=glyphs.indexOf(ch),step=advance(ch);
      if(i>=0 && ch!==' ') {
        const row=Math.floor(i/16)+(light?atlasRows:0);
        c.drawImage(app.images.lettering,(i%16)*56,row*56,56,56,cursor+(step-size)/2,y-size/2,size,size);
      } else if(ch!==' '){
        c.save();c.font=size+'px KaiTi, "Kaiti SC", STKaiti, serif';
        c.fillStyle=light?'#fff2d7':'#594430';c.textAlign='center';c.textBaseline='middle';
        c.fillText(ch,cursor+step/2,y);c.restore();
      }
      cursor+=step;
    }
  }
  function slip(c,x,y,w,h) {
    c.save();c.translate(x,y);
    c.beginPath();c.moveTo(2,1);c.lineTo(w*.28,0);c.lineTo(w-2,1);c.lineTo(w,h*.6);
    c.lineTo(w-1,h-1);c.lineTo(w*.58,h);c.lineTo(0,h-1);c.closePath();
    c.shadowColor='rgba(60,40,22,.32)';c.shadowBlur=2;c.shadowOffsetY=1.2;
    c.fillStyle='#fff2d7';c.fill();c.restore();
  }
  function backing(c,app) {
    const v=app.viewport||{x:0,y:0,w:390,h:app.height},im=app.images.room;
    const k=Math.max(v.w/im.width,v.h/im.height);
    c.drawImage(im,v.x+(v.w-im.width*k)/2,v.y,im.width*k,im.height*k);
  }
  function header(c,app,u) {
    const compact=app.height<720;
    const r=u.reset, tag=u.selector;
    c.drawImage(app.images['reset-tag'],tag.x,tag.y,tag.w,tag.h);
    ink(c,app,'选关',tag.x+tag.w*.54,tag.y+tag.h/2,16,'center');
    c.drawImage(app.images['reset-tag'],r.x,r.y+3,r.w,r.h-6);
    ink(c,app,'重装本关',r.x+r.w*.54,r.y+r.h/2,16,'center');
    c.save();c.translate(13,compact?37:45);c.rotate(-.025);
    const width=compact?190:228,h=width*73/228;
    c.drawImage(app.images['title-ticket'],0,0,width,h);
    ink(c,app,'晴湾装箱',22,h*.26,compact?12:14);
    ink(c,app,app.state.level.name,18,h*.66,compact?24:29);
    c.restore();
    if(app.clueButtonVisible()){
      const b=u.clueButton,label=app.state.level.hints.adLabel.split('，');
      c.save();c.translate(b.x+b.w/2,b.y+b.h/2);c.rotate(.025);
      slip(c,-b.w/2,-b.h/2,b.w,b.h);
      if(app.clue.adAt!==null || app.clue.landing)
        ink(c,app,app.clue.landing?'正在摆放':'正在打开',0,0,15,'center');
      else {
        ink(c,app,label[0]+'，',0,-8,14,'center');
        ink(c,app,label[1],0,8,14,'center');
      }
      c.restore();
    }
    const labelY=compact?100:125;
    slip(c,14,labelY,362,23);ink(c,app,app.state.level.hint,21,labelY+12,13);
    for(const [i,b] of u.levels.entries()) {
      const selected=i===app.index;
      c.save();c.translate(b.x+b.w/2,b.y+b.h/2);c.rotate([-.06,.025,-.035,.045][i]);
      c.drawImage(app.images['level-tag'],-17,-17,34,34);
      ink(c,app,String(i+1),0,1,24,'center');
      if(selected){
        c.fillStyle='#a64333';c.fillRect(6,5,17,16);
        ink(c,app,'精',14.5,13,14,'center',true);
      }
      c.restore();
    }
  }
  function rounded(c,x,y,w,h,r) {
    c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);
    c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
  }
  // Only the empty leather shell and its two physical fittings enter this painter.
  function lining(c,shell,board,frame,hardware,radius) {
    c.save();c.shadowColor='rgba(70,45,35,.46)';c.shadowBlur=7;c.shadowOffsetY=4;
    c.drawImage(shell,frame.x,frame.y,frame.w,frame.h);c.restore();
    c.save();c.translate(board.x,board.y);c.scale(board.cell,board.cell);
    rounded(c,0,0,board.w/board.cell,board.h/board.cell,radius);
    c.strokeStyle='#546c56';c.lineWidth=.75;c.setLineDash([2,2.4]);c.stroke();c.setLineDash([]);
    for(const p of hardware){
      const guard=p.kind==='guard';
      rounded(c,p.x,p.y,p.w,p.h,p.r);c.fillStyle=guard?'#714f34':'#314b40';c.fill();
      c.lineWidth=.85;c.strokeStyle=guard?'#b08a59':'#607766';c.stroke();
      if(guard){
        rounded(c,p.x+2,p.y+2,p.w-4,p.h-4,1.5);c.setLineDash([2,1.5]);c.stroke();c.setLineDash([]);
        c.beginPath();c.arc(p.x+p.w-5,p.y+p.h-4,1.6,0,Math.PI*2);c.fillStyle='#cead6c';c.fill();
      }
    }
    c.restore();
  }
  function straps(c,b,elapsed) {
    // Four free ends meet at one brass buckle. The fabric stays narrow over the ink.
    const t=Math.min(1,Math.max(0,elapsed/240)),e=1-(1-t)**3;
    const cx=b.x+b.w*.50,cy=b.y+b.h*.50;
    c.save();
    for(const dx of [-1,1])for(const dy of [-1,1]){
      const x=cx+dx*b.w*.48,y=cy+dy*b.h*.41;
      const endX=cx+(x-cx)*(1-e)*.84,endY=cy+(y-cy)*(1-e)*.84;
      c.beginPath();c.moveTo(x,y);c.lineTo(endX,endY);
      c.strokeStyle='#423d30';c.lineWidth=6.8;c.stroke();
      c.strokeStyle='#a39970';c.lineWidth=4.9;c.stroke();
      c.setLineDash([1,2]);c.strokeStyle='#e2c99b';c.lineWidth=.9;c.stroke();c.setLineDash([]);
    }
    if(t>.65){
      c.translate(cx,cy);c.rotate(-.12);
      rounded(c,-6,-4.5,12,9,2);c.fillStyle='#614b31';c.fill();c.strokeStyle='#edc681';c.lineWidth=1.8;c.stroke();
      c.fillStyle='#d9b374';c.fillRect(-1,-4,2,8);
    }
    c.restore();
  }
  function suitcase(c,app,u,progress,v) {
    const b=u.board,f=u.frame,now=app.now(),dt=app.flash===null?Infinity:now-app.flash;
    c.save();
    if(dt<350)c.translate(Math.sin(dt/21)*3*(1-dt/350),Math.sin(dt/31)*(1-dt/350));
    lining(c,app.images.case,b,f,app.state.level.hardware,app.state.level.cornerRadius);
    v.contents(c,app,u,Infinity);
    if(progress.all && !app.clue.landing){
      straps(c,b,dt);
      if(dt<680){
        c.save();c.globalAlpha=Math.max(0,1-dt/680);
        rounded(c,f.x+2,f.y+2,f.w-4,f.h-4,16);c.strokeStyle='#ffe3a5';
        c.lineWidth=2.4;c.shadowColor='#ffbe67';c.shadowBlur=7;c.stroke();c.restore();
      }
    }
    const fraction=app.zipAt===null?0:Math.min(1,Math.max(0,
      (now-app.zipAt-timing.zipPull)/(timing.ferryZip-timing.zipPull)));
    if(fraction>0){
      // Reveal the cover from the hinged edge, then move the brass slider along its seam.
      const hinge=Math.min(1,fraction/.68),amount=hinge*hinge*(3-2*hinge);
      c.drawImage(app.images.lid,f.x,f.y,f.w,Math.max(.1,f.h*amount));
      const seam=f.y+f.h-5,run=Math.max(0,Math.min(1,(fraction-.64)/.36));
      if(run>0){
        const sx=f.x+11,ex=sx+(f.w-22)*run;
        c.beginPath();c.moveTo(sx,seam);c.lineTo(ex,seam);c.lineWidth=3;c.strokeStyle='#493724';c.stroke();
        c.setLineDash([1.4,2.3]);c.lineWidth=2;c.strokeStyle='#ecc27a';c.stroke();c.setLineDash([]);
        c.save();c.translate(ex,seam-2);c.rotate(-.42);
        c.fillStyle='#533a25';c.fillRect(-6,-3,13,7);c.fillStyle='#efbf64';c.fillRect(-5,-2,11,4);c.restore();
      }
      if(fraction>=1){
        c.save();c.translate(f.x+f.w*.49,f.y+f.h*.57);c.rotate(-.045);
        c.drawImage(app.images['title-ticket'],-70,-23,140,46);
        ink(c,app,'已装箱',-23,-5,18,'center');
        ink(c,app,'★'.repeat(progress.stars),-23,10,12,'center');c.restore();
      }
    }
    c.restore();
  }
  function bag(c,app,u,progress,v) {
    const b=u.bag,y=b.y-20;
    slip(c,16,y-11,148,22);ink(c,app,'已装入 '+progress.packed+'/'+progress.total+' 件',90,y+1,15,'center');
    slip(c,213,y-10,161,20);
    ink(c,app,progress.mailed?'已寄 '+progress.mailed+' 件 · '+'★'.repeat(progress.reward):'每寄一件少一星',293,y,13,'center');
    c.save();c.shadowColor='rgba(67,40,20,.35)';c.shadowBlur=4;c.shadowOffsetY=2;
    c.drawImage(app.images['paper-bag'],b.x,b.y,b.w,b.h);c.restore();
    const sealed=app.finishPlayed;
    slip(c,b.x+15,b.y+4,sealed?85:58,22);
    const prints=sealed?['towerPrint','boatPrint'].filter(type=>app.state.pieces.some(p=>p.type===type)):[];
    ink(c,app,sealed?(prints.length?'晴湾留影':'旅行手记'):'纸袋',b.x+25,b.y+15,16);
    if(sealed){
      const cy=b.y+b.h*.55,ph=b.h*.71;
      if(!prints.length){
        slip(c,106,cy-19,178,38);ink(c,app,'已寄回家 '+progress.mailed+' 件',195,cy,18,'center');
      }
      for(const [i,id] of prints.entries()){
        const cx=prints.length===1?195:[130,254][i],angle=i ? .075 : -.065;
        c.save();c.translate(cx,cy);c.rotate(angle);
        v.mini(c,{type:id,art:'ferry',turn:0},0,0,135,ph,{images:app.images});
        c.restore();
      }
      return;
    }
    if(app.parcelsOpen){
      slip(c,b.x+8,b.y+4,b.w-16,b.h-12);ink(c,app,'点选取回',b.x+20,b.y+17,16);
      for(const tile of u.parcels){
        const p=app.state.pieces.find(piece=>piece.id===tile.id);
        rounded(c,tile.x,tile.y,tile.w-2,tile.h-2,4);c.strokeStyle='#b18359';c.lineWidth=1;c.stroke();
        v.mini(c,p,tile.x+17,tile.y+14,24,21,{images:app.images});
        ink(c,app,data.items[p.type][0],tile.x+33,tile.y+14,13);
      }
      return;
    }
    slip(c,b.x+b.w-185,b.y+5,170,21);
    ink(c,app,'轻点旋转 · 拖到一起合成',b.x+b.w-25,b.y+16,12,'right');
    c.save();c.beginPath();c.rect(u.inner.x,u.inner.y,u.inner.w,u.inner.h);c.clip();
    const picnic=u.tiles.filter(tile=>[6,7,8].includes(tile.id));
    if(picnic.length){
      const x=picnic[0].x+2,y=u.inner.y+10,last=picnic[picnic.length-1];
      const w=last.x+last.w-2-x,h=u.inner.h-27;
      c.save();rounded(c,x,y,w,h,3);c.fillStyle='#e6d9bc';c.fill();c.clip();
      c.strokeStyle='rgba(118,129,105,.29)';c.lineWidth=1.3;c.beginPath();
      for(let i=x+3;i<x+w;i+=7){c.moveTo(i,y);c.lineTo(i,y+h);}
      for(let i=y+3;i<y+h;i+=7){c.moveTo(x,i);c.lineTo(x+w,i);}
      c.stroke();c.restore();
    }
    for(const tile of u.tiles){
      const p=app.state.pieces.find(piece=>piece.id===tile.id),glow=app.preview?.target===p.id;
      const x=tile.x+tile.w/2+v.shake(app,p.id),cy=tile.y+(tile.h-16)/2;
      const s=rules.shape(p.type,p.turn,p.art),scale=u.bagCell;
      c.save();
      if(app.gesture?.p===p && ['press','held','drag'].includes(app.gesture.mode))c.globalAlpha=.28;
      v.reveal(c,app,p.id,x,cy);
      c.shadowColor=glow?'#ffe29b':'rgba(61,34,19,.48)';c.shadowBlur=glow?12:2;c.shadowOffsetY=glow?0:1;
      const pulse=app.idleGlow(p);
      if(pulse){c.shadowColor='#ffe398';c.shadowBlur=pulse;}
      v.piece(c,p,x-s.w*scale/2,cy-s.h*scale/2,scale,{images:app.images});c.restore();
      ink(c,app,data.items[p.type][0],x,tile.y+tile.h-8,12.5,'center');
    }
    c.restore();
    if(u.maxScroll){
      const {inner}=u,cy=inner.y+inner.h/2;
      for(const side of [-1,1]){
        if(side<0 ? u.bagScroll<=1 : u.bagScroll>=u.maxScroll-1)continue;
        const cx=side<0 ? inner.x-4 : inner.x+inner.w+4;
        c.save();c.translate(cx,cy);
        rounded(c,-7,-13,14,26,6);c.fillStyle='#f8e7c8';c.fill();
        c.beginPath();c.moveTo(-side*1.7,-4);c.lineTo(side*2.1,0);c.lineTo(-side*1.7,4);
        c.strokeStyle='#806142';c.lineWidth=1.7;c.stroke();c.restore();
      }
      const rail=u.bagRail,y=rail.y+rail.h/2,x=rail.x+rail.w*.28,w=rail.w*.44;
      ink(c,app,'横滑 · 按住拿起',x-10,y,11,'right');
      rounded(c,x,y-2,w,4,2);c.fillStyle='#d9bb91';c.fill();
      const thumb=w*u.inner.w/(u.inner.w+u.maxScroll);
      rounded(c,x+(w-thumb)*u.bagScroll/u.maxScroll,y-2,thumb,4,2);
      c.fillStyle='#96724c';c.fill();
    }
  }
  function note(c,app,u,mini) {
    const msg=app.message,cy=Math.min(u.frame.y+u.frame.h-12,u.bag.y-45);
    if(msg.text===app.state.level.hints.adMessage){
      const width=[...msg.text].length*15+24;
      slip(c,(390-width)/2,u.bag.y-35,width,26);
      ink(c,app,msg.text,195,u.bag.y-22,15,'center');
      return;
    }
    const t=msg.product?Math.min(1,(app.now()+timing.nameHold-msg.until)/timing.merge):1;
    c.save();c.translate(195,cy+5*(1-t));c.rotate(-.045);
    c.drawImage(app.images['reset-tag'],-100,-23,200,46);
    if(msg.product)mini(c,{type:msg.product,turn:0,art:'ferry'},-57,0,38,29,{images:app.images});
    ink(c,app,msg.text,msg.product?15:4,0,msg.product?21:16,'center');c.restore();
  }
  function zipper(c,app,u) {
    const z=u.zip,track=u.zipTrack,image=app.images['zip-button'],h=z.h-4;
    c.drawImage(image,z.x,z.y+2,z.w,h);
    // Cover the fixed illustration inside the strap with its own leather texture.
    c.drawImage(image,image.width*.36,image.height*.30,image.width*.40,image.height*.60,
      z.x+z.w*.093,z.y+2+h*.30,z.w*.25,h*.60);
    const {start,end,y,teeth}=track,fraction=app.zipProgress(),step=(end-start)/teeth;
    rounded(c,start-5,y-5,end-start+10,10,4);
    c.fillStyle='#372e25';c.fill();c.lineWidth=1;c.strokeStyle='#a38b5f';c.stroke();
    c.beginPath();
    for(let i=0;i<teeth;i++){
      const x=start+(i+.5)*step;
      c.moveTo(x-1.4,y-3);c.lineTo(x+.4,i<teeth*fraction?y+2:y-1);
      c.moveTo(x+1.6,y+3);c.lineTo(x-.2,i<teeth*fraction?y-2:y+1);
    }
    c.strokeStyle='#dbb36d';c.lineWidth=1.35;c.stroke();
    const age=app.now()-app.flash;
    c.save();c.translate(start+fraction*(end-start),y);
    if(age>=0 && age<600 && !app.gesture && app.zipAt===null)
      c.rotate(Math.sin(age/34)*.30*(1-age/600));
    rounded(c,-4.6,-4.6,9.2,9.2,2.1);c.fillStyle='#7e5229';c.fill();c.strokeStyle='#f0cf89';c.stroke();
    rounded(c,-2.3,-.8,4.6,8.5,1.7);c.fillStyle='#bd8944';c.fill();c.stroke();
    c.restore();
  }
  function draw(c,app,u,progress,helpers) {
    backing(c,app);header(c,app,u);suitcase(c,app,u,progress,helpers);bag(c,app,u,progress,helpers);
    const z=u.zip;
    c.save();
    if(!progress.all) {
      rounded(c,z.x,z.y+4,z.w,z.h-8,16);c.fillStyle='#6c7063';c.fill();
      c.setLineDash([2,3]);c.strokeStyle='#b7b5a2';c.lineWidth=1;c.stroke();c.setLineDash([]);
      rounded(c,z.x+26,z.y+15,10,14,4);c.strokeStyle='#d6d4c0';c.stroke();
      c.fillStyle='#d6d4c0';c.fillRect(z.x+24,z.y+21,14,9);
    } else zipper(c,app,u);
    const text=app.finishPlayed?'再玩一轮':app.zipAt!==null?'正在合箱':'拉上拉链';
    ink(c,app,text,z.x+z.w*(progress.all ? .5 : .57),z.y+(progress.all?13:z.h/2),
      progress.all?15:19,'center',true);c.restore();
    const p=u.post;
    c.save();c.translate(p.x+p.w/2,p.y+p.h/2);c.rotate(-.025);
    slip(c,-p.w/2,-18,p.w,36);
    rounded(c,-p.w/2+4,-15,p.w-8,30,8);c.strokeStyle='#975445';c.lineWidth=1.3;c.stroke();
    const stamp=progress.mailed?'已寄 '+progress.mailed+' 件'+(app.state.zipped?'':' · 取回'):'寄回家';
    if(app.preview?.kind==='post'){c.fillStyle='#efd19d';c.fill();}
    ink(c,app,stamp,0,0,progress.mailed?13.5:17,'center');c.restore();
  }
  const api={draw,note,files,glyphs};
  if(typeof module==='object')module.exports=api;
  else globalThis.FerryView=api;
})();
