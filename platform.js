// No SDK or telemetry by default. An embedding page can supply this adapter.
export function platform(method,...args){
 try{
  const adapter=window.SliplinePlatform
  if(method==='event'&&adapter?.analytics!==true)return
  Promise.resolve(adapter?.[method]?.(...args)).catch(()=>{})
 }catch{}
}
export const track=(name,data={})=>platform('event',name,data)
const started=performance.now()
addEventListener('pagehide',()=>track('session_duration',{seconds:Math.floor((performance.now()-started)/1000)}))
