import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync, copyFileSync } from "node:fs"
import { resolve, sep } from "node:path"
import { createHash, randomUUID } from "node:crypto"

type Question = { question: string, help?: string, options: Choice[] }
type Choice = {
  id: string, title: string, description: string, desktop: string,
  phone?: string, source?: string, followup?: Question
}
type Board = Question & {project: string, scope: string}
type Input = { mode: "select"|"delegate"|"revise", path: string[], notes: string, reference: string }
const assets = resolve(import.meta.dir, "../assets")
const hash = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex")
function check(test: unknown, detail: string): asserts test {
  if (!test) throw Error(detail)
}
function line(v: unknown, limit: number, label: string) {
  check(typeof v === "string" && v.trim() && v.length <= limit, "Check " + label + " (up to " + limit + " characters).")
}
function url(v: string) {
  check(typeof v === "string" && v.length <= 2048 && /^https?:\/\//i.test(v) && URL.canParse(v), "Use a full reference URL starting with https:// or http://.")
  const u = new URL(v)
  check(!u.username && !u.password, "Remove credentials from the link.")
}
export function load(dir: string) {
  const base = realpathSync(dir)
  const board: Board = JSON.parse(readFileSync(resolve(base, "board.json"), "utf8"))
  line(board.project, 80, "project")
  line(board.scope, 250, "scope")
  const files = new Map<string,{data: Buffer, type: string, digest: string}>()
  let used = 0
  function picture(name: string) {
    check(typeof name === "string" && /^[\w][\w.-]*\.(jpg|jpeg|png|webp|avif)$/i.test(name), "Expected a local image filename. Check " + name)
    if (files.has(name)) return
    const path = realpathSync(resolve(base,name))
    check(path.startsWith(base + sep), "Preview outside the project.")
    const file = Bun.file(path)
    used += file.size
    check(file.size > 0 && used <= 64000000, "Check preview sizes. The board may use up to 64 MB.")
    const data = readFileSync(path)
    files.set(name,{data, type:file.type, digest:hash(data)})
  }
  function visit(q: Question, depth: number) {
    check(depth < 4, "Keep this decision to four questions or fewer.")
    line(q.question, 180, "question")
    if (q.help !== undefined) line(q.help, 320, "help")
    check(Array.isArray(q.options) && [2,3].includes(q.options.length), "Each question needs two or three options.")
    const ids = new Set<string>()
    for(const o of q.options) {
      check(typeof o.id === "string" && /^[a-z0-9][a-z0-9_-]{0,47}$/.test(o.id) && !ids.has(o.id), "Use distinct option ids with lowercase letters or digits.")
      ids.add(o.id)
      line(o.title,80,"title")
      line(o.description,300,"description")
      picture(o.desktop)
      if (o.phone !== undefined) picture(o.phone)
      check(!!o.phone === !!q.options[0].phone,"Add phone previews for all options in a question or for none.")
      if (o.source !== undefined) url(o.source)
      if (o.followup !== undefined) visit(o.followup,depth+1)
    }
  }
  visit(board,0)
  const revision = hash(JSON.stringify(board)+[...files.values()].map(x=>x.digest).join(""))
  return {board,revision,files,base}
}
type Job = ReturnType<typeof load>
export function answer(job: Job, input: Input) {
  const {board,revision}=job
  const {mode,path}=input
  check(["select","delegate","revise"].includes(mode) && Array.isArray(path) && path.length<=4,"Check the decision.")
  check(typeof input.notes==="string" && input.notes.length<=3000 && typeof input.reference==="string","Check the notes.")
  const notes=input.notes.trim(), reference=input.reference.trim()
  if(reference) url(reference)
  if(mode==="revise") check(notes || reference, "Tell us what should change or add a reference.")
  check(mode==="select" || path.length===0,"Clear the earlier selection.")
  let q: Question|undefined=board
  const choices=[]
  for(const id of path) {
    const o: Choice|undefined=q?.options.find(x=>x.id===id)
    check(q && o,"That choice is outside this branch.")
    const {followup, ...choice}=o
    choices.push({question:q.question,...choice})
    q=followup
  }
  check(mode!=="select" || !q,"Finish the remaining question.")
  return {project:board.project,scope:board.scope,revision,mode,path,choices,notes,reference}
}
function read(job: Job) {
  const file=resolve(job.base,"decision.json")
  if(!existsSync(file)) return {state:"pending",version:"",decision:null}
  const raw=readFileSync(file,"utf8"), version=hash(raw)
  const saved=JSON.parse(raw)
  if(saved.revision!==job.revision) return {state:"stale",version,decision:null}
  const decision={...answer(job,saved),savedAt:saved.savedAt}
  check(typeof saved.savedAt==="string" && Number.isFinite(Date.parse(saved.savedAt)), "Check decision.json")
  return {state:decision.mode==="revise"?"needs_options":decision.mode==="delegate"?"delegated":"chosen",version,decision}
}
function store(job:Job, input:Input) {
  const decision={...answer(job,input),savedAt:new Date().toISOString()}
  const tmp=resolve(job.base,".decision-"+randomUUID())
  writeFileSync(tmp,JSON.stringify(decision,null,2)+"\n",{flag:"wx",mode:0o600})
  renameSync(tmp,resolve(job.base,"decision.json"))
  return read(job)
}
export function serve(dir: string, port=0) {
  let job=load(dir)
  const ui=new Map([["/","index.html"],["/style.css","style.css"],["/app.js","app.js"],["/Inter.woff2","Inter.woff2"]])
  const policies={
    "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer",
    "Content-Security-Policy":"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'"
  }
  const json=(data:unknown,status=200)=>Response.json(data,{headers:policies,status})
  return Bun.serve({
    hostname:"127.0.0.1",port,maxRequestBodySize:32768,
    async fetch(req,server) {
      const host="127.0.0.1:"+server.port
      if(req.headers.get("host")!==host || req.headers.get("sec-fetch-site")==="cross-site")return json({error:"Open the local project link."},403)
      const path=new URL(req.url).pathname
      try {
        if(req.method==="GET"){
          if(path==="/board"){
            job=load(dir)
            return json({board:job.board,revision:job.revision,jobKey:hash(job.base),...read(job)})
          }
          if(path.startsWith("/preview/")){
            const file=job.files.get(path.slice(9))
            if(file && new URL(req.url).searchParams.get("v")===job.revision)
              return new Response(file.data,{headers:{...policies,"Cache-Control":"private, max-age=3600","Content-Type":file.type}})
          }
          const name=ui.get(path)
          if(name) return new Response(Bun.file(resolve(assets,"board",name)),{headers:policies})
        }
        if(req.method==="POST" && path==="/finish"){
          if(req.headers.get("origin")!=="http://"+host || req.headers.get("content-type")!=="application/json")return json({error:"Use the local chooser."},403)
          const data=await req.json()
          const fresh=load(dir)
          if(data.revision!==fresh.revision || data.version!==read(fresh).version)
            return json({error:"The project changed. Reload to review the latest version."},409)
          return json(store(fresh,data))
        }
        return json({error:"Unknown route."},404)
      }catch(e){return json({error: e instanceof Error && !("code" in e)?e.message:"Could not read or save this project."},400)}
    }
  })
}
function example(dir:string) {
  check(!existsSync(dir),"Choose a new folder for the example.")
  mkdirSync(dir,{recursive:true})
  const src=resolve(assets,"board/example.json")
  copyFileSync(src,resolve(dir,"board.json"))
  for(const name of ["house","housePhone","pool","poolPhone"])
    copyFileSync(resolve(assets,name+".jpg"),resolve(dir,name+".jpg"))
}
const usage="bun choose.ts example|check|serve|status|wait|verify <folder> [port for serve, seconds for wait, version for verify] [prior version for wait]"
if(import.meta.main) {
  const [cmd,dir,arg,since]=Bun.argv.slice(2)
  try {
    check(dir && ["example","check","serve","status","wait","verify"].includes(cmd),usage)
    if(cmd==="example") example(dir)
    const job=load(dir)
    if(cmd==="serve"){
      const port=Number(arg??0)
      check(Number.isInteger(port)&&port>=0&&port<=65535,usage)
      const server=serve(dir,port)
      console.log(server.url.href)
    }else if(cmd==="verify"){
      const current=read(job)
      check(["chosen","delegated"].includes(current.state),"No current direction. Check status and resolve the outstanding choice.")
      check(arg && current.version===arg,"This brief changed. Read the latest decision and revisit the affected work.")
      console.log(JSON.stringify({version:arg,state:current.state,project:job.board.project}))
    }else if(cmd==="status"||cmd==="wait"){
      const seconds=Number(arg??120)
      check(Number.isFinite(seconds)&&seconds>=0&&seconds<=3600,usage)
      const end=Date.now()+seconds*1000
      let result=read(job)
      while(cmd==="wait" && (!result.decision || since===result.version) && Date.now()<end) {
        await Bun.sleep(500)
        result=read(job)
        if(result.state==="stale")break
      }
      const changed=load(dir).revision!==job.revision
      if(changed)result=read(load(dir))
      console.log(JSON.stringify({...result,changed,updated:!!result.decision && result.version!==since},null,2))
    }else console.log(JSON.stringify({project:job.board.project,revision:job.revision,previews:job.files.size}))
  }catch(e){console.error((e as Error).message);process.exitCode=1}
}
