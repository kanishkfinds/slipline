export const modes={survival:'5 Lives',teams:'4v4'}
export const teamTarget=40
export const teamColors=['#2474ff','#ff2539']
export function teamScores(bikes){
 const totals=[0,0]
 for(const b of bikes)totals[b.id%2]+=b.score
 return totals
}
export const levels=['Rookie','Regular','Expert','Ace']
export const botStyles=['Balanced','Hunter','Evasive']
export const trailLife=3.5
export function settings(options={},humans=1){
 const mode=Object.hasOwn(modes,options.mode)?options.mode:'survival'
 const requested=Number.isInteger(options.bots)?options.bots:humans===1?2:0
 const bots=mode==='teams'?8-humans:Math.min(10-humans,Math.max(0,requested))
 const level=levels[options.level]&&Number.isInteger(options.level)?options.level:1
 const botStyle=botStyles[options.botStyle]&&Number.isInteger(options.botStyle)?options.botStyle:0
 return {mode,duration:300,lives:mode==='survival'?5:0,bots,level,botStyle,trailLife}
}
