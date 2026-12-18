import {chromiumPath,serializeImages} from "./browser"
import {mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [input,selector,panel,out,interval='90']=Bun.argv.slice(2)
if(!input||!selector||!panel||!out||!(+interval>=15&&+interval<=500))throw Error('Usage: bun reversal.ts <local page> <button selector> <panel selector> <new directory> [interrupt ms]')
const u=/^[a-z]+:/i.test(input)?new URL(input):pathToFileURL(resolve(input))
if(u.protocol!=='file:'&&(!['http:','https:'].includes(u.protocol)||!['127.0.0.1','[::1]','localhost'].includes(u.hostname)))throw Error('Local test pages only')
if(u.username||u.password)throw Error('Credentials are not allowed')
await mkdir(out)
const {chromium}=await import('playwright')
const browser=await chromium.launch({executablePath:chromiumPath})
try{
for(const reducedMotion of ['no-preference','reduce'] as const){
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion})
 const errors:string[]=[]
 try{
 page.on("pageerror",e=>errors.push(e.message))
 await serializeImages(page)
 await page.route('**/*',async r=>{
  const v=new URL(r.request().url())
  if(v.origin!==u.origin&&!['data:','blob:'].includes(v.protocol))return r.abort()
  if(r.request().method()!=='GET')return r.abort()
  await r.fallback()
 })
 await page.goto(u.href,{waitUntil:'domcontentloaded',timeout:15000})
 await page.evaluate(()=>document.fonts.ready)
 const b=page.locator(selector)
 await b.scrollIntoViewIfNeeded({timeout:4000})
 if(await b.getAttribute('aria-expanded')!=='false')throw Error('Use an initially closed toggle with aria-expanded')
 await page.evaluate(([sel,p])=>{
  const traces:any[]=[],times:number[]=[],start=performance.now()
  const delta=()=>Math.round(performance.now()-start)
  document.addEventListener('click',e=>{if((e.target as Element)?.closest(sel))times.push(delta())},true)
  function collect(){
   const trigger=document.querySelector(sel),el=document.querySelector(p),s=el&&getComputedStyle(el),b=el?.getBoundingClientRect()
   traces.push({ms:delta(),expanded:trigger?.getAttribute('aria-expanded'),height:b?.height??0,y:b?.top??null,opacity:s?.opacity??null,transform:s?.transform??null,hidden:!el||!el.getClientRects().length||s?.visibility==='hidden'||s?.opacity==='0'||b?.height===0,focused:document.activeElement?.tagName})
   if(traces.length<800&&delta()<9000)requestAnimationFrame(collect)
  }
  ;(window as any).record={traces,times}
  collect()
 },[selector,panel])
 await b.tap({timeout:3500})
 await page.waitForTimeout(+interval)
 await b.tap({timeout:2000})
 await page.waitForTimeout(800)
 const closed=await b.getAttribute("aria-expanded")==='false'
 const closedFrame=await page.evaluate(()=>(window as any).record.traces.at(-1))
 await b.press('Enter',{timeout:2000})
 await page.waitForTimeout(850)
 const open=await b.getAttribute("aria-expanded")==='true'
 const {traces,times}=await page.evaluate(()=>(window as any).record)
 const final=traces.at(-1)
 if(!closed||!open||!closedFrame.hidden||final.hidden||times.length!==3)errors.push('Inspect the actual visible panel, expanded state and input count')
 const summary={reducedMotion,times,actualGap:times[1]-times[0],closed,open,frames:traces.length,errors}
 console.log(summary)
 await Bun.write(join(out,reducedMotion+'.json'),JSON.stringify({...summary,traces},null,2))
 if(errors.length)process.exitCode=1
 }catch(e){console.error(reducedMotion,e);process.exitCode=1}
 finally{await page.close()}
}
}finally{await browser.close()}
