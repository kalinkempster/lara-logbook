import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { makeVault } from '../lib/vault.js';
let rec=null,tag=0; const v=makeVault({read:async()=>rec&&{rec,etag:'W/"e'+tag+'"'},write:async(r,e)=>{if(e&&e!=='"e'+tag+'"')return null;rec=r;return '"e'+(++tag)+'"'}},'code');
const H=JSON.parse(readFileSync('vercel.json')).headers[0].headers;
http.createServer(async(q,s)=>{for(const x of H)s.setHeader(x.key,x.value);
 if(q.url==='/__slow'){globalThis.slow=!globalThis.slow;s.end('ok');return}
 if(q.url==='/__raw'){s.end(JSON.stringify(rec));return}
 if(q.url.startsWith('/api/vault')){let b='';for await(const c of q)b+=c;if(globalThis.slow&&q.method==='PUT')await new Promise(r=>setTimeout(r,1500));if(q.socket.destroyed)return;const r=await v[q.method](new Request('http://x/api',{method:q.method,headers:q.headers,body:b||undefined}));s.writeHead(r.status,{'content-type':'application/json'});s.end(await r.text());return}
 const f='public'+(q.url==='/'?'/index.html':q.url.split('?')[0]);if(!existsSync(f)){s.writeHead(404);s.end();return}
 s.setHeader('content-type',{html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',woff2:'font/woff2',webmanifest:'application/json'}[f.split('.').pop()]);s.end(readFileSync(f))}).listen(4173);
