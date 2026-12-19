const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
fs.mkdirSync('output',{recursive:true})
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage({viewport:{width:1100,height:680}})
  const errors=[]
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,1200))})
  await p.addInitScript(()=>{
   localStorage.setItem('slipline.prefs.v1',JSON.stringify({map:10,solo:{bots:0}}))
   localStorage.setItem('slipline.blackout','{"tier":1}')
   const Node=window.AudioWorkletNode
   window.AudioWorkletNode=class extends Node{
    constructor(...args){
     super(...args)
     this.addEventListener('processorerror',()=>window.engineError=true)
     window.motor=this.context.createAnalyser()
     this.connect(window.motor)
    }
   }
  })
  await p.goto('http://localhost:4173/')
  await p.click('#mode');await p.selectOption('#weather','4')
  await p.click('#options .primary')
  await p.click('#start')
  await p.keyboard.down('w')
  await p.waitForTimeout(3500)
  console.log(errors,await p.textContent('#gear'))
  const peak=await p.evaluate(()=>{
   if(!window.motor||window.engineError)return -1
   const samples=new Float32Array(2048)
   motor.getFloatTimeDomainData(samples)
   return Math.max(...samples.map(Math.abs))
  })
  console.log('Worklet peak',peak)
  await p.screenshot({path:'output/wet.jpg'})
  assert.deepEqual(errors,[])
  assert(peak>.001&&peak<2)
  assert.match(await p.textContent('#gear'),/WET/)
  await p.keyboard.up('w')
  await p.keyboard.press('o')
  console.log('photo',await p.isVisible('#photobar'),await p.textContent('#message'))
  await p.waitForSelector('#photobar')
  await p.click('#photoAngle')
  const clock=await p.textContent('#clock')
  const file=p.waitForEvent('download')
  await p.click('#saveShot')
  console.log('Export clicked')
  await (await file).saveAs('output/shot.png')
  assert.equal(await p.textContent('#clock'),clock)
  await p.keyboard.press('Escape')
  await p.click('#home')
  for(const mode of ['trial','race']){
   await p.click('#mode')
   await p.selectOption('#rule',mode)
   await p.click('#options .primary')
   await p.click('#start')
   await p.waitForFunction(()=>document.querySelector('#power').textContent.includes('Gate 1'))
   await p.screenshot({path:'output/'+mode+'.jpg'})
   await p.keyboard.press('x')
   await p.waitForFunction(()=>document.querySelector('#gear').textContent.startsWith('M'))
   await p.waitForFunction(()=>document.querySelector('#power').textContent.includes('Gate 2'))
   await p.click('#home')
  }
  assert.deepEqual(errors,[])
  console.log('Photo export, manual shift, wet time trial and race gates passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
