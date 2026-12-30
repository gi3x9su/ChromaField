/* Optical compositor. All coordinates are CSS pixels, independent of device scale. */
window.ChromaOptics = class {
  constructor(canvas, settings) {
    this.canvas=canvas;this.settings=settings;this.gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
    if(!this.gl){this.fallback();return;}
    try {this.init();} catch(e){console.warn(e);this.fallback();}
  }
  fallback() {
    this.gl=null;
    const old=this.canvas, c=document.createElement('canvas');c.id=old.id;old.replaceWith(c);this.canvas=c;
    this.ctx=c.getContext('2d');document.documentElement.classList.add('optics-fallback');
  }
  init(){
    const gl=this.gl;
    const vertex='attribute vec2 a; varying vec2 uv; void main(){uv=(a+1.0)*0.5;gl_Position=vec4(a,0.,1.);}';
    const fragment=[
      'precision highp float; varying vec2 uv;',
      'uniform sampler2D tex; uniform vec2 viewport; uniform vec4 boxes[16]; uniform float radii[16];',
      'uniform int count; uniform float strength, rim, frost, dispersion; uniform vec3 tint;',
      'float sdf(vec2 p, vec4 b, float r){vec2 q=abs(p-(b.xy+b.zw*.5))-(b.zw*.5-vec2(r));return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}',
      'vec3 sampleAt(vec2 p){return texture2D(tex,clamp(vec2(p.x/viewport.x,1.-p.y/viewport.y),0.,1.)).rgb;}',
      'void main(){vec2 p=vec2(uv.x,1.-uv.y)*viewport;vec3 base=sampleAt(p), col=base;',
      'for(int i=0;i<16;i++){if(i>=count)break;vec4 b=boxes[i];float r=radii[i];float d=sdf(p,b,r);',
      'if(d<0.){vec2 n=normalize(vec2(sdf(p+vec2(.8,0),b,r)-sdf(p-vec2(.8,0),b,r),sdf(p+vec2(0,.8),b,r)-sdf(p-vec2(0,.8),b,r))+vec2(.00001));',
      'float edge=1.-smoothstep(0.,32.,-d);vec2 q=p-n*strength*(2.+19.*edge*edge);',
      'vec2 shift=n*dispersion*edge*1.8;vec3 glass=vec3(sampleAt(q+shift).r,sampleAt(q).g,sampleAt(q-shift).b);',
      'vec3 soft=(sampleAt(q+vec2(1.5,0))+sampleAt(q-vec2(1.5,0))+sampleAt(q+vec2(0,1.5))+sampleAt(q-vec2(0,1.5)))*.25;',
      'glass=mix(glass,soft,frost);float lum=dot(glass,vec3(.2126,.7152,.0722));',
      'glass=mix(glass,tint, .06+frost*.12);glass=mix(glass,vec3(lum>.62?.12:.95),.07);',
      'float key=max(0.,dot(n,normalize(vec2(-.7,-.7))));float bounce=max(0.,dot(n,normalize(vec2(.7,.7))));',
      'float line=1.-smoothstep(.2,2.0,-d);float shine=line*(.16+rim*(.85*key+.34*bounce));',
      'float fringe=(1.-smoothstep(1.,3.2,-d))*smoothstep(.5,1.5,-d)*dispersion;',
      'glass+=vec3(.28,.15,.38)*fringe*(.3+.7*key);glass=mix(glass,vec3(1.),clamp(shine,0.,.95));',
      'col=mix(col,glass,1.-smoothstep(-.8,0.,d));}}gl_FragColor=vec4(col,1.);}'
    ].join('\n');
    const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
    const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);this.program=p;
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.u={};for(const n of ['viewport','boxes[0]','radii[0]','count','strength','rim','frost','dispersion','tint'])this.u[n]=gl.getUniformLocation(p,n);
  }
  draw(source, elements){
    const c=this.canvas,w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,this.settings.quality==='ultra'?2:1.5);
    if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
    if(!this.gl){if(this.ctx)this.ctx.drawImage(source,0,0,c.width,c.height);return;}
    const gl=this.gl,u=this.u;gl.viewport(0,0,c.width,c.height);gl.bindTexture(gl.TEXTURE_2D,this.texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    const boxes=new Float32Array(64),radii=new Float32Array(16);let i=0;
    for(const el of elements){if(i>=16)break;const r=el.getBoundingClientRect();if(r.width<1||r.height<1)continue;
      boxes.set([r.x,r.y,r.width,r.height],i*4);radii[i]=Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||this.settings.radius,r.width/2,r.height/2);i++;}
    const hex=this.settings.tint.replace('#',''),rgb=[0,2,4].map(n=>parseInt(hex.slice(n,n+2),16)/255);
    gl.uniform2f(u.viewport,w,h);gl.uniform4fv(u['boxes[0]'],boxes);gl.uniform1fv(u['radii[0]'],radii);gl.uniform1i(u.count,i);
    gl.uniform1f(u.strength,this.settings.quality==='lite'?0:this.settings.refraction);gl.uniform1f(u.rim,this.settings.rim);
    gl.uniform1f(u.frost,this.settings.frost);gl.uniform1f(u.dispersion,this.settings.dispersion?1:0);gl.uniform3fv(u.tint,rgb);
    gl.drawArrays(gl.TRIANGLES,0,6);
  }
};
