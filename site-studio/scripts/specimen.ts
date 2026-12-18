import {resolve,dirname,extname} from "node:path"
import {mkdir} from "node:fs/promises"

type Face={file:string,weight:number,tracking?:number,leading?:number,scale?:number}
type Direction={name:string,paper:string,ink:string,action:string,label:string,headline:Face,body:Face,image?:string,position?:string}
type Sample={headline:string,paragraph:string,price:string,cta:string,notice:string,language?:string,directions:Direction[]}

const [plan,out]=Bun.argv.slice(2)
if(!plan||!out)throw Error('Usage: bun specimen.ts plan.json newDirectory')
const cfg:Sample=await Bun.file(plan).json()
if(!Array.isArray(cfg.directions)||cfg.directions.length!==2)throw Error('Supply two alternatives')
const esc=(v:string)=>{
 if(!v||typeof v!=='string')throw Error('An actual text sample is required')
 return v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function num(v:number,min:number,max:number){
 if(!Number.isFinite(v)||v<min||v>max)throw Error('Invalid type value '+v)
 return v
}
const light=(s:string)=>{
 if(!/^#[a-fA-F0-9]{6}$/.test(s))throw Error('Expected six figure RGB')
 let [r,g,b]=s.slice(1).match(/../g)!.map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*r+.7152*g+.0722*b
}
const contrast=(a:string,b:string)=>{
 let [lo,hi]=[light(a),light(b)].sort((x,y)=>x-y)
 return (hi+.05)/(lo+.05)
}
async function local(path:string,face=false){
 const ext=extname(path).toLowerCase()
 if(!(face?['.woff','.woff2','.ttf','.otf']:['.webp','.avif','.png','.jpg','.jpeg']).includes(ext))throw Error('Use local font or photo')
 const f=Bun.file(resolve(dirname(plan),path))
 if(!await f.exists()||f.size>12e6)throw Error('Missing or too large '+path)
 return 'data:'+f.type+';base64,'+Buffer.from(await f.arrayBuffer()).toString('base64')
}
const cards=[],checks=[]
for(let i=0;i<2;i++){
 let d=cfg.directions[i]
 let ink=contrast(d.paper,d.ink),button=contrast(d.action,d.label),edge=contrast(d.action,d.paper)
 checks.push({direction:d.name,text:ink,button,edge,review:ink<4.5||button<4.5||edge<3})
 let h=d.headline,b=d.body
 let x=await local(h.file,true),y=await local(b.file,true)
 if(d.position&&!/^\d{1,3}% \d{1,3}%$/.test(d.position))throw Error('Use x and y percentages')
 let photo=d.image?'<img alt="" style="object-position:'+(d.position||'50% 50%')+'" src="'+await local(d.image)+'">':''
 let style=`
 @font-face{font-family:H${i};src:url("${x}");font-weight:${num(h.weight,1,1000)}}
 @font-face{font-family:B${i};src:url("${y}");font-weight:${num(b.weight,1,1000)}}
 #s${i}{background:${d.paper};color:${d.ink};font:${b.weight} ${num(b.scale??17,12,30)}px/${num(b.leading??1.48,.9,2.4)} B${i};letter-spacing:${num(b.tracking??0,-.1,.2)}em}
 #s${i} h2{font:${h.weight} clamp(2.4rem,${num(h.scale??9,3,28)}cqw,10rem)/${num(h.leading??1,.65,1.8)} H${i};letter-spacing:${num(h.tracking??-.03,-.15,.2)}em}
 #s${i} strong{background:${d.action};color:${d.label}}
 `
 cards.push(`<style>${style}</style><section id="s${i}">${photo}<article><h2>${esc(cfg.headline)}</h2><p>${esc(cfg.paragraph)}</p><div><span>${esc(cfg.price)}</span><strong>${esc(cfg.cta)}</strong></div><p>${esc(cfg.notice)}</p></article></section>`)
}
const html=`<!doctype html><html lang="${esc(cfg.language||'en')}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Letter and colour proofs</title><style>*{box-sizing:border-box;font-synthesis:none}body{margin:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));background:#ddd;gap:4px}section{container-type:inline-size}article{padding:7cqw}img{display:block;width:100%;height:51cqw;object-fit:cover}h2{margin:0;text-wrap:balance}p{max-width:52ch;margin:1.55em 0 0}div{display:flex;flex-wrap:wrap;align-items:center;gap:1em;margin-top:1.7em}span{font-variant-numeric:tabular-nums}strong{padding:.75em 1em;font-weight:inherit}@media(max-width:850px){body{grid-template-columns:minmax(0,1fr)}}</style><body>${cards.join('')}</body></html>`
await mkdir(out)
await Bun.write(resolve(out,'proof.html'),html)
await Bun.write(resolve(out,'contrast.json'),JSON.stringify(checks,null,2))
console.log(checks)
