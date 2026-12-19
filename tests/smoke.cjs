require('node:fs').mkdirSync('output',{recursive:true})
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:660,height:415}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,220)))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,220))})
await p.addInitScript(()=>{
 localStorage.setItem('slipline.blackout','{"tier":0,"tips":false}')
 window.SliplinePlatform={analytics:true,event:(e,x)=>{if(e==='mode_selected')window.modeSelected=x.mode}}
})
await p.goto('http://localhost:4173/')
const click=id=>p.evaluate(id=>document.getElementById(id).click(),id)
assert.match(await p.textContent("#mode"),/^Timed · 1 min · 2 CPU/)
assert.deepEqual(await p.locator("#rule option").allTextContents(),["Timed","Survival"])
assert.equal(await p.locator("#picker button").count(),0)
assert.match(await p.textContent("h1"),/CHERRYWOOD JAPAN/)
for(let i=0;i<2;i++){
 await click('mode')
 const mode=await p.evaluate(i=>{
 const r=document.querySelector('#rule')
 r.selectedIndex=i;r.dispatchEvent(new Event('change'))
 document.querySelector('#options form').requestSubmit()
 return r.value
 },i)
 await click('start')
 await p.waitForFunction(m=>window.modeSelected===m&&document.querySelector('#clock').textContent.length>0,mode)
 const tip=await p.locator('#fppTip').boundingBox()
 assert.equal(tip?.height,p.viewportSize().height/4)
 assert.equal(await p.isVisible('#radar.expanded'),false)
 if(i===0){
 const radar=p.locator('#radar')
 const small=await radar.boundingBox()
 await p.keyboard.press('m')
 const big=await radar.boundingBox()
 assert.equal(big.x,small.x)
 assert.equal(big.y+big.height,small.y+small.height)
 assert.equal(big.width,2*small.width)
 assert.equal(big.height,2*small.height)
 await p.keyboard.press('m')
 assert.equal(await p.isVisible('#radar.expanded'),false)
 await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.hidden})
 assert(await p.isVisible('#settings'));await click('done')
 }
 if(i===0){
 await p.waitForTimeout(850)
 await p.screenshot({path:'output/arena-'+i+'.jpg',quality:90})
 }
 await p.keyboard.press('f')
 await p.waitForTimeout(400)
 console.log(i,mode,await p.textContent('#bikeName'),await p.textContent('#clock'))
 await click('home');await click('rightBike')
}
console.log('errors',errors.slice(0,4))
assert.equal(errors.length,0)
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
