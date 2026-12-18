import {chromiumPath,serializeImages} from "./browser"
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Page } from "playwright";

type Prepare = (page: Page) => Promise<void>;

export async function controls(input: string, selector: string, output: string, prepare?: Prepare) {
  const url = /^[a-z]+:/i.test(input) ? new URL(input) : pathToFileURL(resolve(input));
  if (!["https:", "http:", "file:"].includes(url.protocol)) throw Error("Use a website or file URL");
  const { chromium, webkit } = await import("playwright");
  const dir = resolve(output);
  await mkdir(dir);
  const rows = [];
  for (const engine of [webkit, chromium]) {
    const path = engine === webkit ? process.env.WEBKIT_EXECUTABLE : chromiumPath;
    const browser = await engine.launch({executablePath:path});
    try {
      for (const [width,height] of [[320,568],[390,844]]) {
        const name = engine.name()+width;
        const page: Page = await browser.newPage({
          viewport:{width,height}, hasTouch:true, isMobile:true,
          locale:width === 320 ? "es-ES" : "en-GB",
          reducedMotion:width === 320 ? "reduce" : "no-preference",
        });
        page.setDefaultTimeout(8000);
        const errors: string[] = [];
        const row: Record<string,unknown> = {name,errors};
        page.on("pageerror", e => errors.push(e.message));
        try {
          await serializeImages(page)
          const res = await page.goto(url.href,{waitUntil:"load",timeout:20000});
          if ((res?.status() ?? 200) >= 400) throw Error("Page returned " + res?.status());
          if (prepare) await prepare(page);
          await page.evaluate(() => document.fonts.ready);
          const target=page.locator(selector);
          await target.waitFor({state:"visible"});
          await target.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
          await page.waitForTimeout(380);
          const found = await target.evaluate(el=>{
            const parent = el.closest("form,dialog,fieldset") || el.parentElement || el;
            const fields = new Set([el,...parent.querySelectorAll("input,select,textarea,button,[role=combobox]")]);
            return [...fields].filter(node=>node.getBoundingClientRect().width>0).map(node=>{
              const r=node.getBoundingClientRect(), s=getComputedStyle(node);
              const flags:string[]=[];
              const type=node.getAttribute("type") || "";
              const editable = node.matches("select,textarea,input") && !["radio","checkbox","range","submit","button","color"].includes(type);
              if (r.x < -1 || r.right>innerWidth+1) flags.push("outside viewport");
              if (node.scrollWidth>node.clientWidth+2 && !node.matches("textarea")) flags.push("content wider than field");
              if (editable && parseFloat(s.fontSize)<16) flags.push("small editable text");
              if ((editable || node===el) && (r.height<43.5 || r.width<43.5)) flags.push("small target");
              if (type==="date" && r.width<160) flags.push("check localized date width");
              return {tag:node.tagName,id:node.id,type,width:r.width,height:r.height,font:s.fontSize,flags};
            });
          });
          row.fields=found;
          row.review=found.filter(e=>e.flags.length);
          await page.screenshot({path:resolve(dir,name+".png")});
        } catch(e) {
          errors.push(String(e));
        } finally {
          rows.push(row);
          console.log(name, errors.length ? errors : row.review);
          if(errors.length) process.exitCode=1;
          await page.close();
        }
      }
    } finally { await browser.close(); }
  }
  await Bun.write(resolve(dir,"controls.json"),JSON.stringify(rows,null,2));
  return rows;
}

if(import.meta.main){
  const [input,selector,output]=Bun.argv.slice(2);
  if(!input || !selector || !output) throw Error("Usage: bun controls.ts <url or HTML path> <unique selector> <new directory>");
  await controls(input,selector,output);
}
