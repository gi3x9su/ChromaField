/* Shared motion and optical material settings. */
window.ChromaMotion = (() => {
  const springs = { calm:{k:120,d:23}, snappy:{k:250,d:25}, bouncy:{k:210,d:15} };
  const defaults = { theme:'auto', energy:'snappy', tint:'#7974c9', frost:0.12, refraction:0.7,
    rim:0.8, dispersion:true, radius:24, magnify:0.45, sheen:true, ambient:true, sound:false,
    quality:'balanced', backdrop:'Aurora', accent:'#a99bff', workspace:'Icon Lab' };
  function step(value, velocity, target, dt, mode) {
    const s=springs[mode] || springs.snappy, t=Math.min(0.032,Math.max(0,dt));
    velocity += ((target-value)*s.k-velocity*s.d)*t;
    return [value+velocity*t,velocity];
  }
  function bind(root, settings) {
    root.addEventListener('pointerdown',e=>{
      document.documentElement.style.setProperty('--wave-x',e.clientX+'px');
      document.documentElement.style.setProperty('--wave-y',e.clientY+'px');
    },true);
    root.addEventListener('pointermove',e=>{
      const b=e.target.closest('button,.glass,.tile');
      if(!b || !settings.sheen)return;
      const r=b.getBoundingClientRect();
      b.style.setProperty('--mx',((e.clientX-r.left)/r.width*100)+'%');
      b.style.setProperty('--my',((e.clientY-r.top)/r.height*100)+'%');
    });
    root.addEventListener('pointerdown',e=>{
      const b=e.target.closest('button,.tile'); if(!b || settings.reduced)return;
      const r=b.getBoundingClientRect(), pulse=document.createElement('span');
      pulse.className='pulse'; pulse.style.left=(e.clientX-r.left)+'px'; pulse.style.top=(e.clientY-r.top)+'px';
      b.append(pulse); pulse.addEventListener('animationend',()=>pulse.remove(),{once:true});
      if(settings.sound) {
        try { const a=bind.audio ||= new AudioContext(), o=a.createOscillator(), g=a.createGain();
          o.type='sine';o.frequency.value=740;g.gain.setValueAtTime(.018,a.currentTime);
          g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.08);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+.09);
        } catch {}
      }
    });
  }
  function dock(dock, settings) {
    const items=Array.from(dock.querySelectorAll('button')), scales=items.map(()=>[1,0]);
    let pointer=-1000, frame=0, last=0;
    dock.addEventListener('pointermove',e=>{pointer=e.clientX;start();});
    dock.addEventListener('pointerleave',()=>{pointer=-1000;start();});
    function start(){if(!frame)frame=requestAnimationFrame(tick);}
    function tick(t){const dt=last?(t-last)/1000:0.016;last=t;let moving=false;
      items.forEach((b,i)=>{const r=b.getBoundingClientRect(), dist=Math.abs(pointer-(r.left+r.width/2));
        const target=settings.reduced?1:1+settings.magnify*Math.exp(-dist*dist/4200);
        scales[i]=step(...scales[i],target,dt,settings.energy);
        b.style.transform='translateY('+(-(scales[i][0]-1)*13)+'px) scale('+scales[i][0]+')';
        if(Math.abs(scales[i][0]-target)>.001||Math.abs(scales[i][1])>.002)moving=true;
      });
      frame=moving?requestAnimationFrame(tick):0;if(!moving)last=0;
    }
  }
  function lens(container,active,settings){
    let l=container.querySelector('.travel-lens');
    if(!l){l=document.createElement('span');l.className='travel-lens';l.setAttribute('aria-hidden','true');container.prepend(l);}
    const b=container.querySelector('button[data-panel="'+active+'"]');
    if(!b){l.style.opacity=0;return;}
    const a=container.getBoundingClientRect(),r=b.getBoundingClientRect();
    l.style.opacity=1;l.style.width=r.width+'px';l.style.height=r.height+'px';
    l.style.transitionDuration=settings.reduced?'0ms':settings.energy==='bouncy'?'480ms':settings.energy==='calm'?'340ms':'260ms';
    l.style.transform='translate('+(r.left-a.left-container.clientLeft)+'px,'+(r.top-a.top-container.clientTop)+'px)';
  }
  function reorder(dock){
    let source=null;
    const key='chroma-dock-order';
    const restore=()=>{try{const order=JSON.parse(localStorage.getItem(key)||'[]');for(const p of order){
      const b=dock.querySelector('button[data-panel="'+p+'"]');if(b)dock.append(b);}}catch{}};
    restore();
    dock.querySelectorAll('button').forEach(b=>{b.draggable=true;
      b.addEventListener('dragstart',()=>source=b);
      b.addEventListener('dragover',e=>e.preventDefault());
      b.addEventListener('drop',e=>{e.preventDefault();if(source&&source!==b){dock.insertBefore(source,b);
        try{localStorage.setItem(key,JSON.stringify(Array.from(dock.querySelectorAll('button')).map(x=>x.dataset.panel)));}catch{}}source=null;});
      b.addEventListener('dragend',()=>source=null);
    });
  }
  return {springs,defaults,step,bind,dock,lens,reorder};
})();
