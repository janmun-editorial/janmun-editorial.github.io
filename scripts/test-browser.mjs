import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile, readdir} from "node:fs/promises";
import {resolve, extname, sep} from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "playwright";

const root=fileURLToPath(new URL("../",import.meta.url));
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".xml":"application/xml",".txt":"text/plain; charset=utf-8"};
const server=createServer(async(req,res)=>{
  try{
    if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405).end();return;}
    let path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    if(path.endsWith("/"))path+="index.html";
    const target=resolve(root,"."+path);
    if(!target.startsWith(resolve(root)+sep)){res.writeHead(403).end();return;}
    const bytes=await readFile(target);
    res.writeHead(200,{"Content-Type":mime[extname(target)]||"application/octet-stream"});
    res.end(req.method==="HEAD"?undefined:bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise((ok,fail)=>{server.once("error",fail);server.listen(0,"127.0.0.1",ok);});
const origin="http://127.0.0.1:"+server.address().port;
let browser;
const routes=["/","/about/","/editorial/","/ethics/","/members/","/books/","/submission/","/archive/","/news/","/saved/","/normal-usage/","/midok/","/season-001/","/news/founding/","/news/first-content/","/news/website/","/news/members-preview/","/news/submission-preview/","/news/first-anthology/"];
const errors=[];
const check=async(page,path)=>{
  const response=await page.goto(origin+path);
  assert.equal(response.status(),200,path);
  await page.waitForFunction(()=>document.querySelector("#draft-fields")?.disabled===false);
  const active=await page.locator(".view:not([hidden])").evaluateAll(els=>els.map(el=>el.id));
  const route=path==="/"?"home":path.startsWith("/news/")?"news":path.slice(1,-1);
  assert.deepEqual(active,["page-"+route],path);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute("href"),"https://janmun-editorial.github.io"+path,path);
  assert(await page.locator(".view:not([hidden]) h1").first().isVisible(),path+" title");
};
try{
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  // Test only the site under test. Do not send synthetic traffic to analytics or SNS.
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("response",r=>{if(r.url().startsWith(origin)&&r.status()>=400&&!r.url().endsWith("/favicon.ico"))errors.push(r.status()+" "+r.url());});
  for(const path of routes)await check(page,path);
  console.log("Direct routes: "+routes.length+" passed");
  for(const width of [320,360,390,430,768,1100]){
    await page.setViewportSize({width,height:800});
    for(const path of ["/","/season-001/","/archive/","/about/","/submission/","/news/"]){
      await check(page,path);
      await page.evaluate(()=>document.fonts.ready);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
      assert(overflow<=2,path+" horizontal overflow "+overflow+" at "+width);
    }
    if(width<=800){
      await check(page,"/");
      await page.locator("#mobile").click();
      assert.equal(await page.locator("#mobile").getAttribute("aria-expanded"),"true");
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("#mobile").getAttribute("aria-expanded"),"false");
      assert.equal(await page.evaluate(()=>document.activeElement.id),"mobile");
      await page.locator('.mobile-dock [data-route-link="season-001"]').click();
      await page.waitForURL("**/season-001/");
      assert.equal(await page.locator("#page-season-001 .season-item").count(),9);
    }
  }
  await page.setViewportSize({width:844,height:390});
  await check(page,"/season-001/");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)<=2,"landscape overflow");
  await page.setViewportSize({width:390,height:844});
  await check(page,"/about/");
  const article=page.locator("#page-about");
  const before=await article.locator(".prose").evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
  await article.locator('[data-size="1"]').click();
  assert.equal(await article.locator(".prose").evaluate(e=>parseFloat(getComputedStyle(e).fontSize)),before+1);
  await article.locator("[data-reader-spacing]").click();
  assert.equal(await page.locator("html").getAttribute("data-reader-spacing"),"wide");
  await article.locator("[data-focus]").click();
  assert(await page.locator("body").evaluate(el=>el.classList.contains("focus-mode")));
  await page.locator("#focus-exit").click();
  assert(!(await page.locator("body").evaluate(el=>el.classList.contains("focus-mode"))));
  await article.locator('[data-save="about"]').click();
  await article.locator('[data-read="about"]').click();
  await article.locator('[data-collect="about"]').click();
  await page.locator("#quote-options button").first().click();
  await article.locator('[data-note-open="about"]').click();
  await article.locator('[data-note-text="about"]').fill("CI synthetic note");
  await article.locator('[data-note-save="about"]').click();
  await check(page,"/saved/");
  assert.equal(await page.locator("#save-count").textContent(),"1");
  assert.equal(await page.locator("#quote-count").textContent(),"1");
  assert.equal(await page.locator("#note-count").textContent(),"1");
  assert.equal(await page.locator("#finished-count").textContent(),"1");
  await page.locator('[data-library-tab="notes"]').click();
  assert((await page.locator("#note-list").textContent()).includes("CI synthetic note"));
  await page.locator('#note-list [data-note-edit="about"]').click();
  await page.waitForURL("**/about/#note");
  await page.locator('[data-note-text="about"]').waitFor({state:"visible"});
  assert.equal(await page.locator('[data-note-text="about"]').inputValue(),"CI synthetic note");
  await check(page,"/archive/?category=project".split("?")[0]);
  await page.goto(origin+"/archive/?category=project");
  await page.waitForFunction(()=>document.querySelector('[data-archive-category="project"]').getAttribute("aria-pressed")==="true");
  assert.equal(await page.locator("#archive-list .archive-row").count(),2);
  await page.locator("#search-open").click();
  await page.locator("#search-query").fill("미독");
  assert((await page.locator("#search-results").textContent()).includes("미독"));
  await page.locator("#search-close").click();
  await check(page,"/submission/");
  await page.locator('#draft-form [name="name"]').fill("CI");
  await page.locator('#draft-form [name="title"]').fill("Synthetic title");
  const [download]=await Promise.all([page.waitForEvent("download"),page.locator('#draft-form button[type="submit"]').click()]);
  assert.equal(download.suggestedFilename(),"janmun-submission-draft.txt");
  assert.equal(new URL(page.url()).pathname,"/submission/");
  const nojs=await browser.newContext({javaScriptEnabled:false});
  await nojs.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const np=await nojs.newPage();
  await np.goto(origin+"/submission/");
  assert(await np.locator('#draft-form [name="name"]').isDisabled());
  await nojs.close();
  assert.deepEqual(errors,[],"browser errors");
  console.log("Responsive layout, navigation, library, reader, search and draft checks passed.");
  await context.close();
}finally{
  await browser?.close();
  await new Promise(ok=>server.close(ok));
}
