// Fix the solo seed so the first randomly placed beacon is in the rider's path.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
fs.mkdirSync('output',{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:800,height:480}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   Math.random=()=>710/4294967296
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
  const ready=()=>p.locator('#inventory .ready').count()
  assert.equal(await ready(),2)
  await p.keyboard.press('Shift')
  await p.keyboard.press('Space')
  await advance(18)
  assert.equal(await ready(),0)
  assert.equal(await p.textContent('#jump'),'HOP')
  assert.match(await p.textContent('#fuel'),/BOOST/)
  assert.match(await p.textContent('#inventory'),/4[.]\ds/)
  assert.match(await p.textContent('#inventory'),/9[.]\ds/)
  await advance(300)
  assert.equal(await p.locator('#inventory .ready').filter({hasText:/Hop/}).count(),1)
  assert.equal(await p.locator('#inventory .ready').filter({hasText:/Boost/}).count(),0)
  await advance(300)
  assert.equal(await p.locator('#inventory .ready').filter({hasText:/Boost|Hop/}).count(),2)
  await click('home')
  await click('start')
  await advance(30)
  const speed=async()=>Number(await p.textContent('#speed b'))
  assert.equal(await speed(),10)
  await p.keyboard.down('w')
  const speeds=[]
  for(let i=0;i<6;i++){await advance(60);speeds.push(await speed())}
  console.log('W at one-second intervals',speeds)
  assert(speeds.every((v,i)=>v>(speeds[i-1]||10)&&v<=160))
  assert.equal(speeds.at(-1),160)
  await p.keyboard.up('w')
  await advance(360)
  assert.equal(await speed(),10)
  await click('home')
  await click('start')
  await p.keyboard.down('w')
  await advance(190)
  await p.keyboard.up('w')
  assert.equal(await ready(),3)
  await p.keyboard.press('e')
  await advance(18)
  assert.match(await p.textContent('#power'),/ZONED.*1[.]/)
  await p.screenshot({path:'output/Zoned.jpg'})
  await advance(120)
  assert(!/ZONED/.test(await p.textContent('#power')))
  console.log('Boost and Hop available, spent and refreshed. Zoned collected, activated and expired.')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
