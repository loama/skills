import {chromiumPath,serializeImages} from './browser'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const [input,selector,out,delay='180']=Bun.argv.slice(2)
if(!input||!selector||!out||!(+delay>=30&&+delay<=2000))throw Error('Usage: bun travel.ts <local URL> <anchor selector> <new directory> [interrupt ms]')
const u=new URL(input)
if(!['http:','https:'].includes(u.protocol)||!['127.0.0.1','[::1]','localhost'].includes(u.hostname)||u.username||u.password)throw Error('Use a local development server without credentials')
await mkdir(out)
const {chromium}=await import('playwright')
const browser=await chromium.launch({executablePath:chromiumPath})
try{
for(const test of ['complete','interrupt','reduce']){
 const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:test==='reduce'?'reduce':'no-preference',serviceWorkers:'block'})
 const errors:string[]=[]
 try{
 page.setDefaultTimeout(5000)
 page.on('pageerror',err=>errors.push(err.message))
 await serializeImages(page)
 await page.route('**/*',async r=>{
  const v=new URL(r.request().url())
  if(v.origin!==u.origin&&!['data:','blob:'].includes(v.protocol))return r.abort()
  if(r.request().method()!=='GET')return r.abort()
  await r.fallback()
 })
 await page.goto(u.href,{waitUntil:'load',timeout:15000})
 await page.evaluate(()=>document.fonts.ready)
 const el=page.locator(selector)
 await el.scrollIntoViewIfNeeded()
 const id=await el.evaluate((link:Element)=>{
  if(!(link instanceof HTMLAnchorElement)||!link.hash||link.href.split('#')[0]!==location.href.split('#')[0])throw Error('Use an anchor within this page')
  return decodeURIComponent(link.hash.slice(1))
 })
 const read=()=>page.evaluate((id:string)=>{
  const t=document.getElementById(id)
  if(!t)throw Error('Unknown destination')
  const box=t.getBoundingClientRect()
  const a=document.activeElement,focus=a?.getBoundingClientRect()
  return {ms:Math.round(performance.now()),y:Math.round(scrollY),height:innerHeight,targetTop:Math.round(box.top),targetVisible:box.bottom>0&&box.top<innerHeight,hash:location.hash,focused:a?.id||a?.tagName,focusOnTarget:t===a||t.contains(a),focusVisible:!!focus&&a!==document.body&&focus.top<innerHeight&&focus.bottom>0&&focus.width>0}
 },id)
 await page.waitForTimeout(500)
 await el.evaluate((link:Element)=>link.addEventListener('click',()=>{(window as any).clickTime=performance.now()},{once:true}))
 const initial=await read()
 await el.click()
 await page.waitForTimeout(+delay)
 const during=await read()
 if(test==='interrupt')await page.mouse.wheel(0,-120)
 await page.waitForTimeout(1400)
 const stopped=await read()
 if(test==='interrupt')await page.keyboard.press('Tab')
 await page.waitForTimeout(540)
 const after=await read()
 const shift=after.y-stopped.y
 if(test==='interrupt'){
  if(during.targetVisible||during.y===initial.y)errors.push('Inconclusive timing. Choose a long downward journey and adjust the interrupt delay.')
  if(stopped.focusOnTarget&&!stopped.targetVisible)errors.push('Focus moved to an unseen destination')
  if(!after.focusVisible)errors.push('Inspect focus after Tab')
  if(Math.abs(shift)>stopped.height/2)errors.push('Inspect the large jump after Tab')
 }else if(!after.targetVisible)errors.push('Destination outside the viewport')
 const elapsed=Math.round(during.ms-await page.evaluate(()=>(window as any).clickTime))
 if(!Number.isFinite(elapsed))errors.push('Anchor did not receive the click')
 const record={test,id,elapsed,initial,during,stopped,after,shift,errors}
 await Bun.write(join(out,test+'.json'),JSON.stringify(record,null,2))
 console.log(test,{shift,focus:after.focused,top:after.targetTop,errors})
 if(errors.length)process.exitCode=1
 }catch(e){console.error(test,e);process.exitCode=1}
 finally{await page.close()}
}
}finally{await browser.close()}
