// Lucky Draw server - no dependencies. Run: node server.js
const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const PORT=process.env.PORT||3000, MAX=150;
const KEY=process.env.HOST_KEY||crypto.randomBytes(3).toString('hex');
let players=[],winners=[],last=null;
const clients=new Set();
const lan=()=>{for(const l of Object.values(os.networkInterfaces()))for(const i of l||[])if(i.family==='IPv4'&&!i.internal)return i.address;return'localhost'};
const joinUrl=process.env.PUBLIC_URL||`http://${lan()}:${PORT}`;
// UET Lahore logo: your own file next to server.js (uet-logo.png/.jpg/.svg/.webp) wins, otherwise it is fetched once from Wikipedia and cached
const LOGO_URLS=['https://en.wikipedia.org/wiki/Special:FilePath/University_of_Engineering_and_Technology_Lahore_logo.svg','https://commons.wikimedia.org/wiki/Special:FilePath/University_of_Engineering_and_Technology_Lahore_logo.svg','https://en.wikipedia.org/wiki/Special:FilePath/UET_Lahore_Logo_II.jpg'];
let wiki=null,wikiTried=0;
const getWiki=async()=>{if(wiki)return wiki;if(typeof fetch!=='function'||Date.now()-wikiTried<60000)return null;wikiTried=Date.now();
  for(const u of LOGO_URLS){try{const r=await fetch(u,{redirect:'follow',headers:{'User-Agent':'UETLuckyDraw/1.0 (class event)'},signal:AbortSignal.timeout(8000)});
    const t=(r.headers.get('content-type')||'').split(';')[0];if(r.ok&&t.startsWith('image/')){wiki={type:t,buf:Buffer.from(await r.arrayBuffer())};return wiki}}catch{}}
  return null};
const LOGO_TYPES={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'};
const logo=async res=>{
  for(const e of Object.keys(LOGO_TYPES)){const f=path.join(__dirname,'uet-logo'+e);if(fs.existsSync(f)){res.writeHead(200,{'Content-Type':LOGO_TYPES[e],'Cache-Control':'public, max-age=3600'});return res.end(fs.readFileSync(f))}}
  const w=await getWiki();if(w){res.writeHead(200,{'Content-Type':w.type,'Cache-Control':'public, max-age=86400'});return res.end(w.buf)}
  res.writeHead(404);res.end()};
const pub=()=>JSON.stringify({players:players.map(p=>({id:p.id,name:p.name})),winners,last,max:MAX});
const push=()=>{const d='data: '+pub()+'\n\n';clients.forEach(c=>c.write(d))};
const body=req=>new Promise(r=>{let b='';req.on('data',c=>{b+=c;if(b.length>1e5)req.destroy()});req.on('end',()=>{try{r(JSON.parse(b||'{}'))}catch{r({})}})});
const send=(res,code,o)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(o))};
const page=(res,f)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fs.readFileSync(path.join(__dirname,f)))};
const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,40);
const rid=()=>crypto.randomBytes(5).toString('hex');
setInterval(()=>clients.forEach(c=>c.write(': ping\n\n')),20000);

http.createServer(async(req,res)=>{
  const u=new URL(req.url,'http://x'),p=u.pathname,host=u.searchParams.get('key')===KEY;
  if(p==='/logo')return logo(res);
  if(p==='/')return page(res,'join.html');
  if(p==='/host')return host?page(res,'host.html'):send(res,403,{error:'Wrong or missing key'});
  if(p==='/events'){
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});
    res.write('data: '+pub()+'\n\n');clients.add(res);req.on('close',()=>clients.delete(res));return;
  }
  if(p==='/api/info')return host?send(res,200,{joinUrl}):send(res,403,{});
  if(req.method!=='POST')return send(res,404,{});
  const b=await body(req);
  if(p==='/api/join'){
    const name=clean(b.name),token=String(b.token||'').slice(0,64);
    if(!name||!token)return send(res,400,{error:'Name required'});
    let ex=players.find(x=>x.token===token);
    if(ex)ex.name=name;
    else{
      if(players.length>=MAX)return send(res,409,{error:'The draw is full ('+MAX+' people)'});
      ex={id:rid(),token,name};players.push(ex);
    }
    push();return send(res,200,{ok:true,id:ex.id});
  }
  if(!host)return send(res,403,{error:'Host only'});
  if(p==='/api/add'){
    for(const n of (b.names||[])){const name=clean(n);if(name&&players.length<MAX)players.push({id:rid(),token:'m'+rid(),name})}
  }else if(p==='/api/remove'){players=players.filter(x=>x.id!==b.id)}
  else if(p==='/api/clear'){players=[]}
  else if(p==='/api/winner'){const w=players.find(x=>x.id===b.id);if(w){winners.push(w.id);last={id:w.id,name:w.name,t:Date.now()}}}
  else if(p==='/api/reset'){winners=[];last=null}
  push();send(res,200,{ok:true});
}).listen(PORT,'0.0.0.0',()=>{
  getWiki(); // warm the logo cache
  console.log('\n  LUCKY DRAW is running\n');
  console.log('  Host page (open on your laptop/projector):\n    http://localhost:'+PORT+'/host?key='+KEY);
  console.log('\n  Guests join at (shown as QR on the host page):\n    '+joinUrl+'\n');
});
