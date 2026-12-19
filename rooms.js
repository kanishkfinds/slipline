import {Peer} from 'peerjs'
const prefix='slipline-v2-'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function roomCode(){
 return Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>alphabet[n%32]).join('')
}
export function openRoom(host,code,receive,status,fail,seats=2){
 let closed=false,timer,pulse
 const links=new Map()
 const peer=new Peer(host?prefix+code:undefined,{
  secure:true,
  debug:0,
  config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]}
 })
 function abort(text){if(!closed){closed=true;clearTimeout(timer);clearInterval(pulse);peer.destroy();fail(text)}}
 function timeout(){
  clearTimeout(timer)
  timer=setTimeout(()=>abort('Connection timed out. Try a different network.'),25000)
 }
 const session={
  host,code,frame:0,
  send(data,to){for(const [id,link] of links)if(link.open&&(to===undefined||id===to))link.send(data)},
  close(){
   if(closed)return
   closed=true;clearTimeout(timer);clearInterval(pulse)
   try{session.send({bye:true})}catch{}
   setTimeout(()=>peer.destroy(),60)
  }
 }
 function attach(conn){
  if(links.size>=seats-1){conn.on('open',()=>{conn.send({full:true});setTimeout(()=>conn.close(),250)});return}
  const id=links.size+1
  links.set(id,conn)
  const pending=setTimeout(()=>{if(!closed&&!conn.open)abort('Rider connection timed out.')},25000)
  conn.on('error',()=>abort('The rider connection failed.'))
  conn.on('close',()=>abort('The other rider left the room.'))
  conn.on('open',()=>{
   if(closed)return
   clearTimeout(pending);clearTimeout(timer);status('connected')
   conn.send({pulse:true})
   pulse??=setInterval(()=>{
    // Older peers never send pulse messages, so rely on their close events.
    if([...links.values()].some(link=>link.lastPulse&&performance.now()-link.lastPulse>15000))return abort('Connection lost. Create a new room.')
    session.send({pulse:true})
   },2000)
  })
  conn.on('data',data=>{
   if(closed)return
   if(data?.pulse){conn.lastPulse=performance.now();return}
   if(!host&&data?.full)return abort('That room is full.')
   if(data?.bye)return abort('The other rider left the room.')
   receive(data,id)
  })
 }
 timeout()
 peer.on('open',()=>{
  if(host){clearTimeout(timer);status('waiting')}
  else attach(peer.connect(prefix+code,{reliable:true,serialization:'json'}))
 })
 peer.on('disconnected',()=>{if(!closed&&!links.size&&!peer.destroyed)try{peer.reconnect()}catch{}})
 peer.on('connection',conn=>host?attach(conn):conn.close())
 peer.on('error',e=>{
  if([...links.values()].some(link=>link.open)&&e.type==='network')return
  abort(e.type==='peer-unavailable'?'Room unavailable. Check the code and host.':e.type==='unavailable-id'?'Code in use. Create a new room.':'Matchmaking unavailable. Check your connection.')
 })
 return session
}
