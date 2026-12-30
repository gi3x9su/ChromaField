(() => {
  const E=new ChromaEditor.Editor(), S={...ChromaMotion.defaults}, $=id=>document.getElementById(id);
  const scene=ChromaEditor.canvas(1,1), ctx=scene.getContext('2d'), hit=$('interaction'), ic=hit.getContext('2d');
  const optics=new ChromaOptics($('optics'),S), panels=['layers','elements','grade','ai','preview','settings'];
  let panel='layers',art=null,dirty=true,zoom=1,pan={x:0,y:0},bounds={x:0,y:0,w:1,h:1},drag=null,backdrop=null,lastFrame=0,lastScene=0,toastTimer;
  let aiKey={openai:'',gemini:''},refs=[],aiHistory=[],aiProvider='openai',aiModel={openai:'gpt-image-2.5-sunburst',gemini:'gemini-nano-banana-3'};
  let saveTimer=0,aiDraft='',aiConstraint='',aiStyle='Apple Liquid Glass 3D';
  let gradeTarget='global',curveChannel=0,selectedPanel='layers';
  const media=matchMedia('(prefers-reduced-motion: reduce)');S.reduced=media.matches;
  media.addEventListener?.('change',e=>{S.reduced=e.matches;});
  try{Object.assign(S,JSON.parse(localStorage.getItem('chroma-settings')||'{}'));}catch{}
  S.reduced=media.matches;
  function el(tag,props={},...children){const e=document.createElement(tag);for(const [k,v] of Object.entries(props)){
    if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className=v;else if(k==='text')e.textContent=v;else if(k in e)e[k]=v;else e.setAttribute(k,v);}
    for(const c of children.flat())if(c!=null)e.append(c instanceof Node?c:document.createTextNode(String(c)));return e;}
  const btn=(text,fn,cls='')=>el('button',{text,onclick:fn,class:cls});
  const group=(title,...children)=>el('section',{class:'group'},el('h3',{text:title}),...children);
  const row=(...c)=>el('div',{class:'row'},...c);
  const hint=text=>el('p',{class:'mini',text});
  function field(label,value,fn,type='text'){const input=el('input',{type,value,oninput:e=>fn(type==='number'||type==='range'?+e.target.value:e.target.value)});
    return el('label',{class:'field'},el('span',{text:label}),input);}
  function range(label,value,min,max,step,fn){const out=el('output',{text:String(value)}),i=el('input',{type:'range',min,max,step,value,oninput:e=>{out.textContent=e.target.value;fn(+e.target.value);}});
    return el('label',{class:'field'},el('span',{},label,out),i);}
  function select(label,value,values,fn){const s=el('select',{onchange:e=>fn(e.target.value)});for(const v of values)s.append(el('option',{value:v,text:v}));s.value=value;return el('label',{class:'field'},el('span',{text:label}),s);}
  function check(label,value,fn){return el('label',{class:'field'},el('input',{type:'checkbox',checked:value,onchange:e=>fn(e.target.checked)}),' '+label);}
  function toast(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true;},2400);}
  function modal(title,...content){$('modalContent').replaceChildren(el('h2',{text:title}),...content);if(!$('modal').open)$('modal').showModal();}
  $('modalClose').onclick=()=>$('modal').close();
  function applyTheme(){const day=S.theme==='day'||(S.theme==='auto'&&matchMedia('(prefers-color-scheme: light)').matches);
    document.documentElement.dataset.theme=day?'day':'night';}
  function saveSettings(){try{const {reduced,...rest}=S;localStorage.setItem('chroma-settings',JSON.stringify(rest));}catch{}}
  applyTheme();
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',applyTheme);
  function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem('chroma-recovery',JSON.stringify(E.project));}catch{}},500);}
  function invalidate(){dirty=true;persist();}
  function changed(){invalidate();$('projectName').textContent=E.project.name;$('pageLabel').textContent=(E.project.active+1)+' / '+E.project.boards.length;
    if(panel==='layers'||panel==='preview')renderPanel();
    try{localStorage.setItem('chroma-recovery',JSON.stringify(E.project));}catch{}
  }
  E.changed=changed;ChromaEditor.setImageCallback(invalidate);
  function edit(fn,refresh=false){E.checkpoint();fn();invalidate();if(refresh)changed();}
  function layout(){
    const w=innerWidth,h=innerHeight,open=!$('drawer').hidden;
    const left=w>600?95:60,right=open&&w>700?324:20,top=92,bottom=95;
    const availW=Math.max(80,w-left-right),availH=Math.max(80,h-top-bottom),b=E.board,scale=Math.min(availW/b.width,availH/b.height)*.87*zoom;
    bounds={x:left+(availW-b.width*scale)/2+pan.x,y:top+(availH-b.height*scale)/2+pan.y,w:b.width*scale,h:b.height*scale};
    return {w,h};
  }
  function backdropPaint(w,h,t){
    const day=document.documentElement.dataset.theme==='day';
    const palettes={Aurora:['#12152d','#51367d','#197c86'], 'Prism Silk':['#291f43','#b65c92','#567fbd'],
      'Midnight Ocean':['#081528','#17476e','#168389'],'Warm Sunset':['#301b39','#c26855','#dbac70'],
      'Pearl Studio':['#e5e1f2','#b9cce6','#e7d4e7'],'Minimal Matte':['#252638','#3e4159','#56576e']};
    const c=palettes[S.backdrop]||palettes.Aurora;
    ctx.fillStyle=day?'#e9e5f3':c[0];ctx.fillRect(0,0,w,h);
    if(backdrop){ctx.drawImage(backdrop,0,0,w,h);return;}
    const drift=S.ambient&&!S.reduced?Math.sin(t*.00025)*.09:0;
    for(const [x,y,col] of [[.28+drift,.38,c[1]],[.78,.7+drift,c[2]]]){
      const g=ctx.createRadialGradient(w*x,h*y,0,w*x,h*y,Math.max(w,h)*.65);g.addColorStop(0,col+'bb');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
    ctx.save();ctx.globalAlpha=day?.09:.13;ctx.strokeStyle=day?'#635888':'#b9adff';ctx.lineWidth=1;
    for(let i=0;i<24;i++){ctx.beginPath();for(let x=0;x<=w;x+=12){const y=h*.7+i*5+Math.sin(x*.006+i*.09+drift)*h*.12;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}ctx.restore();
  }
  function renderArt(){const b=E.board,scale=Math.min(1,(S.quality==='ultra'?1800:S.quality==='lite'?700:1200)/Math.max(b.width,b.height));
    const view=window.compareOriginal?{...b,grade:null,layers:b.layers.map(l=>({...l,grade:null}))}:b;art=ChromaEditor.render(view,b.width*scale,b.height*scale);dirty=false;}
  function frame(t){
    requestAnimationFrame(frame);if(t-lastFrame< (S.quality==='lite'?32:15))return;lastFrame=t;
    if(!dirty&&!drag&&(!S.ambient||S.reduced)&&t-lastScene<250)return;
    if(!dirty&&!drag&&t-lastScene<32)return;
    const {w,h}=layout();if(scene.width!==w||scene.height!==h){scene.width=w;scene.height=h;}
    if(hit.width!==w||hit.height!==h){hit.width=w;hit.height=h;}
    if(dirty||!art)renderArt();
    backdropPaint(w,h,t);const b=bounds;
    ctx.save();ctx.shadowColor='#080719aa';ctx.shadowBlur=28;ctx.shadowOffsetY=9;ctx.fillStyle='#292542';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.restore();
    ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();
    if(E.board.transparent){ctx.fillStyle='#59566d';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#6e6a80';
      const n=12;for(let y=0;y<b.h;y+=n)for(let x=0;x<b.w;x+=n)if((Math.floor(x/n)+Math.floor(y/n))%2===0)ctx.fillRect(b.x+x,b.y+y,n,n);}
    ctx.drawImage(art,b.x,b.y,b.w,b.h);ctx.restore();
    ctx.strokeStyle='#d4c9ff66';ctx.lineWidth=1;ctx.strokeRect(b.x,b.y,b.w,b.h);
    ic.clearRect(0,0,w,h);const l=E.layer,sel=$('selectionBar');
    if(l&&l.visible){ic.save();ic.translate(b.x+l.x*b.w,b.y+l.y*b.h);ic.rotate(l.rotation*Math.PI/180);
      ic.strokeStyle='#c6b6ff';ic.lineWidth=1.5;ic.setLineDash([5,4]);ic.strokeRect(-l.w*b.w/2,-l.h*b.h/2,l.w*b.w,l.h*b.h);ic.restore();
      sel.hidden=false;sel.style.left=Math.max(90,Math.min(w-170,b.x+l.x*b.w-60))+'px';
      sel.style.top=Math.max(82,Math.min(h-100,b.y+l.y*b.h-l.h*b.h/2-43))+'px';
    }else sel.hidden=true;
    optics.draw(scene,Array.from(document.querySelectorAll('[data-glass]')).filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'));
    lastScene=t;
  }
  requestAnimationFrame(frame);
  function local(e){return {x:(e.clientX-bounds.x)/bounds.w,y:(e.clientY-bounds.y)/bounds.h};}
  function hitLayer(p){return [...E.board.layers].reverse().find(l=>{
    if(!l.visible||l.locked)return false;const a=-(l.rotation||0)*Math.PI/180,dx=(p.x-l.x)*bounds.w,dy=(p.y-l.y)*bounds.h;
    const x=dx*Math.cos(a)-dy*Math.sin(a),y=dx*Math.sin(a)+dy*Math.cos(a);
    return Math.abs(x)<=l.w*bounds.w/2&&Math.abs(y)<=l.h*bounds.h/2;
  });}
  hit.addEventListener('pointerdown',e=>{const p=local(e);if(e.button===1||e.altKey){drag={pan:true,x:e.clientX,y:e.clientY,ox:pan.x,oy:pan.y};}
    else{const l=hitLayer(p);if(!l){E.selected=null;renderPanel();return;}E.selected=l.id;E.checkpoint();drag={l,dx:p.x-l.x,dy:p.y-l.y};
      if(l.shape==='path'&&l.points){const a=-(l.rotation||0)*Math.PI/180,dx=(p.x-l.x)*bounds.w,dy=(p.y-l.y)*bounds.h;
        const lx=(dx*Math.cos(a)-dy*Math.sin(a))/(l.w*bounds.w),ly=(dx*Math.sin(a)+dy*Math.cos(a))/(l.h*bounds.h);
        const n=l.points.findIndex(([x,y])=>Math.hypot(x-lx,y-ly)<.09);if(n>=0)drag.node=n;}renderPanel();}
    hit.setPointerCapture(e.pointerId);});
  hit.addEventListener('pointermove',e=>{if(!drag)return;if(drag.pan){pan.x=drag.ox+e.clientX-drag.x;pan.y=drag.oy+e.clientY-drag.y;return;}
    const p=local(e);if(drag.node!==undefined){const l=drag.l,a=-(l.rotation||0)*Math.PI/180,dx=(p.x-l.x)*bounds.w,dy=(p.y-l.y)*bounds.h;
      l.points[drag.node]=[(dx*Math.cos(a)-dy*Math.sin(a))/(l.w*bounds.w),(dx*Math.sin(a)+dy*Math.cos(a))/(l.h*bounds.h)];invalidate();return;}
    const snap=v=>Math.abs(v-.5)<.012?.5:Math.round(v*100)/100;
    drag.l.x=Math.max(-1,Math.min(2,snap(p.x-drag.dx)));drag.l.y=Math.max(-1,Math.min(2,snap(p.y-drag.dy)));invalidate();});
  const end=()=>{if(drag){drag=null;changed();}};hit.addEventListener('pointerup',end);hit.addEventListener('pointercancel',end);
  hit.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.25,Math.min(4,zoom*(e.deltaY>0?.9:1.1)));$('zoomLabel').textContent=Math.round(zoom*100)+'%';},{passive:false});
  function setZoom(n){zoom=Math.max(.25,Math.min(4,n));$('zoomLabel').textContent=Math.round(zoom*100)+'%';}
  $('zoomIn').onclick=()=>setZoom(zoom*1.2);$('zoomOut').onclick=()=>setZoom(zoom/1.2);$('fit').onclick=()=>{setZoom(1);pan={x:0,y:0};};
  $('undo').onclick=()=>E.history(true);$('redo').onclick=()=>E.history(false);
  $('duplicate').onclick=()=>E.duplicate();$('delete').onclick=()=>E.remove();$('center').onclick=()=>{if(E.layer)edit(()=>{E.layer.x=E.layer.y=.5;},true);};
  function showPanel(p){panel=p;selectedPanel=p;$('drawer').hidden=false;renderPanel();}
  function renderPanel(){
    document.querySelectorAll('[data-panel]').forEach(b=>b.classList.toggle('active',b.dataset.panel===panel&&!$('drawer').hidden));
    const titles={layers:'Layers',elements:'Elements',grade:'Colour lab',ai:'AI Studio',preview:'Windows preview',settings:'Studio settings'};
    for(const bar of document.querySelectorAll('.rail,.dock'))ChromaMotion.lens(bar,$('drawer').hidden?'':panel,S);
    $('panelTitle').textContent=titles[panel];$('panelContent').replaceChildren();
    ({layers:layersPanel,elements:elementsPanel,grade:gradePanel,ai:aiPanel,preview:previewPanel,settings:settingsPanel})[panel]();
  }
  const content=(...x)=>$('panelContent').append(...x);
  document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>showPanel(b.dataset.panel));
  $('closePanel').onclick=()=>{$('drawer').hidden=true;renderPanel();};
  function layersPanel(){
    const list=group('Layer stack');
    [...E.board.layers].reverse().forEach(l=>{
      const r=el('div',{class:'layer-row'+(l.id===E.selected?' selected':'')},
        btn(l.visible?'◉':'○',()=>edit(()=>l.visible=!l.visible,true)),
        el('button',{class:'name',text:l.name,onclick:()=>{E.selected=l.id;renderPanel();}}),
        btn(l.locked?'▣':'◇',()=>edit(()=>l.locked=!l.locked,true)));
      r.draggable=true;r.ondragstart=e=>e.dataTransfer.setData('text/plain',l.id);r.ondragover=e=>e.preventDefault();
      r.ondrop=e=>{e.preventDefault();const i=E.board.layers.findIndex(x=>x.id===e.dataTransfer.getData('text/plain')),j=E.board.layers.indexOf(l);if(i>=0&&j>=0)edit(()=>{const [v]=E.board.layers.splice(i,1);E.board.layers.splice(j,0,v);},true);};list.append(r);
    });
    content(list);const l=E.layer;if(!l)return;
    const change=(k,v)=>edit(()=>l[k]=v);
    content(group('Layer properties',field('Name',l.name,v=>change('name',v)),
      range('Opacity',l.opacity,0,1,.01,v=>change('opacity',v)),
      range('Rotation',l.rotation,-180,180,1,v=>change('rotation',v)),
      row(field('Width %',Math.round(l.w*100),v=>change('w',Math.max(.01,v/100)),'number'),field('Height %',Math.round(l.h*100),v=>change('h',Math.max(.01,v/100)),'number')),
      select('Blend',l.blend,['source-over','multiply','screen','overlay','darken','lighten','difference','soft-light'],v=>change('blend',v)),
      select('Path operation',l.op,['union','subtract','intersect','exclude'],v=>change('op',v)),
      field('Fill',l.fill,v=>change('fill',v),'color'),check('Gradient',l.gradient,v=>change('gradient',v)),
      field('Gradient end',l.end,v=>change('end',v),'color'),
      ...(l.shape==='text'?[field('Text',l.text||'',v=>change('text',v)),select('Font',l.font||'Segoe UI',['Segoe UI','Arial','Georgia','Consolas','Impact'],v=>change('font',v)),
        range('Text curve',l.curve||0,-1,1,.05,v=>change('curve',v))]:[]),
      ...(l.shape==='image'?[select('Image mask',l.mask||'none',['none','ellipse','squircle','shield','diamond'],v=>change('mask',v==='none'?null:v))]:[]),
      field('Group name',l.group||'',v=>change('group',v)),
      row(btn('Copy',()=>E.duplicate()),btn('Delete',()=>E.remove()))));
    content(group('Group',row(btn('Select group',()=>{if(l.group){E.group=l.group;toast('Group: '+l.group);}}),
      btn('Lock group',()=>{if(l.group)edit(()=>E.board.layers.filter(x=>x.group===l.group).forEach(x=>x.locked=true),true);})),
      btn('Hide group',()=>{if(l.group)edit(()=>E.board.layers.filter(x=>x.group===l.group).forEach(x=>x.visible=false),true);})));
  }
  function elementsPanel(){
    const shapes=['path','squircle','ellipse','ring','arc','rect','pill','triangle','diamond','hexagon','star','spark','folder','shield'];
    content(group('Shapes',el('div',{class:'tile-grid'},shapes.map(s=>el('button',{class:'tile',onclick:()=>E.add(s,{name:s,...(s==='path'?{points:[[0,-.5],[.5,.5],[-.5,.5]]}:{})})},el('b',{text:({squircle:'▢',ellipse:'●',ring:'◯',arc:'◔',star:'★',spark:'✦',shield:'⬟',folder:'▰'})[s]||'◆'}),el('small',{text:s}))))));
    content(group('Creative assets',btn('Add text',()=>E.add('text',{name:'Text',text:'Your title',w:.55,h:.12,gradient:false,fill:'#ffffff'})),
      btn('Import image',()=>$('imageOpen').click()),hint('Drop an image onto the canvas to insert it.')));
    content(group('Materials',...['Liquid Glass','Acrylic','Brushed Metal','Soft Clay','Frosted','Flat Fluent'].map((m,i)=>btn(m,()=>{
      if(!E.layer)return;const pairs=[['#d3c5ff','#6855d4'],['#9fe8ee','#367bad'],['#f1e8d6','#68768e'],['#ffd5b4','#ce786b'],['#c8e7ff','#8495c1'],['#408af4','#408af4']];
      edit(()=>{E.layer.fill=pairs[i][0];E.layer.end=pairs[i][1];E.layer.gradient=i!==5;E.layer.stroke='#e7e1ff';E.layer.strokeWidth=i<2?2:0;},true);
    }))));
    const light=el('input',{type:'range',min:0,max:360,value:45,oninput:e=>{if(!E.layer)return;const a=+e.target.value;E.layer.light=a;E.layer.strokeWidth=2;invalidate();}});
    content(group('Light direction',hint('Adjust the highlight direction on the selected layer.'),light));
    const bg=E.board;
    content(group('Background studio',check('Transparent',bg.transparent,v=>edit(()=>bg.transparent=v)),
      select('Fill',bg.bgMode||'solid',['solid','linear','radial','conic'],v=>edit(()=>bg.bgMode=v)),
      field('Colour',bg.bg,v=>edit(()=>bg.bg=v),'color'),field('Gradient end',bg.bgEnd||'#514297',v=>edit(()=>bg.bgEnd=v),'color')));
    content(group('Image frames',hint('Select an image layer, then choose a mask in Layers.')));
  }
  function gradePanel(){
    const get=()=>gradeTarget==='layer'&&E.layer?E.layer:E.board;
    const read=()=>get().grade||ChromaGrade.defaults();
    const set=(fn)=>{E.checkpoint();const t=get();t.grade ||= ChromaGrade.defaults();fn(t.grade);invalidate();};
    const g=read();
    content(group('Adjustment target',select('Apply to',gradeTarget,['global','layer'],v=>{gradeTarget=v;renderPanel();}),
      row(btn('Reset',()=>edit(()=>{get().grade=null;},true)),btn('Copy grade',()=>{window.copiedGrade=ChromaEditor.clone(read());toast('Grade copied');}),
      btn('Paste',()=>{if(window.copiedGrade)edit(()=>{get().grade=ChromaEditor.clone(window.copiedGrade);},true);}))));
    const controls=(names)=>names.map(([k,label,min,max,step])=>range(label,g[k],min,max,step,v=>set(x=>x[k]=v)));
    content(group('Tone & light',...controls([['exposure','Exposure',-2,2,.05],['brightness','Brightness',-.5,.5,.01],['contrast','Contrast',-1,1,.01],['gamma','Gamma',.2,3,.05],['fade','Fade',0,1,.01]])));
    content(group('Colour & presence',...controls([['temperature','Temperature',-1,1,.01],['tint','Tint',-1,1,.01],['saturation','Saturation',-1,1,.01],['vibrance','Vibrance',-1,1,.01]])));
    for(const [k,label] of [['shadow','Shadows'],['mid','Midtones'],['highlight','Highlights']]){
      const wheel=el('div',{class:'grade-wheel',role:'img','aria-label':label+' colour wheel'}),dot=el('span',{class:'wheel-dot'});
      wheel.append(dot);
      function place(hex){const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
        const [r,g,b]=rgb,hi=Math.max(...rgb),lo=Math.min(...rgb),d=hi-lo;
        let h=d?(hi===r?((g-b)/d+6)%6:hi===g?(b-r)/d+2:(r-g)/d+4)/6:0;
        const sat=hi?d/hi:0,angle=h*2*Math.PI;dot.style.left=(50+Math.cos(angle)*sat*45)+'%';dot.style.top=(50+Math.sin(angle)*sat*45)+'%';}
      function pick(e){const r=wheel.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.45),y=(e.clientY-r.top-r.height/2)/(r.height*.45);
        const h=(Math.atan2(y,x)/(2*Math.PI)+1)%1,sat=Math.min(1,Math.hypot(x,y)),v=.85;
        const q=h*6,i=Math.floor(q),f=q-i,p=v*(1-sat),t=v*(1-sat*(1-f)),u=v*(1-sat*f);
        const rgb=[[v,t,p],[u,v,p],[p,v,t],[p,u,v],[t,p,v],[v,p,u]][i%6];
        const hex='#'+rgb.map(n=>Math.round(n*255).toString(16).padStart(2,'0')).join('');
        set(x=>x[k]=hex);place(hex);}
      let down=false;wheel.onpointerdown=e=>{down=true;wheel.setPointerCapture(e.pointerId);pick(e);};
      wheel.onpointermove=e=>{if(down)pick(e);};wheel.onpointerup=wheel.onpointercancel=()=>down=false;place(g[k]);
      content(group(label,wheel,field('Grade colour',g[k],v=>{set(x=>x[k]=v);place(v);},'color'),range('Amount',g[k+'Amount'],0,1,.01,v=>set(x=>x[k+'Amount']=v))));
    }
    let channel=0;const hsl=group('HSL mixer');
    const hsel=select('Channel','Red',['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'],v=>{
      channel=['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'].indexOf(v);drawHsl();
    });hsl.append(hsel);
    const hs=el('div');hsl.append(hs);
    function drawHsl(){hs.replaceChildren(...[['Hue',-180,180,1],['Saturation',-1,1,.01],['Luminance',-1,1,.01]].map(([n,a,b,s],i)=>
      range(n,g.hsl[channel][i],a,b,s,v=>set(x=>x.hsl[channel][i]=v))));}drawHsl();content(hsl);
    const curveCanvas=el('canvas',{class:'curve',width:240,height:150}),cx=curveCanvas.getContext('2d');
    function paintCurve(){const p=read().curves[curveChannel];cx.clearRect(0,0,240,150);cx.strokeStyle='#555078';cx.lineWidth=1;
      for(let i=1;i<4;i++){cx.beginPath();cx.moveTo(i*60,0);cx.lineTo(i*60,150);cx.moveTo(0,i*37.5);cx.lineTo(240,i*37.5);cx.stroke();}
      cx.strokeStyle='#bcaaff';cx.lineWidth=2;cx.beginPath();p.forEach(([x,y],i)=>i?cx.lineTo(x*240,(1-y)*150):cx.moveTo(x*240,(1-y)*150));cx.stroke();
      for(const [x,y] of p){cx.beginPath();cx.arc(x*240,(1-y)*150,4,0,7);cx.fillStyle='#e9e1ff';cx.fill();}}
    let cp=-1;
    curveCanvas.onpointerdown=e=>{const r=curveCanvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=1-(e.clientY-r.top)/r.height;
      const p=read().curves[curveChannel];cp=p.findIndex(([a,b])=>Math.hypot(a-x,b-y)<.12);E.checkpoint();get().grade ||= ChromaGrade.defaults();
      if(cp<0){get().grade.curves[curveChannel].push([x,y]);get().grade.curves[curveChannel].sort((a,b)=>a[0]-b[0]);cp=get().grade.curves[curveChannel].findIndex(v=>v[0]===x);}
      curveCanvas.setPointerCapture(e.pointerId);paintCurve();invalidate();};
    curveCanvas.onpointermove=e=>{if(cp<0)return;const r=curveCanvas.getBoundingClientRect(),p=get().grade.curves[curveChannel];
      p[cp][0]=cp===0?0:cp===p.length-1?1:Math.max(p[cp-1][0]+.001,Math.min(p[cp+1][0]-.001,(e.clientX-r.left)/r.width));
      p[cp][1]=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));paintCurve();invalidate();};
    curveCanvas.onpointerup=()=>{cp=-1;persist();};curveCanvas.ondblclick=()=>{set(x=>x.curves[curveChannel]=[[0,0],[.5,.5],[1,1]]);paintCurve();};
    content(group('Tone curves',select('Channel',['RGB','Red','Green','Blue'][curveChannel],['RGB','Red','Green','Blue'],v=>{curveChannel=['RGB','Red','Green','Blue'].indexOf(v);paintCurve();}),
      curveCanvas,hint('Drag points. Double-click to reset.')));paintCurve();
    const looks={'Apple Studio Glass':{contrast:.18,vibrance:.25,temperature:-.12},'Obsidian Moody':{contrast:.35,brightness:-.12,vignette:.3},
      'Teal & Orange':{temperature:.18,saturation:.16},'Warm Film':{temperature:.32,fade:.15,grain:.2},'Cyber Neon':{saturation:.4,contrast:.2},
      'Pastel Dream':{fade:.32,brightness:.08},'Crisp Daylight':{contrast:.12,vibrance:.15},'Vintage Fade':{fade:.4,temperature:.2},
      'Emerald Noir':{tint:-.3,contrast:.25},'High-Key Pop':{brightness:.15,saturation:.2},'Duotone':{tint:.25,saturation:-.55}};
    content(group('Looks',...Object.entries(looks).map(([name,values])=>btn(name,()=>set(x=>Object.assign(x,values)))),
      btn('Import .cube LUT',()=>$('cubeOpen').click()),range('LUT intensity',g.lutAmount,0,1,.01,v=>set(x=>x.lutAmount=v))));
    content(group('Optical finishing',...controls([['vignette','Vignette',0,1,.01],['grain','Film grain',0,1,.01]]),
      btn('Auto balance',()=>set(x=>Object.assign(x,{contrast:.1,vibrance:.15,fade:0}))),
      btn('Save grade preset',()=>ChromaFormats.download(new Blob([JSON.stringify(read())],{type:'application/json'}),'chroma-grade.json'))));
    if(art){const hc=el('canvas',{class:'hist',width:240,height:70}),hc2=hc.getContext('2d'),hist=ChromaGrade.histogram(art);
      const max=Math.max(...hist.flat(),1);hist.forEach((v,k)=>{hc2.fillStyle=['#ff646480','#6ceb9b80','#7da4ff80'][k];v.forEach((n,i)=>hc2.fillRect(i*7.5,70-n/max*68,7, n/max*68));});
      content(group('RGB histogram',hc,check('Compare original',!!window.compareOriginal,v=>{window.compareOriginal=v;invalidate();})));}
  }
  function previewPanel(){
    const c=el('canvas',{width:250,height:190,class:'hist'}),x=c.getContext('2d');
    let context='Taskbar',light=false;
    function paint(){
      const bg=x.createLinearGradient(0,0,250,190);bg.addColorStop(0,light?'#d8e5fb':'#18234b');bg.addColorStop(1,light?'#bdb5e4':'#4e376d');x.fillStyle=bg;x.fillRect(0,0,250,190);
      const box=(a,b,w,h,r,col)=>{x.fillStyle=col;x.beginPath();x.roundRect(a,b,w,h,r);x.fill();};
      const icon=(a,b,n)=>{if(art)x.drawImage(art,a,b,n,n);};
      const chrome=light?'#f1eff8':'#29283e',ink=light?'#34324b':'#dedcf3';
      if(context==='Desktop'){icon(18,18,36);x.fillStyle=ink;x.font='11px Segoe UI';x.fillText('Design',17,68);}
      else if(context==='Taskbar'||context==='System tray'){
        box(6,151,238,34,12,chrome);
        if(context==='Taskbar'){for(let i=0;i<5;i++)box(65+i*27,158,18,18,5,i===2?'#887cf0':'#7292c4');icon(119,156,23);}
        else{icon(189,158,16);x.fillStyle=ink;x.font='10px Segoe UI';x.fillText('12:45',211,171);}
      }else if(context==='Explorer'){box(13,17,224,150,12,chrome);x.fillStyle=ink;x.font='12px Segoe UI';x.fillText('File Explorer',26,39);box(24,50,200,16,5,'#8885ac55');icon(38,81,53);x.fillText('Design.ico',32,151);}
      else if(context==='Start menu'){box(37,12,176,165,14,chrome);x.fillStyle=ink;x.font='12px Segoe UI';x.fillText('Pinned',51,34);for(let i=0;i<8;i++)box(54+(i%4)*39,46+Math.floor(i/4)*37,23,23,7,'#8583bc66');icon(53,45,26);}
      else{box(18,40,214,110,14,chrome);for(let i=0;i<4;i++)box(29+i*50,65,42,57,7,'#8885ac55');icon(34,72,32);}
    }
    paint();content(group('Windows context preview',select('Context',context,['Taskbar','Desktop','Explorer','Start menu','Alt+Tab','System tray'],v=>{context=v;paint();}),
      check('Light Windows appearance',light,v=>{light=v;paint();}),c,hint('Illustrative Windows context preview.')));
    content(group('Pixel overrides',hint(E.variant?'Editing '+E.variant+' px override.':'Editing master artwork. Choose a size to customize its artwork.'),
      ...(E.variant?[btn('Return to master',()=>E.master())]:[]),
      ...ChromaFormats.iconSizes.map(n=>btn(n+' px'+(E.baseBoard.iconOverrides?.[n]?' · customized':''),()=>E.editSize(n)))));
  }
  function settingsPanel(){
    const update=(key,val)=>{S[key]=val;document.documentElement.style.setProperty('--radius',S.radius+'px');
      document.documentElement.style.setProperty('--accent',S.accent);applyTheme();saveSettings();invalidate();};
    const theme=select('Appearance',S.theme,['auto','day','night'],v=>{
      const change=()=>update('theme',v);
      if(document.startViewTransition&&!S.reduced)document.startViewTransition(change);else change();
    });
    content(group('Appearance',theme,field('Accent',S.accent,v=>update('accent',v),'color'),
      select('Backdrop',S.backdrop,['Aurora','Prism Silk','Midnight Ocean','Warm Sunset','Pearl Studio','Minimal Matte'],v=>{backdrop=null;update('backdrop',v);}),
      btn('Upload backdrop',()=>$('backdropOpen').click())));
    content(group('Glass optics',field('Tint',S.tint,v=>update('tint',v),'color'),
      ...[['frost','Frost',0,1,.01],['refraction','Refraction',0,2,.01],['rim','Rim brightness',0,1,.01],['radius','Corner radius',8,48,1]].map(([k,n,a,b,s])=>range(n,S[k],a,b,s,v=>update(k,v))),
      check('Chromatic dispersion',S.dispersion,v=>update('dispersion',v))));
    content(group('Motion',select('Energy',S.energy,['calm','snappy','bouncy'],v=>update('energy',v)),
      range('Dock magnification',S.magnify,0,1,.05,v=>update('magnify',v)),check('Cursor sheen',S.sheen,v=>update('sheen',v)),
      check('Ambient animation',S.ambient,v=>update('ambient',v)),check('Sound effects',S.sound,v=>update('sound',v)),hint('Reduced-motion system preferences are respected.')));
    content(group('Performance',select('Quality',S.quality,['ultra','balanced','lite'],v=>update('quality',v)),
      hint(optics.gl?'WebGL optical compositor active.':'2D fallback active. Refraction is unavailable.')));
    content(group('Workspace',select('Layout',S.workspace,['Icon Lab','Image Studio','Colour Grading','AI Playground','Focus Mode'],v=>{
      update('workspace',v);if(v==='Focus Mode')$('drawer').hidden=true;else showPanel(({'Icon Lab':'elements','Image Studio':'layers','Colour Grading':'grade','AI Playground':'ai'})[v]);
    })));
  }
  function dataBlob(data){return fetch(data).then(r=>r.blob());}
  function readFile(file){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file);});}
  async function importImage(file){if(!file||!file.type.startsWith('image/'))return;
    const src=await readFile(file),im=new Image();im.onload=()=>{const ratio=im.width/im.height,base=.42;
      E.add('image',{name:file.name||'Image',src,gradient:false,w:ratio>=1?base:base*ratio,h:ratio>=1?base*E.board.width/E.board.height/ratio:base});};im.src=src;}
  $('imageOpen').onchange=async e=>{try{await importImage(e.target.files[0]);}catch(err){toast(err.message);}e.target.value='';};
  hit.addEventListener('dragover',e=>e.preventDefault());hit.addEventListener('drop',e=>{e.preventDefault();importImage(e.dataTransfer.files[0]).catch(err=>toast(err.message));});
  $('backdropOpen').onchange=async e=>{const f=e.target.files[0];if(!f)return;const im=new Image();im.onload=()=>{backdrop=im;invalidate();toast('Custom backdrop loaded for this session');};im.src=await readFile(f);e.target.value='';};
  function aiPanel(){
    const provider=select('Provider',aiProvider,['openai','gemini'],v=>{aiProvider=v;renderPanel();});
    const key=el('input',{type:'password',value:aiKey[aiProvider],autocomplete:'off',placeholder:'Session API key',oninput:e=>aiKey[aiProvider]=e.target.value});
    const model=field('Model ID',aiModel[aiProvider],v=>aiModel[aiProvider]=v);
    content(group('Image provider',provider,el('label',{class:'field'},'API key · session only',key),model,
      hint('Requests go directly to the selected provider and may incur API charges. Keys stay in this session.')));
    const prompt=el('textarea',{rows:5,value:aiDraft,placeholder:'Describe the image or edit…',oninput:e=>aiDraft=e.target.value}),style=el('select',{onchange:e=>aiStyle=e.target.value});
    const styles=['Apple Liquid Glass 3D','Windows Fluent','Minimal Vector','Clay 3D','Isometric','Glossy Chrome','Neon','Watercolour','Studio Photo','Sticker','Cinematic Poster'];
    styles.forEach(s=>style.append(el('option',{text:s,value:s})));style.value=aiStyle;
    const constraint=el('textarea',{rows:2,value:aiConstraint,placeholder:'What should stay unchanged?',oninput:e=>aiConstraint=e.target.value});
    const quality=select('OpenAI quality','medium',['low','medium','high','auto'],v=>aiQuality=v);
    quality.querySelector('select').value=aiQuality;
    const transparent=check('Transparent background',aiTransparent,v=>aiTransparent=v);
    const refList=el('div',{class:'mini',text:refs.map(f=>f.name).join(', ')||'No references'});
    const refInput=el('input',{type:'file',accept:'image/*',multiple:true,hidden:true,onchange:e=>{
      activeMask=null;refs=Array.from(e.target.files).slice(0,4).map(f=>({blob:f,name:f.name}));renderPanel();}});
    content(group('Prompt',prompt,el('label',{class:'field'},'Style',style),
      btn('Enhance prompt',()=>prompt.value=ChromaProviders.enhance(prompt.value,style.value)),
      el('label',{class:'field'},'Preserve / constraints',constraint),quality,transparent,
      select('Aspect ratio',aiAspect,['1:1','3:2','2:3'],v=>aiAspect=v),
      select('OpenAI format',aiFormat,['png','webp','jpeg'],v=>aiFormat=v),
      select('Variations',String(aiCount),['1','2','3'],v=>aiCount=+v),
      row(btn('References',()=>refInput.click()),btn('Clear',()=>{refs=[];activeMask=null;renderPanel();})),refInput,refList,
      btn('Use selected layer',async()=>{if(E.layer?.shape!=='image'){toast('Select an image layer first');return;}
        activeMask=null;refs=[{blob:await dataBlob(E.layer.src),name:'selected.png'}];renderPanel();}),
      btn('Paint edit mask',()=>maskStudio(prompt,style,constraint)),
      btn('Generate',()=>generateAI({prompt:prompt.value,style:style.value,constraint:constraint.value}), 'focal'),
      btn('Compare providers',()=>generateAI({prompt:prompt.value,style:style.value,constraint:constraint.value,arena:true}))));
    if(aiHistory.length)content(group('Generation history',...aiHistory.slice().reverse().map((item,i)=>
      btn(item.provider+' · '+item.prompt.slice(0,22),()=>showResult(item)))));
    content(hint('Demo mode shows a locally generated composition. Live generation requires a provider key.'));
    content(btn('Preview demo result',()=>{const c=ChromaEditor.render(ChromaEditor.starter(),512,512);
      showResult({src:c.toDataURL(),provider:'Local demo',prompt:'Procedural star'});}));
  }
  let aiQuality='medium',aiTransparent=false,activeMask=null,aiAspect='1:1',aiFormat='png',aiCount=1;
  async function generateAI(o){
    if(!o.prompt.trim()){toast('Enter a prompt first');return;}
    const providers=o.arena?['openai','gemini']:[aiProvider];
    if(providers.some(p=>!aiKey[p])){toast('Enter the required provider key first');return;}
    if(!confirm('Send this prompt'+(refs.length?' and reference images':'')+' to '+providers.join(' and ')+'? Up to '+(providers.length*aiCount)+' image requests may cost money.'))return;
    const prompt=ChromaProviders.enhance(o.prompt,o.style)+(o.constraint?'\nPreserve: '+o.constraint:'');
    modal('Creating artwork',el('div',{class:'brewing'}),hint('Waiting for the provider response…'));
    const run=async p=>{const src=await ChromaProviders[p]({key:aiKey[p],model:aiModel[p],prompt,quality:aiQuality,
      transparent:aiTransparent,format:aiTransparent&&aiFormat==='jpeg'?'png':aiFormat,
      aspect:aiAspect,size:({'1:1':'1024x1024','3:2':'1536x1024','2:3':'1024x1536'})[aiAspect],references:refs,mask:activeMask});const result={src,provider:p,prompt};aiHistory.push(result);return result;};
    const results=await Promise.allSettled(Array.from({length:aiCount},()=>providers).flat().map(run));const ok=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
    if(!ok.length){modal('Generation failed',hint(results[0].reason.message),btn('Return to AI Studio',()=>$('modal').close()));return;}
    if(ok.length===1){showResult(ok[0]);return;}
    modal('Compare results',el('div',{class:'tile-grid'},ok.map(r=>el('div',{},el('img',{src:r.src,style:'width:100%;border-radius:14px'}),
      btn('Use '+r.provider,()=>showResult(r))))));
  }
  function showResult(r){
    modal('Review artwork',el('img',{src:r.src,style:'width:100%;max-height:50vh;object-fit:contain;border-radius:18px'}),
      hint(r.provider+' · '+r.prompt.slice(0,100)),row(
        btn('Insert layer',()=>{E.add('image',{name:r.provider+' image',src:r.src,gradient:false});$('modal').close();toast('Image inserted');},'focal'),
        btn('Replace canvas',()=>{edit(()=>{E.board.layers=[ChromaEditor.layer('image',{name:r.provider,src:r.src,gradient:false,w:1,h:1})];E.selected=E.board.layers[0].id;},true);$('modal').close();}),
        btn('Save image',async()=>ChromaFormats.download(await dataBlob(r.src),'chroma-generated.png'))));
  }
  function maskStudio(prompt,style,constraint){
    const base=ChromaEditor.render(E.board,1024,1024),c=el('canvas',{width:512,height:512,style:'width:100%;touch-action:none;border-radius:16px;cursor:crosshair'});
    const g=c.getContext('2d'),mask=ChromaEditor.canvas(1024,1024),m=mask.getContext('2d');m.fillStyle='#000';m.fillRect(0,0,1024,1024);
    let painting=false;function paint(){g.clearRect(0,0,512,512);g.drawImage(base,0,0,512,512);g.save();g.globalAlpha=.36;g.globalCompositeOperation='source-over';
      const overlay=ChromaEditor.canvas(1024,1024),o=overlay.getContext('2d');o.fillStyle='#f682ff';o.fillRect(0,0,1024,1024);o.globalCompositeOperation='destination-out';o.drawImage(mask,0,0);g.drawImage(overlay,0,0,512,512);g.restore();}
    function dab(e){const r=c.getBoundingClientRect();m.save();m.globalCompositeOperation='destination-out';m.beginPath();
      m.arc((e.clientX-r.left)/r.width*1024,(e.clientY-r.top)/r.height*1024,45,0,Math.PI*2);m.fill();m.restore();paint();}
    c.onpointerdown=e=>{painting=true;c.setPointerCapture(e.pointerId);dab(e);};c.onpointermove=e=>{if(painting)dab(e);};c.onpointerup=()=>painting=false;
    paint();modal('Paint the area to edit',c,hint('Paint the area that the image provider may change. Masked edits use OpenAI.'),
      btn('Use mask',async()=>{const b=await ChromaFormats.blob(base),mb=await ChromaFormats.blob(mask);refs=[{blob:b,name:'canvas.png'}];activeMask=mb;$('modal').close();showPanel('ai');toast('Mask and canvas reference ready');},'focal'));
  }
  function exportModal(){
    const b=E.board,formats=['PNG','JPEG','WebP','SVG','ICO','Icon ZIP'],format=el('select');formats.forEach(f=>format.append(el('option',{value:f,text:f})));
    const scale=el('select');['1×','2×','4×'].forEach(s=>scale.append(el('option',{value:s,text:s})));
    let quality=.92;const q=range('Quality',.92,.1,1,.01,v=>quality=v);
    const sizeChecks=ChromaFormats.iconSizes.map(n=>({n,box:el('input',{type:'checkbox',checked:true})}));
    const sizes=el('div',{},sizeChecks.map(({n,box})=>el('label',{class:'field'},box,' '+n+' px')));
    const status=hint('Exports use the current artboard. ICO uses square frames.');
    const go=btn('Export file',async()=>{
      try{go.disabled=true;status.textContent='Rendering…';const f=format.value,sc=parseInt(scale.value),w=Math.min(4096,b.width*sc),h=Math.min(4096,b.height*sc);
        const name=(b.name||'Chroma').replace(/[^\w -]/g,'').trim()||'Chroma';let out;
        const frames=()=>sizeChecks.filter(x=>x.box.checked).map(({n})=>({size:n,canvas:ChromaEditor.render(E.baseBoard.iconOverrides?.[n]||E.baseBoard,n,n)}));
        if(f==='SVG'){out=new Blob([await ChromaEditor.svg(b)],{type:'image/svg+xml'});ChromaFormats.download(out,name+'.svg');}
        else if(f==='ICO'||f==='Icon ZIP'){const fs=frames();if(!fs.length)throw Error('Select at least one icon size.');
          if(f==='ICO')ChromaFormats.download(await ChromaFormats.ico(fs),name+'.ico');
          else{const entries=await Promise.all(fs.map(async v=>[name+'-'+v.size+'.png',await ChromaFormats.blob(v.canvas)]));
            entries.push([name+'.ico',await ChromaFormats.ico(fs)]);ChromaFormats.download(await ChromaFormats.zip(entries),name+'.zip');}}
        else{const c=ChromaEditor.render(b,w,h),mime={PNG:'image/png',JPEG:'image/jpeg',WebP:'image/webp'}[f];
          out=await ChromaFormats.blob(c,mime,quality);if(out.type!==mime)throw Error('This browser does not support '+f+' encoding.');
          ChromaFormats.download(out,name+'.'+({PNG:'png',JPEG:'jpg',WebP:'webp'}[f]));}
        $('modal').close();toast('Export ready');
      }catch(e){status.textContent=e.message;}finally{go.disabled=false;}
    },'focal');
    modal('Export studio',el('label',{class:'field'},'Format',format),el('label',{class:'field'},'Scale',scale),q,
      el('details',{},el('summary',{text:'Icon frame sizes'}),sizes),status,row(go,btn('Copy PNG',async()=>{
        try{const png=await ChromaFormats.blob(ChromaEditor.render(b,b.width,b.height));await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);toast('PNG copied');}
        catch{toast('Clipboard unavailable in this browser');}})));
  }
  $('export').onclick=exportModal;
  function saveProject(){ChromaFormats.download(new Blob([JSON.stringify(E.project)],{type:'application/json'}),(E.project.name||'Chroma')+'.glass.json');toast('Project saved');}
  $('save').onclick=saveProject;
  $('open').onclick=$('welcomeOpen').onclick=()=>$('fileOpen').click();
  $('fileOpen').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const text=await f.text();E.load(f.name.endsWith('.chroma')?ChromaFormats.legacy(text):JSON.parse(text));
    if($('welcome').open)$('welcome').close();zoom=1;pan={x:0,y:0};toast('Project opened');}catch(err){toast(err.message);}finally{e.target.value='';}};
  $('cubeOpen').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const lut=ChromaGrade.parseCube(await f.text());
    edit(()=>{const target=gradeTarget==='layer'&&E.layer?E.layer:E.board;target.grade ||= ChromaGrade.defaults();target.grade.lut=lut;},true);toast('LUT applied');}
    catch(err){toast(err.message);}finally{e.target.value='';}};
  function pagesModal(){
    const name=field('Artboard name',E.board.name,v=>newName=v);let newName=E.board.name;
    const dims={w:E.board.width,h:E.board.height};
    const custom=row(field('Width px',dims.w,v=>dims.w=v,'number'),field('Height px',dims.h,v=>dims.h=v,'number'),
      btn('Resize',()=>{if(dims.w>=16&&dims.h>=16&&dims.w<=4096&&dims.h<=4096){edit(()=>{E.board.width=Math.round(dims.w);E.board.height=Math.round(dims.h);},true);$('modal').close();}else toast('Use dimensions from 16 to 4096 px');}));
    modal('Artboards',name,custom,row(btn('Rename',()=>{edit(()=>E.board.name=newName,true);$('modal').close();}),
      btn('Duplicate',()=>{edit(()=>{const b=ChromaEditor.clone(E.board);b.id=ChromaEditor.id();b.name+=' copy';E.project.boards.push(b);E.project.active=E.project.boards.length-1;},true);$('modal').close();}),
      btn('Delete',()=>{if(E.project.boards.length<2)return;edit(()=>{E.project.boards.splice(E.project.active,1);E.project.active=Math.max(0,E.project.active-1);E.selected=null;},true);$('modal').close();})),
      row(btn('Move left',()=>movePage(-1)),btn('Move right',()=>movePage(1))),
      group('Add format',...Object.entries(ChromaFormats.presets).map(([n,[w,h]])=>btn(n,()=>{E.addBoard(w,h,n);$('modal').close();}))),
      group('Resize current',...Object.entries(ChromaFormats.presets).map(([n,[w,h]])=>btn(n,()=>{edit(()=>{E.board.width=w;E.board.height=h;},true);$('modal').close();}))));
  }
  function movePage(d){const i=E.project.active,j=i+d;if(j<0||j>=E.project.boards.length)return;
    edit(()=>{const [b]=E.project.boards.splice(i,1);E.project.boards.splice(j,0,b);E.project.active=j;},true);$('modal').close();}
  $('addPage').onclick=pagesModal;$('pageLabel').onclick=pagesModal;$('pageLabel').title='Manage artboards';$('pageLabel').style.cursor='pointer';
  $('prevPage').onclick=()=>E.selectBoard(E.project.active-1);$('nextPage').onclick=()=>E.selectBoard(E.project.active+1);
  function welcome(){if(!$('welcome').open)$('welcome').showModal();}
  $('home').onclick=welcome;$('continue').onclick=()=>$('welcome').close();
  for(const [name,[w,h]] of Object.entries(ChromaFormats.presets)){
    $('templates').append(el('button',{class:'tile',onclick:()=>{
      E.checkpoint();E.variant=null;E.project={version:4,name,boards:[ChromaEditor.starter(w,h,name)],active:0};E.selected=E.board.layers[1].id;
      changed();$('welcome').close();zoom=1;pan={x:0,y:0};}},
      el('b',{text:name}),el('small',{text:w+' × '+h})));
  }
  document.addEventListener('keydown',e=>{
    if(e.target.matches('input,textarea,select'))return;
    if(e.key==='Escape'){if($('modal').open)$('modal').close();else if($('welcome').open)$('welcome').close();return;}
    if(e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();E.history(!e.shiftKey);}
    else if(e.ctrlKey&&e.key.toLowerCase()==='y'){e.preventDefault();E.history(false);}
    else if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();saveProject();}
    else if(e.ctrlKey&&e.key.toLowerCase()==='d'){e.preventDefault();E.duplicate();}
    else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();E.remove();}
    else if(e.key==='?'){modal('Keyboard shortcuts',hint('Ctrl+Z Undo · Ctrl+Y Redo · Ctrl+S Save · Ctrl+D Duplicate · Delete Remove · ? Help · Alt-drag Pan · Wheel Zoom'));}
  });
  ChromaMotion.bind(document,S);ChromaMotion.reorder($('dock'));ChromaMotion.dock($('dock'),S);
  document.documentElement.style.setProperty('--radius',S.radius+'px');document.documentElement.style.setProperty('--accent',S.accent);
  try{const p=JSON.parse(localStorage.getItem('chroma-recovery')||'null');if(p)E.load(p);}catch{}
  changed();showPanel('layers');welcome();
})();
