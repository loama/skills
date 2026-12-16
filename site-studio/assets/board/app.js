"use strict"
const $ = selector => document.querySelector(selector)
const icon = (id) => {
  const d = {
    right:"M4 12h16m-7-7 7 7-7 7",back:"M20 12H4m7-7-7 7 7 7",next:"m9 6 6 6-6 6",
    phone:"M7 2.5h10q1 0 1 1v17q0 1-1 1H7q-1 0-1-1v-17q0-1 1-1ZM11 18.5h2",
    desktop:"M3 4h18q1 0 1 1v11q0 1-1 1H3q-1 0-1-1V5q0-1 1-1ZM12 17v4m-5 0h10",
    expand:"M14 4h6v6m0-6-6 6m-4 4-6 6m6 0H4v-6",close:"M6 6l12 12M6 18 18 6",
    check:"m4 12 5 5L20 6",external:"M5 19 19 5M6 5h13v13",
    save:"M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4", edit:"m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20H4zM14 6l4 4",
    plus:"M12 4v16M4 12h16",minus:"M4 12h16",
    delegate:"m4 12 8-8 8 8-8 8Z M8 12h8m-4-4v8",revise:"M4 13h8q3 0 4-4l1-4m-3 3 3-3 3 3M4 13h8q3 0 4 3l1 3m-3-3 3 3 3-3"
  }[id]
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg")
  svg.setAttribute("viewBox","0 0 24 24")
  svg.setAttribute("aria-hidden","true")
  const path=document.createElementNS(svg.namespaceURI,"path")
  path.setAttribute("d",d)
  svg.append(path)
  return svg
}
function el(tag,cls,...kids) {
  const e=document.createElement(tag)
  if(cls) e.className=cls
  e.append(...kids)
  return e
}
function button(cls,label,act,glyph,after=false) {
  const b=el("button",cls,label)
  b.type="button"
  if(glyph) b[after?"append":"prepend"](icon(glyph))
  b.onclick=act
  return b
}
function tool(label,act,glyph) {
  const b=button("tool","",act,glyph)
  b.setAttribute("aria-label",label)
  b.title=label
  return b
}
const screen=$("#screen"), bar=$("#bar"), problem=$("#error"), modal=$("dialog"), viewport=$("#scroll")
let project,revision,version,step=0,mode="select",path=[],phone=matchMedia("(max-width:740px)").matches,notes="",reference="",finished=false,saved,saving=false
function fail(message) {problem.textContent=message}
let jobKey=""
function draftKey(){return "direction:"+jobKey+":"+revision}
function remember(){
  try{localStorage.setItem(draftKey(),JSON.stringify({step,mode,path,phone,notes,reference,version}))}catch{}
}
function questions(){
  const qs=[project]
  if(mode==="select"){
    for(const id of path){
      const o=qs.at(-1).options.find(x=>x.id===id)
      if(!o)break
      if(o.followup)qs.push(o.followup)
    }
  }
  return qs
}
function selections() {return questions().map((q,i)=>q.options.find(x=>x.id===path[i])).filter(Boolean)}
function picture(o,mobile=false) {
  const img=el("img")
  img.alt=o.title+" · "+(mobile&&o.phone?"Phone":"Desktop")
  img.src="/preview/"+(mobile&&o.phone?o.phone:o.desktop)+"?v="+revision
  img.onerror=()=>fail("A preview could not load. Reload the page to try again.")
  return img
}
function toggle(active,onchange) {
  const group=el("div","devices")
  group.setAttribute("role","group")
  group.setAttribute("aria-label","Preview size")
  for(const [id,title,isSmall] of [["desktop","Desktop",false],["phone","Phone",true]]) {
    const b=button("",title,()=>onchange(isSmall),id)
    b.setAttribute("aria-pressed",String(active===isSmall))
    group.append(b)
  }
  return group
}
function zoom(o,opener) {
  let small=phone&&!!o.phone, large=false
  const tools=$("#tools")
  function draw(){
    const title=el("strong","",o.title)
    const close=tool("Close preview",()=>modal.close(),"close")
    const enlarge=tool(large?"Fit to screen":"Enlarge",()=>{large=!large;draw();$("#size").focus()},large?"minus":"plus")
    enlarge.id="size"
    const controls=el("div","row",enlarge,close)
    tools.replaceChildren(title)
    if(o.phone)tools.append(toggle(small,value=>{small=value;large=false;draw();tools.querySelector('[aria-pressed="true"]').focus()}))
    tools.append(controls)
    viewport.className=(small?"portrait":"")+(large?" zoom":"")
    viewport.replaceChildren(picture(o,small))
    viewport.scrollTo(0,0)
  }
  draw()
  modal.onclose=()=>{
    viewport.replaceChildren()
    opener.focus({preventScroll:true})
  }
  modal.showModal()
  viewport.focus()
}
function trail(qs) {
  const trail=$("#trail")
  trail.replaceChildren()
  const labels=["Direction"]
  if(project.options.some(o=>o.followup) && (step===0||qs.length>1))labels.push("Focus")
  labels.push("Brief")
  const active=finished ? labels.length : step===qs.length ? labels.length-1 : Math.min(1,step)
  labels.forEach((s,i)=>{
    const done=i<active
    const node=el("span",done?"done":i===active?"now":"",el("b","",done?icon("check"):String(i+1)),s)
    if(i===active)node.setAttribute("aria-current","step")
    trail.append(node)
  })
}
function go(next) {
  if(saving)return
  step=next
  finished=false
  remember()
  render()
}
function heading(title,help){
  const h=el("h1","",title)
  h.tabIndex=-1
  const box=el("div","intro",h)
  if(help)box.append(el("p","",help))
  return box
}
function back() {return button("link back","Back",()=>go(step-1),"back")}
function preview(o,index) {
  const key=String.fromCharCode(index+65)
  const pick=button("pick","",()=>select(o.id))
  pick.setAttribute("aria-keyshortcuts",key)
  const image=picture(o,phone)
  image.alt=""
  const frame=el("span","frame",image)
  const check=el("span","radio",icon("check"))
  const title=el("span","title",el("span","key",key),document.createTextNode(" "+o.title))
  const copy=el("span","copy",title,el("span","caption",o.description))
  pick.append(frame,el("span","detail",copy,check))
  const inspect=tool("Preview "+o.title,e=>zoom(o,e.currentTarget),"expand")
  const box=el("article","option",pick,inspect)
  if(o.source) {
    const a=el("a","source","View reference",icon("external"))
    a.href=o.source
    a.target="_blank"
    a.rel="noopener noreferrer"
    box.append(a)
  }
  return box
}
function select(id) {
  if(path[step]!==id)path=[...path.slice(0,step),id]
  mode="select"
  remember()
  sync()
}
document.addEventListener("keydown",event=>{
  if(event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey || modal.open || finished || saving)return
  const index=["a","b","c"].indexOf(event.key.toLowerCase())
  const option=screen.querySelectorAll(".pick")[index]
  if(option && !event.target.matches("input,textarea,[contenteditable]")){
    option.focus()
    option.click()
  }
})
function sync() {
  const list=questions()[step].options
  screen.querySelectorAll(".pick").forEach((b,i)=>b.setAttribute("aria-pressed",String(list[i].id===path[step])))
  const next=bar.querySelector(".primary")
  next.disabled=!path[step]
  next.classList.toggle("ready",!next.disabled)
}
function alternate(action) {
  mode=action
  path=[]
  go(1)
}
function compare(q) {
  const intro=heading(q.question,q.help)
  if(step)intro.prepend(el("p","kicker",selections().slice(0,step).map(o=>o.title).join("  /  ")))
  const head=el("div","heading",intro)
  const grid=el("div","options"+(step?" focus":"")+(q.options.length===3?" triple":""))
  const hasPhone=!!q.options[0].phone
  const drawOptions=()=>{
    grid.classList.toggle("mobileView",phone&&hasPhone)
    grid.replaceChildren(...q.options.map(preview))
    sync()
  }
  if(hasPhone){
    const group=toggle(phone,val=>{
      if(phone===val)return
      phone=val
      remember()
      group.querySelectorAll("button").forEach((b,i)=>b.setAttribute("aria-pressed",String(phone===!!i)))
      drawOptions()
    })
    head.append(group)
  }
  const actions=el("div","choices")
  if(step)actions.append(back())
  else actions.append(button("link","Neither fits",()=>alternate("revise"),"revise"),button("link","Choose for me",()=>alternate("delegate"),"delegate"))
  const next=button("primary","Continue",()=>go(step+1),"right",true)
  bar.append(actions,next)
  screen.append(head,grid)
  drawOptions()
}
function details() {
  const box=el("aside","summary")
  if(mode==="select") {
    const options=selections()
    const img=button("thumb","",e=>zoom(options[0],e.currentTarget))
    img.setAttribute("aria-label","Preview "+options[0].title)
    img.append(picture(options[0]),icon("expand"))
    box.append(img)
    options.forEach((o,i)=>{
      const row=el("div","summaryRow",el("div","",el("span","tag",i?"Focus":"Direction"),el("strong","",o.title)))
      if(!finished)row.append(tool("Change "+o.title,()=>go(i),"edit"))
      box.append(row)
    })
  } else {
    box.append(el("div","special",icon(mode),el("strong","",mode==="revise"?"Explore a new direction":"Studio’s choice"),el("p","",mode==="revise"?"Describe what you’d like to see in the next pair of previews.":"The studio can choose a direction based on your goals and the notes you leave here.")))
  }
  box.append(el("p","scope",project.scope))
  return box
}
function brief() {
  const revise=mode==="revise"
  const title=finished?(revise?"Feedback saved.":"Brief saved."):revise?"What’s missing?":"Any finishing notes?"
  const help=finished?"Your "+(revise?"feedback":"direction")+" is ready for the studio. You can still change it here.":revise?"Add a note or share an example so the next round feels closer.":"Tell us what to keep, change or avoid. You can leave both fields blank."
  const content=el("div","form",heading(title,help))
  const panel=el("div","review",details(),content)
  screen.append(panel)
  if(finished) {
    const output=el("div","output")
    if(notes)output.append(el("span","tag","Your notes"),el("p","",notes))
    if(reference)output.append(el("span","tag","Your reference"),el("p","",reference))
    content.append(output)
    const download=el("a","primary","Download brief",icon("save"))
    download.download="direction.json"
    download.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,2)],{type:"application/json"}))
    bar.append(button("link","Edit answers",()=>go(0),"edit"),download)
    return
  }
  const memo=el("textarea")
  memo.rows=4
  memo.maxLength=3000
  memo.value=notes
  memo.placeholder=revise?"What would make it feel right?":"Keep the type. Slow down the opening. Give the images more room."
  memo.oninput=()=>{notes=memo.value;remember();fail("")}
  const link=el("input")
  link.type="url"
  link.inputMode="url"
  link.maxLength=2048
  link.value=reference
  link.placeholder="https://"
  link.oninput=()=>{reference=link.value;remember();fail("")}
  content.append(el("label","","Notes",memo),el("label","","Reference link",link))
  const submit=button("primary",revise?"Save feedback":"Finish",async()=>{
    if(saving)return
    if(revise&&!notes.trim()&&!reference.trim()){memo.focus();fail("Add a note or a reference link.");return}
    if(reference.trim()&&!/^https?:\/\//i.test(reference.trim())){link.focus();fail("Include https:// at the start of the link.");return}
    if(!link.reportValidity())return
    saving=true
    for(const target of document.querySelectorAll("#screen button,#bar button,input,textarea"))target.disabled=true
    submit.textContent="Saving…"
    try {
      const result=await fetch("/finish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({revision,version,mode,path,notes,reference})})
      const data=await result.json()
      if(!result.ok)throw Error(data.error||"Could not save your brief.")
      saved=data.decision
      version=data.version
      notes=saved.notes
      reference=saved.reference
      finished=true
      try{localStorage.removeItem(draftKey())}catch{}
      render()
    }catch(e){
      for(const target of document.querySelectorAll("#screen button,#bar button,input,textarea"))target.disabled=false
      submit.replaceChildren(revise?"Save feedback":"Finish",icon("check"))
      fail(e.message)
    }finally{saving=false}
  },"check",true)
  bar.append(back(),submit)
}
function render(first=false) {
  const link=bar.querySelector("[download]")
  if(link)URL.revokeObjectURL(link.href)
  const qs=questions()
  trail(qs)
  fail("")
  screen.replaceChildren()
  bar.replaceChildren()
  if(step<qs.length) compare(qs[step])
  else brief()
  if(!first){
    window.scrollTo(0,0)
    screen.querySelector("h1").focus({preventScroll:true})
  }
}
async function start(){
  const result=await fetch("/board")
  const data=await result.json()
  if(!result.ok)throw Error(data.error)
  ;({board:project,revision,version,decision:saved}=data)
  jobKey=data.jobKey||""
  document.title=project.project+" · Site Studio"
  $("#project").textContent=project.project
  if(saved){
    ;({mode,path,notes,reference}=saved)
    step=questions().length
    finished=true
  }
  let draft
  try{draft=JSON.parse(localStorage.getItem(draftKey()))}catch{}
  if(draft && draft.version===version && Array.isArray(draft.path) && Number.isInteger(draft.step)) {
    ;({mode,path,step,notes,reference,phone}=draft)
    if(step>questions().length || step<0 || (mode==="select" && step>selections().length))step=0
    finished=false
  }
  render(true)
}
start().catch(e=>fail(e.message))
