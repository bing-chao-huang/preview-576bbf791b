// These Ink clips use restricted cubic segments, with X at one and two thirds.
export function sample(s,t) {
  let time=s[0], value=s[1];
  for(let i=2;i<s.length;i+=7) {
    const end=s[i+5];
    if(t<end) {
      const x=Math.max(0,(t-time)/(end-time)), y=1-x;
      return y*y*y*value + 3*y*y*x*s[i+2] + 3*y*x*x*s[i+4] + x*x*x*s[i+6];
    }
    time=end; value=s[i+6];
  }
  return value;
}
export function pose(clip,time) {
  return Object.fromEntries(clip.Curves.map(c=>[c.Id,sample(c.Segments,time)]));
}
export function speech(text) {
  const keys=[0,0]; let t=0;
  function key(dt,v) {
    keys.push(1,t+dt/3,keys.at(-1),t+dt*2/3,v,t+dt,v);
    t+=dt;
  }
  for(const ch of text){
    if(!/[\u3400-\u9fff]/.test(ch)){key(.105,0);continue}
    const code=ch.charCodeAt(0);
    key(.074+(code%4)*.009,.49+(code%8)*.066);
    key(.103+(code%5)*.01,.055);
  }
  key(.1,0);
  return {Meta:{Duration:t},Curves:[{Id:'ParamMouthOpenY',Segments:keys}]};
}
