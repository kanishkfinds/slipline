// Drive the Pacific Dusk starting lane using real keyboard events. Only the
// frame clock is controlled so the turns hit the same beacons on slower GPUs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
fs.mkdirSync('output',{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:800,height:480},hasTouch:true,isMobile:true})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   localStorage.setItem('slipline.prefs.v1',JSON.stringify({map:10,solo:{bots:0}}))
   localStorage.setItem('slipline.blackout','{"tier":0}')
   const jobs=new Map()
   let id=0,t=performance.now()+100
   window.requestAnimationFrame=f=>{jobs.set(++id,f);return id}
   window.cancelAnimationFrame=i=>jobs.delete(i)
   window.advance=n=>{
    do{
     const frames=Math.min(6,n)
     t+=frames*(1000/60+.00001)
     const batch=Array.from(jobs.values());jobs.clear()
     batch.forEach(fn=>fn(t));n-=frames
    }while(n>0)
   }
  })
  await p.goto('http://localhost:4173/')
  const advance=n=>p.evaluate(n=>window.advance(n),n)
  const click=id=>p.evaluate(id=>document.getElementById(id).click(),id)
  await advance(6)
  await click('start')
  const speed=async()=>Number(await p.textContent('#speed b'))
  const hold=async bit=>{
   const box=await p.locator('#touch [data-k="'+bit+'"]').boundingBox()
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await p.mouse.down()
  }
  await advance(12);assert.equal(await speed(),40)
  await hold(32);await advance(60)
  const midway=await speed();assert(midway>=78&&midway<=84)
  await advance(102);assert.equal(await speed(),150)
  await p.mouse.up();await advance(6)
  await hold(4);await advance(42);assert.equal(await speed(),220)
  await p.mouse.up()
  await hold(8);await advance(162);assert.equal(await speed(),22)
  await p.mouse.up();await advance(36);assert.equal(await speed(),40)
  console.log('On-screen controls reached 40, '+midway+', 150, 220, 22 and 40 km/h')
  await click('home')
  for(const [dir,length,coast,name,key] of [['a',6,460,'Zoned','e'],['d',10,876,'Hop','Space']]){
   await click('start')
   assert.equal(await p.locator('#inventory .ready').count(),0)
   await p.keyboard.down(dir);await advance(length);await p.keyboard.up(dir)
   await advance(coast)
   const slot=p.locator('#inventory div').filter({hasText:name})
   assert.match(await slot.getAttribute('class')||'',/ready/)
   await p.keyboard.press(key)
   await advance(18)
   assert(!/ready/.test(await slot.getAttribute('class')||''))
   assert(!(await p.textContent('#message')).includes('READY'))
   if(name==='Zoned')assert.match(await p.textContent('#power'),/ZONED/)
   else assert.equal(await p.textContent('#jump'),'HOP')
   await p.screenshot({path:'output/'+name+'.jpg'})
   console.log(name,'collected and activated')
   await click('home')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
