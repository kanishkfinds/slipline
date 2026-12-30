export const modes={
 timed:['Timed','Most KOs when the clock runs out.'],
 survival:['Survival','Five lives each. Most lives left wins. KOs break ties.']
}
export const quickPlay={mode:'timed',minutes:1,bots:2,level:1,botStyle:0}
export const times=[.5,1,2,3,5,10,15]
export const levels=['Rookie','Regular','Expert','Ace']
export const botStyles=['Balanced','Hunter','Evasive']
export function formatTime(minutes){
 return minutes<1?Math.round(minutes*60)+' sec':minutes+' min'
}
export const trailLife=3.5
export function settings(options={},humans=1){
 const mode=Object.hasOwn(modes,options.mode)?options.mode:'timed'
 const minutes=times.includes(options.minutes)?options.minutes:quickPlay.minutes
 const requested=Number.isInteger(options.bots)?options.bots:humans===1?quickPlay.bots:0
 const bots=Math.min(10-humans,Math.max(mode==='survival'&&humans===1?1:0,requested))
 const level=levels[options.level]&&Number.isInteger(options.level)?options.level:1
 const botStyle=botStyles[options.botStyle]&&Number.isInteger(options.botStyle)?options.botStyle:0
 return {mode,duration:Math.round(minutes*60),lives:mode==='survival'?5:0,bots,level,botStyle,trailLife}
}
