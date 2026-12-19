// Four real browser peers. Only the signalling relay is local.
const {WebSocketServer}=require('ws')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const relay=new WebSocketServer({host:'127.0.0.1',port:0})
 const peers=new Map()
 relay.on('connection',(ws,req)=>{
  const src=new URL(req.url,'http://localhost').searchParams.get('id')
  peers.set(src,ws)
  ws.on('message',m=>{
   const msg=JSON.parse(m)
   peers.get(msg.dst)?.send(JSON.stringify({...msg,src}))
  })
  ws.send(JSON.stringify({type:'OPEN'}))
 })
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  const errors=[]
  const pages=await Promise.all([0,1,2,3].map(async i=>{
   const p=await browser.newPage({viewport:{width:600,height:400}})
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(({port,i})=>{
    localStorage.setItem('slipline.blackout','{"tier":0}')
    localStorage.setItem('slipline.prefs.v1',JSON.stringify({map:11,bike:i}))
    // Record the first live beacon drawn on each peer's minimap.
    const fill=CanvasRenderingContext2D.prototype.fillRect
    CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
     if(this.canvas.id==='radar'&&w===12&&h===12)window.beacon??=[x,y]
     return fill.apply(this,arguments)
    }
    const get=window.fetch
    window.fetch=(url,...rest)=>String(url).includes('/peerjs/id')?Promise.resolve(new Response('rider-'+i)):get(url,...rest)
    window.WebSocket=class extends WebSocket{
     constructor(url){super('ws://127.0.0.1:'+port+new URL(url).search)}
    }
   },{port:relay.address().port,i})
   await p.goto('http://localhost:4173/')
   await p.evaluate(()=>document.querySelector('#net').click())
   return p
  }))
  const [host,...guests]=pages
  await host.evaluate(()=>document.querySelector('#mode').click())
  await host.selectOption('#rule','timed')
  await host.selectOption('#seats','4')
  assert.equal(await host.inputValue('#bots'),'0')
  await host.evaluate(()=>{document.querySelector('#options form').requestSubmit();document.querySelector('#start').click()})
  await host.waitForFunction(()=>!document.querySelector('#copy').hidden)
  const code=await host.textContent('#pin')
  for(const p of guests){
   await p.fill('#room',code)
   await p.evaluate(()=>document.querySelector('#start').click())
  }
  await Promise.all(pages.map(p=>p.waitForFunction(()=>window.beacon,null,{timeout:90000})))
  const positions=await Promise.all(pages.map(p=>p.evaluate(()=>window.beacon)))
  for(const position of positions)assert.deepEqual(position,positions[0])
  console.log('Four WebRTC riders see the same first beacon',positions[0])
  assert.deepEqual(errors,[])
 }finally{await browser.close();relay.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
