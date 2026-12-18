import { mkdir } from "node:fs/promises"
import { resolve, dirname, join, extname } from "node:path"
import { randomInt } from "node:crypto"
type Row={moment:string,a:string,b:string}
const [source,output,key,order]=Bun.argv.slice(2)
if(!source||!output)throw Error('Usage: bun compare.ts rows.json newDirectory [key.json [reverse]]')
const rows:Row[]=await Bun.file(source).json()
if(!Array.isArray(rows)||!rows.length||rows.length>5)throw Error("Supply one to five pairs")
if(order!==undefined&&order!=='reverse')throw Error('Use reverse or omit the last argument')
const mapping=key?await Bun.file(key).json():null
if(key&&!(mapping&&['ab','ba'].includes(String(mapping.one)+String(mapping.two))&&['a','b'].includes(mapping.one)&&['a','b'].includes(mapping.two)))throw Error('Expected a key from the first batch')
const swap=key?(mapping.one==='b')!==(order==='reverse'):!!randomInt(2)
const base=dirname(resolve(source)),root=resolve(output)
function title(s:string){
 if(typeof s!=='string'||!s.trim())throw Error("A moment needs a descriptive name")
 return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
async function read(p:string){
 const src=resolve(base,p),f=Bun.file(src)
 if(!['.png','.jpg','.jpeg','.webp','.avif'].includes(extname(src).toLowerCase())||!await f.exists()||f.size>16e6)throw Error('Invalid local image '+p)
 return 'data:'+f.type+';base64,'+Buffer.from(await f.arrayBuffer()).toString('base64')
}
const sets=[]
for(let r of rows){
 if(r.a===r.b)throw Error("Two views required")
 let left=await read(swap?r.b:r.a),right=await read(swap?r.a:r.b)
 if(left===right)throw Error("Matched inputs are identical at "+r.moment)
 sets.push(`<section><h2>${title(r.moment)}</h2><div class="pair"><figure><figcaption>One</figcaption><img alt="One, ${title(r.moment)}" src="${left}"></figure><figure><figcaption>Two</figcaption><img alt="Two, ${title(r.moment)}" src="${right}"></figure></div></section>`)
}
await mkdir(root)
await Bun.write(join(root,'key.json'),JSON.stringify({one:swap?'b':'a',two:swap?'a':'b'},null,2))
await Bun.write(join(root,'review.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Comparative study</title><style>
*{box-sizing:border-box}body{margin:0 auto;background:#191a1c;color:#ededeb;font:16px/1.35 system-ui}header{position:sticky;top:0;background:#191a1c;display:flex;justify-content:space-between;align-items:center;padding:12px 2vw;border-bottom:1px solid #494a4d;z-index:2}strong{font-weight:550}button{cursor:pointer;background:none;font:inherit;color:inherit;border:0;padding:10px 14px;border-radius:4px}button:hover{background:#393a3c}button[aria-pressed=true]{color:#111;background:#f2f2ef}section{margin:4vh 2vw 8vh}h2{font-size:clamp(22px,3vw,40px);font-weight:500;letter-spacing:-.03em;margin:0 0 15px}.pair{display:flex;gap:14px}figure{margin:0;min-width:0;flex:1}figcaption{font-size:13px;color:#c0c2c5;margin-bottom:8px}img{display:block;width:100%;height:auto;object-fit:contain;object-position:center top;max-height:88vh}body[data-mode="1"] figure+figure,body[data-mode="2"] figure:first-child{display:none}p{margin:0 2vw 4vh;max-width:62ch;color:#b6b9c3}@media(max-width:600px){header strong{display:none}header{justify-content:center}.pair{display:grid;grid-template-columns:1fr}}
</style><header><strong>Comparative study</strong><nav aria-label="View"><button aria-pressed="true">Both</button><button aria-pressed="false">One</button><button aria-pressed="false">Two</button></nav></header><main>${sets.join('')}</main><p>Which version helps you decide? Name a detail you would keep, the first point of hesitation and anything that stops you. You can reject both. Motion and task completion require a separate live check.</p><script>
const controls=[...document.querySelectorAll('button')]
function show(i){document.body.dataset.mode=i;controls.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))}
controls.forEach((b,i)=>b.onclick=()=>show(i))
document.onkeydown=e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&['0','1','2'].includes(e.key))show(Number(e.key))}
</script></html>`)
console.log("Keep key.json private. Open review.html and check every pair for size, legibility and identity clues.")
