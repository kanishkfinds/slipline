export const modes={
 timed:['Timed','Most KOs when the clock runs out.'],
 survival:['Survival','Five lives each. Most lives left wins. KOs break ties.'],
 knockout:['Knockout','One life. Be the last rider on the track.'],
 sprint:['First to five','Score five KOs or lead when time runs out.'],
 rush:['Overdrive','Pickups return every four seconds. Most KOs wins.'],
 maze:['Long walls','Light trails last 14 seconds. Seal off lanes and trap rivals.'],
 bounty:['Bounty','Taking down the current leader awards +2 KOs.'],
 elim:['Elimination','Every 25 seconds the lowest-ranked rider is knocked out.']
}
export const times=[.5,1,2,3,5,10,15]
export const levels=['Rookie','Regular','Expert','Ace']
export const botStyles=['Balanced','Hunter','Evasive']
export function formatTime(minutes){
 return minutes<1?Math.round(minutes*60)+' sec':minutes+' min'
}
export function settings(options={},humans=1){
 const mode=Object.hasOwn(modes,options.mode)?options.mode:'timed'
 const minutes=times.includes(options.minutes)?options.minutes:3
 const bots=Number.isInteger(options.bots)?Math.min(10-humans,Math.max(0,options.bots)):10-humans
 const level=levels[options.level]&&Number.isInteger(options.level)?options.level:1
 const botStyle=botStyles[options.botStyle]&&Number.isInteger(options.botStyle)?options.botStyle:0
 const trailLife=mode==='maze'?14:7
 return {mode,duration:Math.round(minutes*60),lives:mode==='knockout'?1:mode==='survival'?5:0,bots,level,botStyle,trailLife}
}
