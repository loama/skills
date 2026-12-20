import {chromiumPath,serializeImages} from './browser'
import {mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'

const [input,selector,panel,out,width='390']=Bun.argv.slice(2)
if(!input||!selector||!panel||!out||!Number.isInteger(+width)||+width<280||+width>4000)throw Error('Usage: bun disclosure.ts <local page> <trigger> <moving panel or details> <new directory> [width]')
const url=/^[a-z]+:/i.test(input)?new URL(input):pathToFileURL(resolve(input))
if(url.username||url.password||url.protocol!=='file:'&&(!['http:','https:'].includes(url.protocol)||!['127.0.0.1','[::1]','localhost'].includes(url.hostname)))throw Error('Use a local fixture without credentials')
await mkdir(out)
const {chromium}=await import('playwright')
const browser=await chromium.launch({executablePath:chromiumPath})
try{
for(const reducedMotion of ['no-preference','reduce'] as const){
 const page=await browser.newPage({viewport:{width:+width,height:844},isMobile:+width<768,hasTouch:true,reducedMotion,serviceWorkers:'block'})
 const issues:string[]=[]
 try{
  page.on('pageerror',err=>issues.push(err.message))
  await serializeImages(page)
  await page.route('**/*',async r=>{
    const v=new URL(r.request().url())
    if(v.origin!==url.origin&&!['data:','blob:'].includes(v.protocol)||r.request().method()!=='GET')return r.abort()
    await r.fallback()
  })
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:15000})
  const trigger=page.locator(selector)
  await trigger.scrollIntoViewIfNeeded({timeout:5000})
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(800)
  const sample=async()=>{
    await page.evaluate(([sel,p])=>{
      const pos=()=>{
        const t=document.querySelector(sel)
        const state=t instanceof HTMLElement&&t.matches('summary')?String(t.closest('details')?.open):t?.getAttribute('aria-expanded')
        const el=document.querySelector(p)
        const rect=el?.getBoundingClientRect()
        const css=el&&getComputedStyle(el)
        return {t:performance.now(),state,h:rect?.height||0,opacity:css?Number(css.opacity):0,transform:css?.transform||'none',visible:!!rect&&!!rect.height&&css?.visibility!=='hidden'&&css?.opacity!=='0'}
      }
      const frames=[pos()]
      const start=performance.now()
      const draw=()=>{
        frames.push(pos())
        if(performance.now()-start<1800)requestAnimationFrame(draw)
      }
      document.querySelector(sel)!.addEventListener('click',()=>requestAnimationFrame(draw),{once:true,capture:true})
      ;(window as any).__disclosureFrames=frames
    },[selector,panel])
    await trigger.tap({timeout:3500})
    await page.waitForTimeout(950)
    const frames=await page.evaluate(()=>(window as any).__disclosureFrames)
    const from=frames[0],to=frames.at(-1)
    const action=from.state==='true'?'close':'open'
    if(!['true','false'].includes(from.state)||to.state!==String(action==='open'))issues.push(action+' did not change disclosure state')
    const distinct=(field:string)=>new Set(frames.map(f=>f[field])).size
    const heights=distinct('h'),opacity=distinct('opacity'),transforms=distinct('transform')
    if(action==='open'&&!to.visible||action==='close'&&to.visible&&to.h>=from.h)issues.push(action+' did not visibly settle. Check the moving selector')
    if(frames.length<4)issues.push('Too few frames for '+action)
    const movement=Math.max(heights,opacity,transforms)>2
    if(reducedMotion==='no-preference'&&!movement)issues.push('No intermediate panel state captured on '+action)
    if(reducedMotion==='reduce'&&(heights>2||transforms>2))issues.push('Travel detected with reduced motion on '+action)
    return {action,heights,opacity,transforms,frames}
  }
  const first=await sample()
  const second=await sample()
  if(first.action===second.action)issues.push('Expected both opening and closing')
  await Bun.write(join(out,reducedMotion+'.json'),JSON.stringify({width:+width,reducedMotion,issues,first,second},null,2))
  console.log(reducedMotion,first.action,first.heights,second.action,second.heights,issues)
  if(issues.length)process.exitCode=1
 }catch(e){console.error(reducedMotion,e);process.exitCode=1}
 finally{await page.close()}
}
}finally{await browser.close()}
