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
 if(!Number.isInteger(humans)||humans<1||humans>8)throw new RangeError('Expected 1 to 8 human riders')
 const bots=8-humans
 const level=levels[options.level]&&Number.isInteger(options.level)?options.level:1
 const botStyle=botStyles[options.botStyle]&&Number.isInteger(options.botStyle)?options.botStyle:0
 return {mode,duration:300,lives:mode==='survival'?5:0,bots,level,botStyle,trailLife}
}
