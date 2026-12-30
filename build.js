import {build} from 'esbuild'
import fs from 'node:fs'
let js=(await build({loader:{".webp":"dataurl"},entryPoints:['game.js'],external:['./studio.mjs'],bundle:true,minify:true,write:false})).outputFiles[0].text
let html=fs.readFileSync('game.html','utf8')
let menu=fs.readFileSync('menu.css','utf8')
for(const image of ['menu','cherrywood','teams']){
 menu=menu.replace('assets/'+image+'.webp',()=> 'data:image/webp;base64,'+fs.readFileSync('assets/'+image+'.webp').toString('base64'))
}
html=html.replace('/*menu*/',()=>menu)
for(let [key,font] of [['TITLE','barlow-condensed-latin-900-italic'],['BODY','barlow-latin-700-normal']]){
 const dir=font.split('-latin')[0]
 html=html.replace(key,()=>fs.readFileSync('node_modules/@fontsource/'+dir+'/files/'+font+'.woff2').toString('base64'))
}
fs.writeFileSync('index.html',html.replace('/*game*/',()=>js))
const licenses='Strada · https://github.com/Leonxlnx/Strada\n'+fs.readFileSync('vendor/strada/LICENSE','utf8')+'\n'+['three','@fontsource/barlow','@fontsource/barlow-condensed','peerjs','@msgpack/msgpack','peerjs-js-binarypack','eventemitter3','webrtc-adapter','sdp'].map(pkg=>pkg+'\n'+fs.readFileSync('node_modules/'+pkg+'/LICENSE'+(pkg==='webrtc-adapter'?'.md':''),'utf8')).join('\n\n')
fs.appendFileSync('index.html','\n<!--\n'+licenses.replaceAll('--','—')+'\n-->')
await build({entryPoints:['studio.js'],bundle:true,minify:true,format:'esm',outfile:'studio.mjs',plugins:[{name:'gpu',setup(b){
 b.onResolve({filter:/^three$/},()=>({path:process.cwd()+'/node_modules/three/build/three.webgpu.js'}))
}}]})
// A repeated build must not inline a previously generated garage in the race bundle.
if(!js.includes('import("./studio.mjs")'))throw Error('Garage must stay external')
