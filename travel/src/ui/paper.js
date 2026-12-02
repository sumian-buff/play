(function(root,make){
  if(typeof module==='object')module.exports=make();else root.TravelPaper=make();
})(this,function(){
  const ink='#43382f',green='#286356',red='#aa513c',gold='#a1783f';
  function create(port){
    const c=port.ctx;
    let hits=[];
    function box(x,y,w,h,fill,r=12,stroke){
      c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
      c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
      if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
    }
    function text(s,x,y,size=26,color=ink,align='left',bold=false,max){
      c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=(bold?'bold ':'')+size+'px sans-serif';
      if(max)c.fillText(String(s),x,y,max);else c.fillText(String(s),x,y);
    }
    function paragraph(s,x,y,width,size=26,line=42,color=ink){
      let buf='';for(const char of s){
        c.font=size+'px sans-serif';
        if(c.measureText(buf+char).width>width&&buf){text(buf,x,y,size,color);y+=line;buf='';}
        buf+=char;
      }
      if(buf)text(buf,x,y,size,color);return y+line;
    }
    function line(x,y,u,v,color,width=3){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    function circle(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();}
    function hit(id,x,y,w,h,arg){hits.push({id,x,y,w,h,arg});}
    function button(id,label,x,y,w,h,style='green',arg){
      const colors={green:[green,'#fff8df'],red:[red,'#fff5dc'],paper:['#fff8e8',ink],off:['#e6dfd0','#81796d']};
      const [fill,fg]=colors[style];
      box(x,y+4,w,h,'#baaa90',15);box(x,y,w,h,fill,15,'#b6a482');
      text(label,x+w/2,y+h/2,26,fg,'center',true,w-20);
      if(style!=='off')hit(id,x,y,w,h,arg);
    }
    function sprite(id,x,y,w,h,turn=0){
      const im=port.images[id];if(!im)return;
      const rotated=turn%2===1,scale=Math.min((rotated?h:w)/im.width,(rotated?w:h)/im.height);
      c.save();c.translate(x+w/2,y+h/2);c.rotate(turn*Math.PI/2);
      c.drawImage(im,-im.width*scale/2,-im.height*scale/2,im.width*scale,im.height*scale);c.restore();
    }
    function title(over,name,sub){
      text(over,45,54,23,green,'left',true);line(45,84,705,84,'#c4b49a',2);
      text(name,43,155,54,ink,'left',true,675);if(sub)paragraph(sub,46,229,658,24,38,'#746453');
    }
    function landscape(x,y,w,h,autumn=false){
      c.save();box(x,y,w,h,autumn?'#f0c6a2':'#f1d8b0',18);c.clip();
      circle(x+w*.74,y+h*.27,h*.18,'#ffedb4');
      for(let i=0;i<12;i++){
        const bw=w/9,bh=h*(.20+(i*7%9)/35),bx=x+i*w/11,by=y+h*.75-bh;
        box(bx,by,bw,bh,autumn?'#c18b70':'#a3b7a4',2);
        c.beginPath();c.moveTo(bx-4,by);c.lineTo(bx+bw*.48,by-16);c.lineTo(bx+bw+5,by);c.fillStyle=autumn?'#815a49':'#718881';c.fill();
        for(let j=0;j<2;j++)box(bx+9+j*18,by+13,8,13,'#f5dbab',1);
      }
      box(x,y+h*.74,w,h*.28,autumn?'#a5b8a6':'#91b8ad',0);
      for(let i=0;i<7;i++)line(x+i*w/7,y+h*.84+(i%2)*11,x+i*w/7+38,y+h*.84+(i%2)*11,'#e1dec2',3);
      c.restore();
    }
    function leaf(x,y,size,angle){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
      c.beginPath();c.moveTo(0,8);for(const [a,b] of [[-10,-1],[-5,0],[-7,-7],[-2,-4],[0,-12],[3,-4],[8,-8],[6,-1],[11,-2],[3,6]])c.lineTo(a,b);
      c.closePath();c.fillStyle='#bd6446';c.fill();line(0,5,-1,11,'#866044',1.4);c.restore();
    }
    return {c,box,text,paragraph,line,circle,button,sprite,title,landscape,leaf,hit,
      begin(){hits=[];port.begin();},get hits(){return hits;},ink,green,red,gold};
  }
  return {create};
});
