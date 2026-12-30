/* Fast GPU path for common tone adjustments. Complex curves, LUTs and HSL use the CPU path. */
window.ChromaGradeGPU=(()=>{
  let gl=null,canvas=null,p=null,tex=null,u={};
  function init(){
    canvas=document.createElement('canvas');gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)return false;
    const vs='attribute vec2 a; varying vec2 v; void main(){v=(a+1.)*.5;gl_Position=vec4(a,0.,1.);}';
    const fs=[
      'precision highp float; varying vec2 v; uniform sampler2D t; uniform float exposure,brightness,contrast,gammaV,temp,tint,sat,vib,fade,vignette;',
      'vec3 rgb2hsl(vec3 c){float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),d=hi-lo,l=(hi+lo)*.5;float h=0.,s=0.;',
      'if(d>0.){s=d/(1.-abs(2.*l-1.));if(hi==c.r)h=mod((c.g-c.b)/d,6.);else if(hi==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;h=fract(h/6.+1.);}return vec3(h,s,l);}',
      'vec3 hsl2rgb(vec3 h){float c=(1.-abs(2.*h.z-1.))*h.y;float x=c*(1.-abs(mod(h.x*6.,2.)-1.));float m=h.z-c*.5;vec3 v;',
      'if(h.x<1./6.)v=vec3(c,x,0.);else if(h.x<2./6.)v=vec3(x,c,0.);else if(h.x<3./6.)v=vec3(0.,c,x);else if(h.x<4./6.)v=vec3(0.,x,c);else if(h.x<5./6.)v=vec3(x,0.,c);else v=vec3(c,0.,x);return v+m;}',
      'void main(){vec4 src=texture2D(t,v);vec3 c=src.rgb*exp2(exposure)+brightness;c=clamp((c-.5)*(1.+contrast)+.5,0.,1.);',
      'c=pow(clamp(c+vec3(temp*.15+tint*.07,-tint*.1,-temp*.15+tint*.07),0.,1.),vec3(1./max(.1,gammaV)));',
      'vec3 h=rgb2hsl(c);h.y=clamp(h.y*(1.+sat+vib*(1.-h.y)),0.,1.);c=hsl2rgb(h);',
      'c=clamp(c*(1.-fade*.3)+fade*.15,0.,1.);vec2 d=v-.5;c*=1.-vignette*dot(d,d)*2.;gl_FragColor=vec4(clamp(c,0.,1.),src.a);}'
    ].join('\n');
    function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
    p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vs));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))return false;gl.useProgram(p);
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    for(const n of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,n,gl.LINEAR);
    for(const n of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,n,gl.CLAMP_TO_EDGE);
    for(const n of ['exposure','brightness','contrast','gammaV','temp','tint','sat','vib','fade','vignette'])u[n]=gl.getUniformLocation(p,n);
    return true;
  }
  let attempted=false;
  function simple(g){return !g.lut&&!g.grain&&!g.shadowAmount&&!g.midAmount&&!g.highlightAmount&&
    g.hsl.every(v=>v.every(x=>x===0))&&g.curves.every(c=>c.length===3&&c.every(([x,y])=>Math.abs(x-y)<.00001));}
  function apply(target,g){
    if(!simple(g))return false;
    try{if(!attempted){attempted=true;if(!init()){gl=null;return false;}}if(!gl||gl.isContextLost())return false;
      const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);if(target.width>max||target.height>max)return false;
      if(canvas.width!==target.width||canvas.height!==target.height){canvas.width=target.width;canvas.height=target.height;}
      gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(p);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,target);
      for(const [n,v] of Object.entries({exposure:g.exposure,brightness:g.brightness,contrast:g.contrast,gammaV:g.gamma,temp:g.temperature,tint:g.tint,sat:g.saturation,vib:g.vibrance,fade:g.fade,vignette:g.vignette}))gl.uniform1f(u[n],v);
      gl.drawArrays(gl.TRIANGLES,0,6);const c=target.getContext('2d');c.clearRect(0,0,target.width,target.height);c.drawImage(canvas,0,0);return true;
    }catch{return false;}
  }
  return {apply,simple};
})();
