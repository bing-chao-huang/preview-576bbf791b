// One reusable material field per resolution. Each sample records how quickly
// the fibres ignite. The letter's RGBA (including ink) is the source of truth.
const clamp=v=>Math.max(0,Math.min(1,v))
const mix=(a,b,k)=>a+(b-a)*k
const smooth=v=>{v=clamp(v);return v*v*(3-2*v)}
function noise(size,seed){
 const side=size+2,values=new Float32Array(side*side)
 for(let i=0;i<values.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  values[i]=seed/4294967296-.5
 }
 return (u,v)=>{
  const x=u*size,y=v*size,i=(y|0)*side+(x|0),f=smooth(x%1)
  return mix(mix(values[i],values[i+1],f),mix(values[i+side],values[i+side+1],f),smooth(y%1))
 }
}
let material
function fibres(){
 if(material)return material
 const waves=[5,13,31,71,154].map((v,i)=>noise(v,225+i))
 const side=256,field=new Float32Array(side*side)
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const u=x/side,v=y/side
  field[y*side+x]=waves[0](u,v)*245+waves[1](u,v)*226+waves[2](u,v)*138+waves[3](u,v)*80+waves[4](u,v)*48
 }
 material=field
 return field
}

// Four independent internal fronts. They meet the fire coming in at the wick.
// The noise scale stays relative to the sheet when a device is rotated.
export function heatedPaper(ink){
 const n=ink.canvas.width,original=ink.getImageData(0,0,n,n)
 const source=original.data,frame=ink.createImageData(n,n),out=frame.data
 const field=fibres(),arrival=new Float32Array(n*n),edge=new Int32Array(640)
 let count=0,last=-1,ox=1,oy=.78
 const sites=[[.715,.32,1730,4110],[.305,.62,1780,3870],[.23,.19,1880,4560],[.61,.81,1910,4200]]
 function ignite(contact){
  ox=contact.x;oy=contact.y
  const map=new Int32Array(n)
  for(let x=0;x<n;x++)map[x]=Math.min(255,Math.floor(256*x/n))
  for(let y=0,i=0;y<n;y++){
   const v=y/n
   for(let x=0;x<n;x++,i++){
    const u=x/n,dx=(u-ox)*1.1,dy=(v-oy)*.95
    const d=Math.sqrt(dx*dx+dy*dy)
    let at=805+4350*d
    for(let j=0;j<4;j++){
     const site=sites[j],a=(u-site[0])*(.93+j*.05),b=(v-site[1])*(1.06-j*.04)
     at=Math.min(at,site[2]+site[3]*Math.sqrt(a*a+b*b))
    }
    const variation=field[map[y]*256+map[x]]+((i*43%107)/107-.5)*32
    arrival[i]=at+variation*Math.min(1,d*12)
   }
  }
 }
 // The early amber reflection follows the actual point of contact before
 // destructive erosion starts. Never blur or read back the whole stage.
 function reflect(heat,y){
  ink.putImageData(original,0,0)
  if(heat<.01)return
  ink.save()
  ink.globalCompositeOperation='source-atop'
  const v=n*y,g=ink.createRadialGradient(n,v,0,n,v,n*.58)
  g.addColorStop(0,'#ffce57ed');g.addColorStop(.29,'#ff982c6a');g.addColorStop(1,'#ed641400')
  ink.globalAlpha=heat;ink.fillStyle=g;ink.fillRect(0,0,n,n);ink.restore()
 }
 function paint(ms){
  // Limit pixel uploads to the small letter. Accelerate only after the
  // islands of text have separated, to finish the remotest corner last.
  const t=ms+Math.max(0,ms-2700)**2*.00235
  if(ms-last<23)return
  last=ms;count=0
  for(let i=0,j=0;i<arrival.length;i++,j+=4){
   const d=arrival[i]-t,alpha=source[j+3]
   if(d<=0||!alpha){out[j+3]=0;continue}
   if(d>570){
    out[j]=source[j];out[j+1]=source[j+1];out[j+2]=source[j+2];out[j+3]=alpha
    continue
   }
   const brown=smooth((d-105)/465),char=smooth((d-98)/205)
   const r=source[j],g=source[j+1],b=source[j+2]
   const dark=.12+.88*brown
   let red=r*dark+char*(1-brown)*41,green=g*dark*mix(.78,1,brown),blue=b*dark*mix(.46,1,brown)
   if(d<134){
    const glow=1-d/134,hot=glow*glow
    red+=hot*578;green+=hot*hot*261;blue+=hot*hot*hot*85
    if(d<11){blue+=(11-d)*12;green+=15}
    if(d<32&&alpha>80){
     // Reservoir sampling keeps the entire perimeter available to emitters.
     count++
     const k=count<=edge.length?count-1:Math.floor(Math.random()*count)
     if(k<edge.length)edge[k]=i
    }
   }
   out[j]=red;out[j+1]=green;out[j+2]=blue;out[j+3]=alpha*Math.min(1,d/8)
  }
  ink.putImageData(frame,0,0)
 }
 function point(){
  if(!count)return {x:ox,y:oy}
  const i=edge[Math.floor(Math.random()*Math.min(count,edge.length))]
  return {x:(i%n)/n,y:Math.floor(i/n)/n}
 }
 return {ignite,reflect,paint,point,reset(){last=-1;count=0;reflect(0,0)}}
}

function sparkSprite(){
 const img=document.createElement('canvas')
 img.width=img.height=48
 const ctx=img.getContext('2d'),g=ctx.createRadialGradient(24,24,0,24,24,24)
 g.addColorStop(0,'#fff7bc');g.addColorStop(.13,'#ffc35c');g.addColorStop(.26,'#ff7516a4')
 g.addColorStop(.6,'#fd50062b');g.addColorStop(1,'#d53a0000')
 ctx.fillStyle=g;ctx.fillRect(0,0,48,48)
 return img
}

export function makeEmbers(ctx,ash){
 const spark=sparkSprite()
 const pool=Array.from({length:90},()=>({alive:false}))
 const plan=[]
 const range=(a,b)=>a+(b-a)*Math.random()
 function schedule(type,count,start,end){
  for(let i=0;i<count;i++)plan.push({type,at:mix(start,end,(i+.25)/count)})
 }
 schedule('spark',8,650,1100);schedule('spark',18,1190,3160)
 schedule('ash',56,1460,3330);schedule('smoke',6,490,3000)
 plan.sort((a,b)=>a.at-b.at)
 let next=0
 function emit(type,x,y,time,short=false){
  const p=pool.find(p=>!p.alive)
  if(!p)return
  const isAsh=type==='ash',smoke=type==='smoke'
  Object.assign(p,{alive:true,x,y,start:time,type,vx:range(-14,14),
   vy:isAsh?range(12,36):smoke?range(15,26):range(35,90),
   ttl:short?620:isAsh?range(1100,1810):smoke?1700:range(440,980),
   r:range(0,6.28),size:isAsh?range(2.4,6.7):range(5,11)})
 }
 function feed(t,now,point){
  while(next<plan.length&&t>=plan[next].at){
   const p=point()
   emit(plan[next++].type,p.x,p.y,now)
  }
 }
 function draw(now,unit,opacity){
  ctx.save()
  for(const p of pool){
   if(!p.alive)continue
   const age=now-p.start,k=age/p.ttl,dt=age/1000
   if(k>=1){p.alive=false;continue}
   const x=p.x+dt*p.vx+Math.sin(p.r+dt*4)*dt*7,y=p.y-p.vy*dt
   const r=p.size*unit
   ctx.save()
   if(p.type==='spark'){
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=opacity*Math.min(1,k*14)*(1-k*k)
    ctx.drawImage(spark,x-r,y-r,2*r,2*r)
   }else if(p.type==='ash'){
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=opacity*Math.min(1,k*6)*(1-k*k)*.86
    ctx.translate(x,y);ctx.rotate(p.r+dt*2)
    ctx.drawImage(ash,-r/2,-r/2,r,r*(.4+.55*Math.abs(Math.cos(p.r+dt*4))))
   }else{
    ctx.globalCompositeOperation='screen'
    ctx.strokeStyle='#e7d5ba';ctx.lineCap='round'
    const l=(28+66*k)*unit,d=(9+Math.sin(p.r+dt*3)*18)*unit
    for(let i=0;i<3;i++){
     ctx.globalAlpha=(.115-i*.039)*Math.sin(k*Math.PI)*opacity
     ctx.lineWidth=unit*(1.2+i*3+3*k)
     ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+d,y-l*.43,x-d*1.6,y-l*.6,x+d*.3,y-l);ctx.stroke()
    }
   }
   ctx.restore()
  }
  ctx.restore()
 }
 return {draw,feed,smoke:(x,y,t)=>emit('smoke',x,y,t,true),reset(){next=0;for(const p of pool)p.alive=false},destroy(){pool.length=plan.length=0}}
}
