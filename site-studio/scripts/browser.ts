import type {Page} from 'playwright'
export const chromiumPath=process.env.CHROME_BIN||process.env.CHROMIUM_EXECUTABLE
export async function serializeImages(page:Page){
 let previous:Promise<void>=Promise.resolve()
 await page.route('**/*',async route=>{
  const request=route.request()
  if(request.resourceType()!=='image')return route.fallback()
  const wait=previous
  let release!:()=>void
  previous=new Promise<void>(ok=>release=ok)
  await wait
  try{
   await route.continue()
   const response=await request.response()
   if(response)await response.finished()
  } finally {release()}
 })
}
