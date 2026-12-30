const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const types={'.jpg':'image/jpeg','.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg'}
const audition=path.resolve(__dirname,'../outputs/feige-yang-review')
const review=path.resolve(__dirname,'../outputs/feige-audio-review')
http.createServer((req,res)=>{
 try{
  let rel=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  // 试录目录独立于游戏资产，绝不随静态站发布。
  const trial=rel.startsWith('/audition/')
  const reviewMode=rel.startsWith('/audio-review/')
  const base=trial?audition:reviewMode?review:__dirname
  if(trial)rel=rel.slice('/audition'.length)
  if(reviewMode)rel=rel.slice('/audio-review'.length)
  if(rel==='/')rel='/index.html'
  const file=fs.realpathSync(path.join(base,rel))
  if(!file.startsWith(base+path.sep)||!fs.statSync(file).isFile())throw Error()
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'})
  fs.createReadStream(file).pipe(res)
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(Number(process.env.PORT||8940),'127.0.0.1',function(){console.log('http://127.0.0.1:'+this.address().port)})
