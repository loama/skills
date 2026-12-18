import {test, expect, beforeEach, afterEach} from "bun:test"
import {join} from "node:path"
import {tmpdir} from "node:os"
import {mkdtempSync, rmSync, appendFileSync, symlinkSync, readFileSync, writeFileSync} from "node:fs"
import {load,serve} from "./choose"

let root:string,job:string,server:ReturnType<typeof serve>,origin:string
function cli(command:string,...args:string[]) {
  return Bun.spawnSync([process.execPath,join(import.meta.dir,"choose.ts"),command,job,...args])
}
const status=()=>JSON.parse(cli("status").stdout.toString())
const get=async()=>await (await fetch(origin+"/board")).json()
const submit=(data:object,from=origin)=>fetch(origin+"/finish",{
  method:"POST",headers:{origin:from,"content-type":"application/json"},
  body:JSON.stringify({mode:"select",notes:"",reference:"",path:["pool"],...data})
})
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),"studio-choice-"))
  job=join(root,"private")
  expect(cli("example").exitCode).toBe(0)
  server=serve(job)
  origin=server.url.origin
})
afterEach(()=>{
  server?.stop(true)
  rmSync(root,{recursive:true,force:true})
})
test("a submitted choice survives a restart and an edit invalidates the first brief",async()=>{
  const {revision,version}=await get()
  expect(status().state).toBe("pending")
  expect(cli("verify","unknown").exitCode).toBe(1)
  const watch=Bun.spawn([process.execPath,join(import.meta.dir,"choose.ts"),"wait",job,"3"],{stdout:"pipe"})
  const initial=await submit({revision,version,path:["stationery","stripe"],notes:"Keep the margin",reference:"https://example.org/"})
  expect(initial.ok).toBe(true)
  const first=status()
  expect(first.decision.choices.map((o:any)=>o.id)).toEqual(["stationery","stripe"])
  expect(first.decision.notes).toBe("Keep the margin")
  expect(JSON.parse(await new Response(watch.stdout).text()).version).toBe(first.version)
  expect(await watch.exited).toBe(0)
  expect(cli("verify",first.version).exitCode).toBe(0)
  server.stop(true)
  server=serve(job)
  origin=server.url.origin
  expect((await get()).version).toBe(first.version)
  expect((await submit({revision,version})).status).toBe(409)
  expect((await submit({revision,version:first.version})).ok).toBe(true)
  expect(status().decision.choices.map((o:any)=>o.id)).toEqual(["pool"])
  expect(cli("verify",first.version).exitCode).toBe(1)
  expect(cli("verify",status().version).exitCode).toBe(0)
})
test("rejects foreign writes, malformed notes, unsafe links, partial paths and mixed branches",async()=>{
  const {revision,version}=await get()
  expect((await submit({revision,version},"https://example.org")).status).toBe(403)
  for(const payload of [{path:[]},{path:["stationery"]},{path:["pool","stripe"]},{path:["stationery","pool"]},{notes:5},{reference:"javascript:alert(1)"},{mode:"revise",path:[]},{mode:"delegate"}]){
    expect((await submit({revision,version,...payload})).status).toBe(400)
  }
  expect(status().decision).toBeNull()
  expect((await fetch(origin+"/board.json")).status).toBe(404)
  expect((await fetch(origin+"/preview/board.json?v="+revision)).status).toBe(404)
})
test("feedback, delegation and changed artwork cannot silently replace each other",async()=>{
  const {revision,version}=await get()
  await submit({revision,version,mode:"revise",path:[],notes:"More space for the orchard"})
  const rejected=status()
  expect(rejected.state).toBe("needs_options")
  expect(cli("verify",rejected.version).exitCode).toBe(1)
  await submit({revision,version:rejected.version,mode:"delegate",path:[]})
  const delegated=status()
  expect(delegated.state).toBe("delegated")
  expect(cli("verify",delegated.version).exitCode).toBe(0)
  appendFileSync(join(job,"pool.jpg")," ")
  expect(status().state).toBe("stale")
  expect(status().decision).toBeNull()
  expect(cli("verify",delegated.version).exitCode).toBe(1)
  expect((await submit({revision,version:delegated.version})).status).toBe(409)
})
test("previews cannot point outside the board",()=>{
  const board=join(job,"board.json")
  const data=JSON.parse(readFileSync(board,"utf8"))
  writeFileSync(join(root,"private.jpg"),"private")
  symlinkSync(join(root,"private.jpg"),join(job,"outside.jpg"))
  for(const file of ["../private.jpg","outside.jpg"]){
    data.options[0].desktop=file
    writeFileSync(board,JSON.stringify(data))
    expect(()=>load(job)).toThrow()
  }
})
