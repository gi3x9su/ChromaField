window.ChromaGrade=(()=>{
  const defaults=()=>({exposure:0,brightness:0,contrast:0,saturation:0,temperature:0,tint:0,gamma:1,
    vibrance:0,fade:0,vignette:0,grain:0,shadow:'#000000',mid:'#000000',highlight:'#000000',
    shadowAmount:0,midAmount:0,highlightAmount:0,hsl:Array.from({length:8},()=>[0,0,0]),
    curves:Array.from({length:4},()=>[[0,0],[.5,.5],[1,1]]),lut:null,lutAmount:1});
  const clamp=x=>Math.max(0,Math.min(1,x));
  function rgbHex(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);}
  function toHsl(r,g,b){const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
    if(!d)return [0,0,l];let h=max===r?((g-b)/d)%6:max===g?(b-r)/d+2:(r-g)/d+4;
    return [((h/6)%1+1)%1,d/(1-Math.abs(2*l-1)),l];}
  function fromHsl(h,s,l){const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h*6)%2-1)),m=l-c/2;
    const v=h<1/6?[c,x,0]:h<2/6?[x,c,0]:h<3/6?[0,c,x]:h<4/6?[0,x,c]:h<5/6?[x,0,c]:[c,0,x];return v.map(q=>q+m);}
  function curve(points,x){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(x<=b[0]){
    const t=clamp((x-a[0])/(b[0]-a[0]||1));return a[1]+(b[1]-a[1])*t;}}return points[points.length-1][1];}
  function parseCube(text){
    let size=0;const values=[];
    for(const line of text.split(/\r?\n/)){const s=line.split('#')[0].trim();if(!s)continue;
      if(s.startsWith('LUT_3D_SIZE')){size=Number(s.split(/\s+/)[1]);continue;}
      if(/^[+-]?(\d|\.)/.test(s)){const v=s.split(/\s+/).map(Number);if(v.length===3&&v.every(Number.isFinite))values.push(v.map(clamp));}}
    if(size<2||size>64||values.length!==size**3)throw Error('Expected a complete 3D .cube LUT (2–64).');
    return {size,values};
  }
  function lutSample(lut,r,g,b){const n=lut.size, p=[r,g,b].map(x=>clamp(x)*(n-1)),lo=p.map(Math.floor),f=p.map((x,i)=>x-lo[i]),out=[0,0,0];
    for(let z=0;z<2;z++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      const v=lut.values[Math.min(n-1,lo[0]+x)+n*Math.min(n-1,lo[1]+y)+n*n*Math.min(n-1,lo[2]+z)];
      const w=(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);for(let j=0;j<3;j++)out[j]+=v[j]*w;
    }return out;}
  function apply(canvas,g){if(window.ChromaGradeGPU?.apply(canvas,g))return canvas;const ctx=canvas.getContext('2d',{willReadFrequently:true}),w=canvas.width,h=canvas.height;
    const image=ctx.getImageData(0,0,w,h),d=image.data,colors=[g.shadow,g.mid,g.highlight].map(rgbHex);
    const exposure=2**g.exposure,contrast=1+g.contrast, gamma=1/Math.max(.1,g.gamma);
    const tables=g.curves.map(c=>Array.from({length:256},(_,i)=>curve(c,i/255)));
    for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
      let r=d[i]/255*exposure+g.brightness,gc=d[i+1]/255*exposure+g.brightness,b=d[i+2]/255*exposure+g.brightness;
      r=clamp((r-.5)*contrast+.5);gc=clamp((gc-.5)*contrast+.5);b=clamp((b-.5)*contrast+.5);
      r=clamp(r+g.temperature*.15+g.tint*.07)**gamma;gc=clamp(gc-g.tint*.1)**gamma;b=clamp(b-g.temperature*.15+g.tint*.07)**gamma;
      let [hue,s,l]=toHsl(r,gc,b);const channel=Math.floor((hue*8+.5)%8),v=g.hsl[channel];
      hue=(hue+v[0]/360+1)%1;s=clamp(s*(1+g.saturation+g.vibrance*(1-s)+v[1]));l=clamp(l+v[2]*.25);
      [r,gc,b]=fromHsl(hue,s,l);
      const lum=(r+gc+b)/3,weights=[(1-lum)**2,1-Math.abs(lum*2-1),lum**2],amount=[g.shadowAmount,g.midAmount,g.highlightAmount];
      [r,gc,b]=[r,gc,b].map((q,k)=>{let v=q;for(let j=0;j<3;j++)v+=(colors[j][k]-.5)*weights[j]*amount[j]*.35;return clamp(v*(1-g.fade*.3)+g.fade*.15);});
      [r,gc,b]=[r,gc,b].map((q,k)=>tables[k+1][Math.round(tables[0][Math.round(clamp(q)*255)]*255)]);
      if(g.lut){const v=lutSample(g.lut,r,gc,b);[r,gc,b]=[r,gc,b].map((q,k)=>q+(v[k]-q)*g.lutAmount);}
      const x=(i/4%w)/w,y=Math.floor(i/4/w)/h,dist=((x-.5)**2+(y-.5)**2)*2;
      const shade=1-g.vignette*dist,noise=g.grain?(((Math.sin(i*12.9898)*43758.5453)%1)-.5)*g.grain*.15:0;
      d[i]=clamp(r*shade+noise)*255;d[i+1]=clamp(gc*shade+noise)*255;d[i+2]=clamp(b*shade+noise)*255;
    }ctx.putImageData(image,0,0);return canvas;
  }
  function histogram(canvas){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d',{willReadFrequently:true});
    x.drawImage(canvas,0,0,128,128);const d=x.getImageData(0,0,128,128).data,h=Array.from({length:3},()=>new Array(32).fill(0));
    for(let i=0;i<d.length;i+=4)if(d[i+3])for(let k=0;k<3;k++)h[k][d[i+k]>>3]++;return h;}
  return {defaults,apply,parseCube,histogram,curve,lutSample};
})();
