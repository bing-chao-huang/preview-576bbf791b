// 取自五人试演 player.js 的单图集绘制器，固定为横屏半身。
// Ink has one texture, no clipping masks, and normal premultiplied blending.
// Positions, UVs and triangles are the live SDK drawables, including deformations.
export function surface(canvas){
  const g=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
  if(!g)throw Error('请开启浏览器硬件加速，当前无法创建 WebGL 画布');
  const program=g.createProgram();
  function shader(type,code){
    const sh=g.createShader(type); g.shaderSource(sh,code); g.compileShader(sh);
    if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
    g.attachShader(program,sh);g.deleteShader(sh);
  }
  shader(g.VERTEX_SHADER,`attribute vec2 p,uv; uniform vec4 camera; varying vec2 v;
    void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(p*camera.xy+camera.zw,0.,1.);}`);
  shader(g.FRAGMENT_SHADER,`precision mediump float; varying vec2 v; uniform sampler2D ink; uniform float alpha;
    void main(){gl_FragColor=texture2D(ink,v)*alpha;}`);
  g.linkProgram(program);
  if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  g.useProgram(program);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  const camera=g.getUniformLocation(program,'camera'),alpha=g.getUniformLocation(program,'alpha');
  const uv=g.getAttribLocation(program,'uv'),p=g.getAttribLocation(program,'p');
  g.enableVertexAttribArray(p);g.enableVertexAttribArray(uv);
  const tex=g.createTexture(),t=g.TEXTURE_2D;
  g.bindTexture(t,tex);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  g.texParameteri(t,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
  g.texParameteri(t,g.TEXTURE_MAG_FILTER,g.LINEAR);
  const buffers=Array.from({length:7},()=>[g.createBuffer(),g.createBuffer(),g.createBuffer()]);
  const A=g.ARRAY_BUFFER,E=g.ELEMENT_ARRAY_BUFFER;
  return {
    bind(image,d){
      g.texImage2D(t,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image);g.generateMipmap(t);
      for(let i=0;i<d.ids.length;i++){
        g.bindBuffer(A,buffers[i][0]);g.bufferData(A,d.vertexUvs[i],g.STATIC_DRAW);
        g.bindBuffer(E,buffers[i][1]);g.bufferData(E,d.indices[i],g.STATIC_DRAW);
      }
    },
    draw(d,info){
      const w=canvas.width,h=canvas.height;
      g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT);
      const [l,b,r,e,x,y]=info.framing,[W,H]=info.size;
      // 保持半身构图，五官中心落在画面右侧。头顶空出横屏控制栏。
      const eyeHeight=y-b, scale=Math.min(w/341,h/(eyeHeight+327));
      const cx=x,cy=b-.135*h/scale;
      g.uniform4f(camera,2*W*scale/w,2*W*scale/h,(W-2*cx)*scale/w,1-(H-2*cy)*scale/h);
      for(let i=0;i<d.ids.length;i++){
        if(d.opacities[i]<=0)continue;
        const [a,j,v]=buffers[i];
        g.bindBuffer(A,a);g.vertexAttribPointer(uv,2,g.FLOAT,false,0,0);
        g.bindBuffer(A,v);g.bufferData(A,d.vertexPositions[i],g.DYNAMIC_DRAW);
        g.vertexAttribPointer(p,2,g.FLOAT,false,0,0);
        g.bindBuffer(E,j);g.uniform1f(alpha,d.opacities[i]);
        g.drawElements(g.TRIANGLES,d.indices[i].length,g.UNSIGNED_SHORT,0);
      }
    },
    dispose(){buffers.flat().forEach(b=>g.deleteBuffer(b));g.deleteTexture(tex);g.deleteProgram(program)}
  };
}
export async function ready(){
  for(let i=0;i<150;i++){
    const C=window.Live2DCubismCore;
    if(C)try{if(C.Version.csmGetVersion())return C}catch{}
    await new Promise(resolve=>setTimeout(resolve,30));
  }
  throw Error('Cubism Core 未能启动，请刷新页面');
}
