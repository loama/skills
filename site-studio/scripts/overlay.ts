import {chromiumPath,serializeImages} from './browser'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'

const [input,selector,out,width='390',height='844',next,count='0']=Bun.argv.slice(2)
if(!input||!selector||!out||![+width,+height].every(n=>Number.isInteger(n)&&n>=280&&n<=2500)||!Number.isInteger(+count)||+count<0||+count>8||(+count&&!next))throw Error('Usage: bun overlay.ts <local URL> <text selector> <new directory> [width height nextSlideSelector steps]')
const u=new URL(input)
if(!['http:','https:'].includes(u.protocol)||!['127.0.0.1','[::1]','localhost'].includes(u.hostname)||u.username||u.password)throw Error('Use a local development server without credentials')
await mkdir(out)
const {chromium}=await import('playwright')
const browser=await chromium.launch({executablePath:chromiumPath})
try{
 const page=await browser.newPage({viewport:{width:+width,height:+height},deviceScaleFactor:1,reducedMotion:'reduce',isMobile:+width<600,hasTouch:true,serviceWorkers:'block'})
 page.setDefaultTimeout(5000)
 page.on('pageerror',err=>{console.error(err.message);process.exitCode=1})
 await serializeImages(page)
 await page.route('**/*',async r=>{
  const v=new URL(r.request().url())
  if(v.origin!==u.origin&&!['data:','blob:'].includes(v.protocol))return r.abort()
  if(r.request().method()!=='GET')return r.abort()
  await r.fallback()
 })
 await page.goto(u.href,{waitUntil:'load',timeout:15000})
 await page.evaluate(()=>document.fonts.ready)
 for(let i=0;i<+count;i++){
  await page.locator(next).tap()
  await page.waitForTimeout(600)
 }
 await page.waitForTimeout(650)
 const boxes=await page.locator(selector).evaluateAll(els=>els.map((el:Element)=>{
  const {left,top,right,bottom}=el.getBoundingClientRect()
  const css=getComputedStyle(el)
  const rgb=css.webkitTextFillColor.match(/^rgb\((\d+), (\d+), (\d+)\)$/)
  if(!rgb||left<0||top<0||right>innerWidth||bottom>innerHeight||!el.textContent?.trim())throw Error('Choose visible, opaque text')
  for(let n:Element|null=el;n;n=n.parentElement){
   const s=getComputedStyle(n)
   if(s.opacity!=='1'||s.mixBlendMode!=='normal'||s.filter!=='none')throw Error('Inspect transparency, blending or filters manually')
  }
  return {text:el.textContent.trim().slice(0,60),left,top,right,bottom,ink:rgb.slice(1).map(Number)}
 }))
 if(!boxes.length)throw Error('No matching text')
 const still=async(name:string)=>(await page.screenshot({path:join(out,name+'.png'),animations:'disabled'})).toString('base64')
 const original=await still('page')
 await page.locator(selector).evaluateAll(els=>els.forEach((el:HTMLElement)=>el.style.setProperty('-webkit-text-fill-color','transparent','important')))
 const background=await still('background')
 const canvasPage=await browser.newPage()
 const data=await canvasPage.evaluate(async ({original,background,boxes})=>{
  async function pixels(src:string){
   const image=new Image()
   image.src='data:image/png;base64,'+src
   await image.decode()
   const c=document.createElement('canvas')
   c.width=image.width
   c.height=image.height
   const ctx=c.getContext('2d')!
   ctx.drawImage(image,0,0)
   return {data:ctx.getImageData(0,0,c.width,c.height).data,w:c.width}
  }
  function luma(rgb:number[]){
   const [r,g,b]=rgb.map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
   return .2126*r+.7152*g+.0722*b
  }
  const a=await pixels(original),b=await pixels(background)
  return boxes.map(box=>{
   const fg=luma(box.ink)
   let n=0,min=Infinity,low=0,point:number[]=[]
   for(let y=Math.floor(box.top);y<box.bottom;y++)for(let x=Math.floor(box.left);x<box.right;x++){
    const i=4*(y*a.w+x)
    if(![0,1,2].some(k=>Math.abs(a.data[i+k]-b.data[i+k])>=2))continue
    const bg=luma(Array.from(b.data.slice(i,i+3)))
    const ratio=(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)
    if(ratio<min){min=ratio;point=[x,y]}
    if(ratio<4.5)low++
    n++
   }
   return {...box,n,low,min:n?min:null,point}
  })
 },{original,background,boxes})
 await Bun.write(join(out,'contrast.json'),JSON.stringify(data,null,2))
 for(const item of data){
  console.log(item.text,item.min?.toFixed(2),item.low,'of',item.n,'sample pixels below 4.5')
  if(!item.n||item.low)process.exitCode=1
 }
}finally{await browser.close()}
