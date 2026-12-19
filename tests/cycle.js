import assert from 'node:assert/strict'
import {game,tick,step,move} from '../sim.js'
import {blocked} from '../maps.js'
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b)
const run=(g,n,key=0)=>{for(let i=0;i<n;i++)tick(g,[key,0,0,0])}
function match(humans=2,cycle={}){
 const g=game(11,0,{mode:'cycle',bots:0,cycle},humans)
 g.items=[]
 Object.assign(g.bikes[0],{x:0,z:0,a:0,shield:0})
 return g
}
assert.equal(match(1).bikes.length,2)
assert.equal(game(0,0,{mode:'cycle',bots:9},3).bikes.length,4)
{
 const g=match(),p=g.bikes[0]
 run(g,120,128);close(p.v,22/3.6)
 run(g,60,32);close(p.v,22/3.6+12)
 run(g,60,32);close(p.v,100/3.6)
 run(g,60,8);close(p.v,100/3.6-14)
 run(g,60,4);assert(!p.boost)
 p.energy=1;run(g,1);run(g,119,4)
 close(p.v,135/3.6);assert(p.boost)
 run(g,1,4);assert(!p.boost);close(p.v,100/3.6)
 assert(!p.deaths)
 assert(p.trail.length<=101&&p.trail.length>=99)
}
const turn=v=>{
 const g=match(),p=g.bikes[0]
 p.v=v/3.6
 for(let i=0;i<55;i++)move(p,2,step,g.cycle)
 return p.a
}
assert(turn(22)>turn(100))
{
 const g=match(2,{pickupDelay:1}),p=g.bikes[0]
 g.items=[0,1,2].map(type=>({type,x:0,z:0,cd:0}))
 run(g,1);assert(p.hop&&p.energy&&p.zoned)
 g.bikes[1].trail=[[-10,-5,0],[10,-5,0]]
 run(g,32,16);assert(!p.dead&&p.air>0&&!p.hop)
 run(g,1);assert(!p.air)
 run(g,27);assert(g.items.every(i=>i.cd===0))
 run(g,1,64)
 const start=g.time
 run(g,300)
 close(start-g.time,3.5);assert(!g.slow&&!p.zoned)
}
for(const [width,hit] of [[1,false],[1.4,true]]){
 const g=match(2,{trailWidth:width,trailLife:.1}),[p,q]=g.bikes
 q.trail=[[.6,1,0],[.6,-1,0]]
 run(g,1);assert.equal(!!p.dead,hit)
 run(g,6);assert(q.trail.every(point=>point[2]<0))
}
for(const [owner,reason] of [[0,'OWN TRAIL'],[1,'RIVAL TRAIL']]){
 const g=match(),p=g.bikes[0]
 g.bikes[owner].trail=[[-3,-.4,0],[3,-.4,0]]
 run(g,1);assert.equal(p.reason,reason);assert.equal(p.deaths,1);assert(!p.trail.length)
 run(g,96);close(p.shield,2);assert(!p.dead&&!blocked(g.map,p.x,p.z))
 run(g,120);assert(!p.shield)
}
{
 const g=match(),[p,q]=g.bikes
 Object.assign(q,{x:0,z:0,a:Math.PI,shield:0})
 run(g,1);assert(!p.dead&&!q.dead)
}
{
 const g=match(),[p,q]=g.bikes
 p.shield=2
 q.trail=[[-4,-.3,0],[4,-.3,0]]
 run(g,1);assert(!p.dead)
 p.z=-449.9;p.deaths=2
 run(g,1);assert(p.out&&p.reason==='ARENA BOUNDARY'&&g.winner===1&&!g.time)
 run(g,500);assert(p.out&&p.dead)
}
{
 const g=match(3),[p,q,r]=g.bikes
 g.time=step;r.deaths=1;q.score=99
 run(g,1);assert(g.sudden&&r.out&&!q.out&&!p.out)
 q.x=449.99;q.a=Math.PI/2
 run(g,1);assert(g.zone<450&&q.out&&g.winner===0)
}
{
 const g=match(),[p,q]=g.bikes
 g.time=step;p.deaths=1;p.score=9
 run(g,1);assert.equal(g.winner,q.id)
}
{
 const g=match()
 for(const p of g.bikes)Object.assign(p,{x:449.99,a:Math.PI/2,deaths:2})
 run(g,1);assert(g.sudden&&g.winner===null&&g.bikes.every(p=>!p.out&&!p.dead))
}
for(let map=0;map<12;map++){
 const g=game(map,0,{mode:'cycle',minutes:.5})
 g.seed=42
 for(let i=0;i<12000&&g.time;i++)tick(g,{})
 assert(g.winner!==null&&!g.bikes[g.winner].out)
}
console.log('Light Cycle physics, pickups, collisions, respawns, overtime and 12 full matches passed')
