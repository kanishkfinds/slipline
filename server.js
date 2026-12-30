import {PowerLatch} from './powers.js'
import {createServer} from 'node:http'
import {readFile} from 'node:fs'
import {WebSocketServer} from 'ws'
import {maps} from './maps.js'
import {game,tick} from './sim.js'
const server=createServer((req,res)=>{
 if(req.url==='/studio.mjs')return readFile('studio.mjs',(e,d)=>res.writeHead(e?404:200,{'Content-Type':'text/javascript'}).end(d))
 if(!['/','/index.html'].includes(req.url.split('?')[0]))return res.writeHead(404).end()
 readFile('index.html',(e,data)=>res.writeHead(e?500:200,{'Content-Type':'text/html'}).end(data))
})
const rooms=new Map()
new WebSocketServer({server,maxPayload:64}).on('connection',(s,req)=>{
 const params=new URL(req.url,'http://localhost').searchParams
 const map=Math.abs(Number(params.get('map'))|0)%maps.length,mode=params.get('mode')==='teams'?'teams':'survival'
 const key=map+'/'+mode+'/'+(params.get('room')||'public')
 if(!rooms.has(key))rooms.set(key,{g:game(map,0,{mode}),clients:new Map(),inputs:{}})
 const r=rooms.get(key),id=r.g.bikes.findIndex(b=>!r.clients.has(b.id))
 if(id<0)return s.close(4000,'Full')
 s.kind=Number(params.get('bike'))&3;r.g.bikes[id].kind=s.kind
 r.clients.set(id,s);r.g.bots=r.g.bikes.length-r.clients.size;r.inputs[id]=0
 s.send(JSON.stringify({id,g:r.g}))
 s.taps=new PowerLatch();s.keys=0
 s.on('message',m=>{
  const keys=Number(m)&2047
  s.taps.update(keys,s.keys);s.keys=keys
 })
 s.on('close',()=>{r.clients.delete(id);r.g.bots=r.g.bikes.length-r.clients.size;delete r.inputs[id];if(!r.clients.size)rooms.delete(key)})
})
let n=0,last=performance.now()
setInterval(()=>{
 let now=performance.now()
 while(last<now){
 last+=1000/60;n++
 for(let r of rooms.values()){
 for(const [id,s] of r.clients)r.inputs[id]=s.taps.read(s.keys)
 tick(r.g,r.inputs)
 if(n%3)continue
 const packet=JSON.stringify({time:r.g.time,slow:r.g.slow,items:r.g.items,players:[...r.clients.keys()],bikes:r.g.bikes.map(({trail,...b})=>({...b,tail:trail.at(-1)}))})
 for(let s of r.clients.values())if(s.bufferedAmount<65536)s.send(packet)
 if(!r.g.time){if(!r.end)r.end=now;if(now-r.end>6000){r.g=game(r.g.map,0,{mode:r.g.mode},r.clients.size);for(const [id,client] of r.clients)r.g.bikes[id].kind=client.kind;r.end=0}}
 }
 }
},8)
server.listen(process.env.PORT||4173)
