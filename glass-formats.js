window.ChromaFormats=(()=>{
  const presets={'Windows icon':[256,256],'YouTube thumbnail':[1280,720],'Instagram square':[1080,1080],
    'Instagram portrait':[1080,1350],'Story / Reel':[1080,1920],'Wallpaper 4K':[3840,2160],
    'Logo':[1024,1024],'Banner':[1500,500],'Sticker':[1024,1024]};
  const iconSizes=[16,24,32,48,64,128,256];
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  const blob=(c,type='image/png',q=.92)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Image export failed')),type,q));
  async function ico(frames){const bytes=await Promise.all(frames.map(async f=>new Uint8Array(await (await blob(f.canvas)).arrayBuffer())));
    const size=6+16*frames.length,head=new Uint8Array(size),v=new DataView(head.buffer);v.setUint16(2,1,true);v.setUint16(4,frames.length,true);
    let offset=size;frames.forEach((f,i)=>{const p=6+i*16;head[p]=f.size%256;head[p+1]=f.size%256;v.setUint16(p+4,1,true);v.setUint16(p+6,32,true);v.setUint32(p+8,bytes[i].length,true);v.setUint32(p+12,offset,true);offset+=bytes[i].length;});
    return new Blob([head,...bytes],{type:'image/x-icon'});}
  function crc32(a){let c=-1;for(const b of a){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^-1)>>>0;}
  async function zip(entries){const enc=new TextEncoder(),parts=[],central=[];let offset=0,cs=0;
    for(const [name,data] of entries){const n=enc.encode(name),b=new Uint8Array(await data.arrayBuffer()),crc=crc32(b),h=new Uint8Array(30+n.length),v=new DataView(h.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);h.set(n,30);
      const c=new Uint8Array(46+n.length),d=new DataView(c.buffer);d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);d.setUint16(6,20,true);d.setUint32(16,crc,true);d.setUint32(20,b.length,true);d.setUint32(24,b.length,true);d.setUint16(28,n.length,true);d.setUint32(42,offset,true);c.set(n,46);
      parts.push(h,b);central.push(c);offset+=h.length+b.length;cs+=c.length;}
    const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,cs,true);v.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:'application/zip'});}
  function legacy(xml){const doc=new DOMParser().parseFromString(xml,'application/xml');if(doc.querySelector('parsererror')||!doc.querySelector('Project'))throw Error('Invalid Chroma project');
    const root=doc.documentElement,get=(e,k,def)=>e.querySelector(':scope > '+k)?.textContent??def;
    const board={name:'Imported icon',width:512,height:512,bg:get(root,'Background','#10152e'),transparent:get(root,'Transparent','true')==='true',layers:[],grade:null};
    for(const e of root.querySelectorAll('Layers > Layer'))board.layers.push({id:crypto.randomUUID(),name:get(e,'Name','Layer'),shape:({Ellipse:'ellipse',Rectangle:'rect','Round rect':'squircle',Triangle:'triangle',Diamond:'diamond',Hexagon:'hexagon',Spark:'spark',Star:'star',Image:'image',Text:'text'})[get(e,'Shape','Ellipse')]||'ellipse',
      x:+get(e,'X',256)/512,y:+get(e,'Y',256)/512,w:+get(e,'W',120)/512,h:+get(e,'H',120)/512,
      rotation:+get(e,'Rotation',0),opacity:+get(e,'Opacity',100)/100,visible:get(e,'Visible','true')==='true',
      fill:get(e,'Fill','#8d9aff'),end:get(e,'FillEnd','#e39bfa'),gradient:get(e,'Gradient','false')==='true',
      text:get(e,'Text','Text'),src:get(e,'ImageData','')?'data:image/png;base64,'+get(e,'ImageData',''):null});
    return {version:4,name:'Imported Chroma',boards:[board],active:0};}
  return {presets,iconSizes,download,blob,ico,zip,legacy};
})();
