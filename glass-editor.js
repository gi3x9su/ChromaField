window.ChromaEditor=(()=>{
  const id=()=>globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const layer=(shape='squircle',extra={})=>({id:id(),name:shape,shape,x:.5,y:.5,w:.38,h:.38,rotation:0,opacity:1,
    fill:'#a99bff',end:'#68dfd0',gradient:true,visible:true,locked:false,blend:'source-over',op:'union',...extra});
  const board=(w=1024,h=1024,name='Icon')=>({id:id(),name,width:w,height:h,bg:'#17162f',transparent:false,layers:[],grade:null});
  function dPath(shape,w,h){
    const x=-w/2,y=-h/2,r=Math.min(w,h)*.25;
    if(shape==='ellipse'||shape==='ring'||shape==='arc')return 'M '+(-w/2)+' 0 A '+w/2+' '+h/2+' 0 1 0 '+w/2+' 0 A '+w/2+' '+h/2+' 0 1 0 '+(-w/2)+' 0 Z'+
      (shape==='ring'?' M '+(-w*.32)+' 0 A '+w*.32+' '+h*.32+' 0 1 1 '+w*.32+' 0 A '+w*.32+' '+h*.32+' 0 1 1 '+(-w*.32)+' 0 Z':'');
    if(shape==='squircle'||shape==='pill'||shape==='rect'||shape==='folder'){
      const q=shape==='rect'?0:shape==='pill'?Math.min(w,h)/2:r;
      return 'M '+(x+q)+' '+y+' H '+(x+w-q)+' Q '+(x+w)+' '+y+' '+(x+w)+' '+(y+q)+' V '+(y+h-q)+' Q '+(x+w)+' '+(y+h)+' '+(x+w-q)+' '+(y+h)+' H '+(x+q)+' Q '+x+' '+(y+h)+' '+x+' '+(y+h-q)+' V '+(y+q)+' Q '+x+' '+y+' '+(x+q)+' '+y+' Z';
    }
    if(shape==='shield')return 'M 0 '+y+' L '+(w/2)+' '+(y+h*.18)+' Q '+(w*.48)+' '+(h*.3)+' 0 '+(h/2)+' Q '+(-w*.48)+' '+(h*.3)+' '+(-w/2)+' '+(y+h*.18)+' Z';
    const n=shape==='triangle'?3:shape==='hexagon'?6:shape==='diamond'?4:shape==='star'?10:shape==='spark'?8:4;
    let d='';for(let i=0;i<n;i++){const a=-Math.PI/2+i*2*Math.PI/n,rr=(shape==='star'||shape==='spark')&&i%2?(shape==='spark'?.23:.45):1;
      d+=(i?' L ':'M ')+Math.cos(a)*w/2*rr+' '+Math.sin(a)*h/2*rr;}return d+' Z';
  }
  const images=new Map();let onImage=()=>{};
  function image(src){if(!src)return null;if(!images.has(src)){const i=new Image();i.onload=()=>onImage();i.onerror=()=>onImage();i.src=src;images.set(src,i);}const i=images.get(src);return i.complete&&i.naturalWidth?i:null;}
  function customPath(l,a,b){return (l.points||[[0,-.5],[.5,.5],[-.5,.5]]).map(([x,y],i)=>(i?' L ':'M ')+(x*a)+' '+(y*b)).join('')+' Z';}
  function drawLayer(ctx,l,w,h){
    if(!l.visible)return;const a=l.w*w,b=l.h*h;
    ctx.save();ctx.translate(l.x*w,l.y*h);ctx.rotate((l.rotation||0)*Math.PI/180);
    ctx.globalAlpha=Math.max(0,Math.min(1,l.opacity??1));
    if(l.shape==='image'){const im=image(l.src);if(im){if(l.mask){ctx.clip(new Path2D(dPath(l.mask,a,b)),'evenodd');}ctx.drawImage(im,-a/2,-b/2,a,b);}ctx.restore();return;}
    let paint=l.fill||'#a99bff';if(l.gradient){const angle=(l.light??45)*Math.PI/180,dx=Math.cos(angle)*a/2,dy=Math.sin(angle)*b/2;const g=l.fillType==='radial'?ctx.createRadialGradient(-a*.2,-b*.2,0,0,0,Math.max(a,b)*.65):l.fillType==='conic'&&ctx.createConicGradient?ctx.createConicGradient(angle,0,0):ctx.createLinearGradient(-dx,-dy,dx,dy);g.addColorStop(0,paint);g.addColorStop(1,l.end||'#68dfd0');paint=g;}
    ctx.fillStyle=paint;ctx.strokeStyle=l.stroke||paint;ctx.lineWidth=l.strokeWidth||1;
    if(l.shape==='text'){
      const text=l.text||'Text',font=l.font||'Segoe UI',size=Math.max(8,b*.75);
      ctx.font=(l.weight||700)+' '+size+'px "'+font.replace(/["\\]/g,'')+'", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      if(l.curve){const chars=Array.from(text),span=Math.min(Math.PI*1.4,Math.abs(l.curve)*Math.PI),radius=a/Math.max(.01,span);
        chars.forEach((ch,i)=>{const angle=(i-(chars.length-1)/2)*span/Math.max(1,chars.length-1);ctx.save();ctx.translate(Math.sin(angle)*radius,(1-Math.cos(angle))*radius-b*.15);ctx.rotate(angle);ctx.fillText(ch,0,0);ctx.restore();});
      }else ctx.fillText(text,0,0,a);
    }else{
      let p;if(l.shape==='arc'){p=new Path2D();p.ellipse(0,0,a/2,b/2,0,0,Math.PI*1.5);ctx.lineWidth=Math.max(1,Math.min(a,b)*.08);ctx.strokeStyle=paint;ctx.stroke(p);}
      else{p=new Path2D(l.shape==='path'?customPath(l,a,b):dPath(l.shape,a,b));ctx.fill(p,'evenodd');if(l.strokeWidth){ctx.strokeStyle=l.stroke||'#ffffff';ctx.stroke(p);}}
    }ctx.restore();
  }
  function canvas(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
  function render(b,w,h,grade=true){
    const c=canvas(w,h),ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
    if(!b.transparent){let bg=b.bg||'#17162f';
      if(b.bgMode==='linear'){const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,bg);g.addColorStop(1,b.bgEnd||'#514297');bg=g;}
      if(b.bgMode==='radial'){const g=ctx.createRadialGradient(w*.35,h*.3,0,w*.5,h*.5,Math.max(w,h)*.75);g.addColorStop(0,bg);g.addColorStop(1,b.bgEnd||'#514297');bg=g;}
      if(b.bgMode==='conic'&&ctx.createConicGradient){const g=ctx.createConicGradient(0,w/2,h/2);g.addColorStop(0,bg);g.addColorStop(.5,b.bgEnd||'#514297');g.addColorStop(1,bg);bg=g;}
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);}
    for(const l of b.layers){if(!l.visible)continue;
      ctx.save();ctx.globalCompositeOperation=l.op==='subtract'?'destination-out':l.op==='intersect'?'destination-in':l.op==='exclude'?'xor':l.blend||'source-over';
      if(grade&&l.grade){const temp=canvas(w,h);drawLayer(temp.getContext('2d'),l,w,h);ChromaGrade.apply(temp,l.grade);ctx.drawImage(temp,0,0);}else drawLayer(ctx,l,w,h);
      ctx.restore();
    }
    if(grade&&b.grade)ChromaGrade.apply(c,b.grade);return c;
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  async function svg(b){
    const w=b.width,h=b.height,defs=[],parts=[];
    if((b.bgMode&&b.bgMode!=='solid')||b.grade||b.layers.some(l=>l.visible&&(l.grade||l.op!=='union'||l.blend!=='source-over'||l.shape==='text'||l.shape==='arc'||l.fillType||l.shape==='path'||l.mask))){
      const c=render(b,w,h);return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><image width="'+w+'" height="'+h+'" href="'+c.toDataURL('image/png')+'"/></svg>';
    }
    if(!b.transparent)parts.push('<rect width="100%" height="100%" fill="'+esc(b.bg)+'"/>');
    b.layers.forEach((l,i)=>{if(!l.visible)return;const a=l.w*w,bb=l.h*h,transform='translate('+l.x*w+' '+l.y*h+') rotate('+(l.rotation||0)+')';
      if(l.shape==='image'){parts.push('<image transform="'+transform+'" x="'+(-a/2)+'" y="'+(-bb/2)+'" width="'+a+'" height="'+bb+'" preserveAspectRatio="none" opacity="'+l.opacity+'" href="'+esc(l.src)+'"/>');return;}
      let fill=esc(l.fill);if(l.gradient){const name='g'+i;defs.push('<linearGradient id="'+name+'" x2="100%" y2="100%"><stop stop-color="'+fill+'"/><stop offset="1" stop-color="'+esc(l.end)+'"/></linearGradient>');fill='url(#'+name+')';}
      parts.push('<path transform="'+transform+'" d="'+dPath(l.shape,a,bb)+'" fill="'+fill+'" fill-rule="evenodd" opacity="'+l.opacity+'"'+(l.strokeWidth?' stroke="'+esc(l.stroke||'#ffffff')+'" stroke-width="'+l.strokeWidth+'"':'')+'/>');
    });return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'"><defs>'+defs.join('')+'</defs>'+parts.join('')+'</svg>';
  }
  function starter(w=1024,h=1024,name='Icon'){
    const b=board(w,h,name);
    b.layers=[layer('squircle',{name:'Glass base',w:.76,h:.76,fill:'#433ba4',end:'#172953'}),
      layer('spark',{name:'Prism star',w:.48,h:.48,fill:'#fff3bc',end:'#b19aff'}),
      layer('spark',{name:'Glint',x:.73,y:.26,w:.13,h:.13,fill:'#ffffff',end:'#9c8aff'})];return b;
  }
  class Editor{
    constructor(){this.variant=null;this.project={version:4,name:'Untitled composition',boards:[starter()],active:0};this.selected=this.board.layers[1].id;this.undo=[];this.redo=[];this.changed=()=>{};this.view=null;}
    get baseBoard(){return this.project.boards[this.project.active];}
    get board(){return this.variant ? this.baseBoard.iconOverrides[this.variant] : this.baseBoard;}
    editSize(n){if(!this.baseBoard.iconOverrides?.[n]){this.checkpoint();const {iconOverrides,...base}=this.baseBoard;
      this.baseBoard.iconOverrides ||= {};this.baseBoard.iconOverrides[n]=clone(base);}
      this.variant=n;this.selected=this.board.layers.at(-1)?.id;this.update();}
    master(){this.variant=null;this.selected=this.board.layers.at(-1)?.id;this.update();}
    get layer(){return this.board.layers.find(l=>l.id===this.selected);}
    checkpoint(){this.undo.push(clone(this.project));if(this.undo.length>35)this.undo.shift();this.redo=[];}
    update(){this.changed();}
    history(back){const a=back?this.undo:this.redo,b=back?this.redo:this.undo;if(!a.length)return;b.push(clone(this.project));this.variant=null;this.project=a.pop();this.selected=this.board.layers.at(-1)?.id;this.update();}
    add(shape,extra={}){this.checkpoint();const l=layer(shape,extra);this.board.layers.push(l);this.selected=l.id;this.update();return l;}
    remove(){const i=this.board.layers.findIndex(l=>l.id===this.selected);if(i<0||this.board.layers[i].locked)return;this.checkpoint();this.board.layers.splice(i,1);this.selected=this.board.layers.at(-1)?.id;this.update();}
    duplicate(){if(!this.layer)return;this.checkpoint();const l=clone(this.layer);l.id=id();l.x+=.035;l.y+=.035;l.name+=' copy';this.board.layers.push(l);this.selected=l.id;this.update();}
    addBoard(w,h,name){this.checkpoint();this.variant=null;this.project.boards.push(starter(w,h,name));this.project.active=this.project.boards.length-1;this.selected=this.board.layers.at(-1).id;this.update();}
    selectBoard(i){if(i<0||i>=this.project.boards.length)return;this.variant=null;this.project.active=i;this.selected=this.board.layers.at(-1)?.id;this.update();}
    load(p){if(!p||!Array.isArray(p.boards)||!p.boards.length)throw Error('Invalid project');for(const b of p.boards){
      if(!Array.isArray(b.layers)||!Number.isFinite(b.width)||!Number.isFinite(b.height)||b.width<16||b.height<16||b.width>4096||b.height>4096)throw Error('Invalid artboard');
    }this.checkpoint();this.variant=null;this.project=p;this.project.active=Math.max(0,Math.min(p.boards.length-1,p.active||0));this.selected=this.board.layers.at(-1)?.id;this.update();}
  }
  return {Editor,layer,board,starter,render,svg,dPath,customPath,drawLayer,canvas,clone,id,image,setImageCallback:fn=>onImage=fn};
})();
