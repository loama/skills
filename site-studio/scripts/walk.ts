import { mkdir } from "node:fs/promises"
import { resolve, join } from "node:path"
import { pathToFileURL } from "node:url"

const [input, dest, kind = 'desktop', rawStart = '0', rawCount = '6', engine = 'chromium'] = Bun.argv.slice(2)
const start = Number(rawStart), count = Number(rawCount)
if (!input || !dest || !['desktop','phone','small'].includes(kind) || !['webkit','chromium'].includes(engine)
 || !Number.isInteger(start) || start < 0 || !Number.isInteger(count) || count < 1 || count > 10) {
  throw Error('Usage: bun walk.ts <url or HTML file> <new directory> desktop|phone|small [first frame] [1 to 10 frames] [chromium|webkit]')
}
const url = /^[a-z]+:/i.test(input) ? new URL(input) : pathToFileURL(resolve(input))
if (!['http:','https:','file:'].includes(url.protocol)) throw Error('Unexpected URL scheme')
if (url.username || url.password) throw Error('Never pass credentials')
const output = resolve(dest)
await mkdir(output)
const pw = await import('playwright')
const browser = await pw[engine].launch({executablePath:engine==='chromium'?Bun.env.CHROME_BIN:Bun.env.WEBKIT_EXECUTABLE})
const [width,height] = kind==='small' ? [320,640] : kind==='phone' ? [390,844] : [1440,900]
let total=0
let tail=Promise.resolve()
const errors:string[]=[], frames:unknown[]=[]
try {
  const page=await browser.newPage({viewport:{width,height},isMobile:kind!=='desktop',hasTouch:kind!=='desktop',deviceScaleFactor:1})
  page.on('pageerror', e=>errors.push(e.message))
  page.on('response', r=>{if(r.status()>=400)errors.push(r.status()+' '+r.request().resourceType())})
  await page.route('**/*',async r=>{
    if(r.request().resourceType()!=='image')return r.continue()
    const previous=tail
    let unlock!:()=>void
    tail=new Promise<void>(resolve=>unlock=resolve)
    await previous
    try {
      if(r.request().url().startsWith('file:')){
        await r.continue()
        const res=await r.request().response()
        if(!res)errors.push('Missing local image')
        else await res.finished()
      }else await r.fulfill({response:await r.fetch({timeout:18000})})
    }
    catch (e) { errors.push('Failed image request '+String(e).slice(0,100)); if(!r.request().url().startsWith('file:'))await r.abort() }
    finally { unlock() }
  })
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:60000})
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(1200)
  let previousTop=-1, next=0, end=false
  for(let i=0;i<start+count;i++){
    await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),next)
    await page.waitForTimeout(i<start?135:720)
    if(i>=start)await page.evaluate(async()=>{
      const images=Array.from(document.images).filter(x=>{const b=x.getBoundingClientRect();return b.top<innerHeight&&b.bottom>0&&b.width>0})
      await Promise.race([Promise.allSettled(images.map(x=>x.decode())),new Promise(r=>setTimeout(r,4300))])
    })
    const stamp=await page.evaluate(()=>{
      const doc=document.documentElement
      const visible=(e:Element)=>{
        const r=e.getBoundingClientRect(),s=getComputedStyle(e)
        return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.left<innerWidth&&r.right>0&&s.visibility!='hidden'&&Number(s.opacity)>0
      }
      const media=Array.from(document.querySelectorAll('img,video')).filter(visible)
      const sample=(e:Element)=>{
        const b=e.getBoundingClientRect(),s=getComputedStyle(e)
        return {tag:e.tagName,text:e.textContent?.trim().replace(/\s+/g,' ').slice(0,64),box:[b.x,b.y,b.width,b.height].map(Math.round),font:s.fontFamily,size:s.fontSize,leading:s.lineHeight,tracking:s.letterSpacing,color:s.color}
      }
      return {y:Math.round(scrollY),height:doc.scrollHeight,overflow:doc.scrollWidth-innerWidth,
       landmark:Array.from(document.querySelectorAll('h1,h2,h3,button,a,summary,[role=button]')).filter(visible).slice(0,45).map(sample),
       media:media.map(x=>({type:x.tagName,loaded:x instanceof HTMLVideoElement ? x.readyState>=2 : x instanceof HTMLImageElement && x.naturalWidth>0,playing:x instanceof HTMLVideoElement?!x.paused:null}))}
    })
    total=stamp.height
    if(stamp.y===previousTop&&i){errors.push('Scroll stalled. Inspect any overlays, inner scrollers or motion before continuing.');break}
    previousTop=stamp.y
    if(i>=start){
      const name='frame'+String(i).padStart(3,'0')+'.jpg'
      await page.screenshot({path:join(output,name),type:'jpeg',quality:90,timeout:12000})
      frames.push({name,...stamp})
    }
    end=stamp.y+height>=total-1
    if(end)break
    next=Math.min(total-height,stamp.y+Math.round(.85*height))
  }
  const summary={width,height,engine,total,frames,errors,end,nextFrame:end?null:start+frames.length}
  await Bun.write(join(output,'visit.json'),JSON.stringify(summary,null,2))
  console.log({total,frames:frames.length,errors,end,nextFrame:summary.nextFrame})
  if(errors.length)process.exitCode=1
} finally {
  await browser.close()
}
