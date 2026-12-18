import {chromiumPath,serializeImages} from "./browser"
import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const [input, triggerSelector, valueSelector, label, expected] = Bun.argv.slice(2);
if (!input || !triggerSelector || !valueSelector || !label || expected === undefined) {
  throw Error("Usage: bun menu.ts <file or local URL> <trigger> <value field> <option name> <expected value>");
}
const url = /^[a-z]+:/i.test(input) ? new URL(input) : pathToFileURL(resolve(input));
if (url.protocol !== "file:" && !(/^https?:$/.test(url.protocol) && ["localhost","127.0.0.1","[::1]"].includes(url.hostname))) {
  throw Error("Use a local test fixture.");
}
const {chromium, webkit} = await import("playwright");
for (const engine of [chromium, webkit]) {
  const executablePath = engine === webkit ? process.env.WEBKIT_EXECUTABLE : chromiumPath;
  const browser = await engine.launch({executablePath});
  try {
    for (const width of [320,390]) {
      const p = await browser.newPage({
        viewport:{width,height:width===320 ? 568 : 844},
        locale:width===320 ? "es-ES" : "en-GB",
        isMobile:true,hasTouch:true,reducedMotion:width===320 ? "reduce" : "no-preference"
      });
      p.setDefaultTimeout(4500);
      try {
        await serializeImages(p)
        await p.goto(url.href);
        await p.evaluate(()=>document.fonts.ready);
        const trigger = p.locator(triggerSelector);
        const value = p.locator(valueSelector);
        const before = await value.inputValue();
        assert.notEqual(before,expected,"Choose a different option for the test");
        await trigger.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
        const expanded = (yes:boolean)=>p.waitForFunction(
          ([sel,state])=>document.querySelector(sel)?.getAttribute("aria-expanded")===state,
          [triggerSelector,String(yes)],{timeout:1400});
        await trigger.tap();
        await expanded(true);
        const menu = p.getByRole("listbox").filter({visible:true});
        await menu.waitFor();
        const fits = await menu.evaluate(el=>{
          const r=el.getBoundingClientRect();
          return r.left>=-1 && r.top>=-1 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1;
        });
        assert(fits,"Listbox extends outside the viewport");
        const currentOption=()=>menu.evaluate(box=>{
          const focused=document.activeElement
          const id=focused?.getAttribute("aria-activedescendant") || box.getAttribute("aria-activedescendant")
          const active=id?document.getElementById(id):focused?.closest('[role=option]')
          return Array.from(box.querySelectorAll('[role=option]')).findIndex(opt=>opt===active)
        })
        const previous=await currentOption()
        await p.keyboard.press("ArrowDown");
        await p.waitForFunction(([idx])=>{
          const box=Array.from(document.querySelectorAll('[role=listbox]')).find(el=>el.getClientRects().length)
          const focused=document.activeElement
          const id=focused?.getAttribute("aria-activedescendant")||box?.getAttribute("aria-activedescendant")
          const active=id?document.getElementById(id):focused?.closest('[role=option]')
          if(!box||!active||active.getAttribute('aria-disabled')==='true')return false
          const next=Array.from(box.querySelectorAll('[role=option]')).indexOf(active)
          return next>=0&&next!==idx
        },[previous],{timeout:1400});
        await p.keyboard.press("Escape");
        await expanded(false);
        assert.equal(await value.inputValue(),before,"Cancel changed the submitted value");
        assert(await trigger.evaluate(el=>el===document.activeElement),"Focus was lost on cancel");
        await trigger.tap();
        await expanded(true);
        await menu.getByRole("option",{name:label,exact:true}).tap();
        await expanded(false);
        await p.waitForFunction(([sel,v])=>(document.querySelector(sel) as HTMLInputElement)?.value===v,[valueSelector,expected]);
        assert.equal(await value.inputValue(),expected);
        const field=await value.evaluate((e:HTMLInputElement)=>{
          if(!e.form||!e.name)return null
          return {id:e.form.id,name:e.name,values:new FormData(e.form).getAll(e.name)}
        })
        if(field)assert.deepEqual(field.values,[expected],"Form carries a missing, duplicate or wrong value")
        console.log(engine.name(),width,"ArrowDown, Escape, focus and touch value checked",field?["Form data checked",field.id,field.name]:"No named form binding. Verify the request separately.");
      } catch(error) {
        console.error(engine.name(),width,String(error));
        process.exitCode=1;
      } finally { await p.close(); }
    }
  } finally { await browser.close(); }
}
