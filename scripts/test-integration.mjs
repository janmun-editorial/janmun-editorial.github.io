import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
const script=read("scripts/build-pages.mjs");
const build=new Function(script.slice(script.indexOf("function buildPages("),script.indexOf("\nconst root="))+"\nreturn buildPages;")();
function integration(build,html,main,news,files){
  const assert=(v,m)=>{if(!v)throw Error(m);};
  const count=(s,r)=>(s.match(r)||[]).length;
  const docs=JSON.parse(main.match(/const articles\s*=\s*(\[[\s\S]*?\])\s*;/)[1]);
  const pages=Object.entries(files).filter(([p])=>p.endsWith(".html"));
  const checks={
    deterministic:JSON.stringify(files)===JSON.stringify(build(files["index.html"],main,news)),
    seasonSlots:count(files["season-001/index.html"],/<li class="season-item">/g)===9,
    privateRoutes:["saved","submission"].every(id=>!files[id+"/index.html"].includes("js/analytics.js")),
    publicRoutes:pages.filter(([p])=>!["saved/index.html","submission/index.html"].includes(p)).every(([p,s])=>s.includes("js/analytics.js")),
    draftGuard:pages.every(([p,s])=>s.includes('id="draft-fields" disabled')),
    readingControls:docs.every(a=>files[a.id+"/index.html"].includes('data-reader-progress="'+a.id+'"')),
    dock:pages.every(([p,s])=>[...s.match(/<nav class="mobile-dock"[\s\S]*?<\/nav>/)[0].matchAll(/data-route-link="([^"]+)"/g)].map(m=>m[1]).join(",")==="home,season-001,archive,saved"),
    cache:pages.every(([p,s])=>s.includes("main.js?v=1.1.8")&&s.includes("style.css?v=1.0.9")&&(!s.includes("js/analytics.js")||s.includes("analytics.js?v=1.0.1"))),
    sitemapPrivate:!files["sitemap.xml"].includes("/saved/"),
  };
  for(const [k,v] of Object.entries(checks))assert(v,k);
  let rejects=0;
  for(const altered of [
    html.replace('id="draft-fields" disabled','id="draft-fields"'),
    html.replace('id="search-dialog"','id="main"'),
    html.replace('href="./season-001/" data-route-link="season-001"','href="./archive/" data-route-link="season-001"'),
    html.replace('data-note-save="midok"','data-note-save="missing"')
  ]){try{build(altered,main,news)}catch{rejects++;}}
  assert(rejects===4,"negative test failure");
  return {checks,rejects,pages:pages.length};
}
const html=read("index.html"),main=read("js/main.js"),news=read("js/news-data.js");
const files=build(html,main,news);
const result=integration(build,html,main,news,files);
for(const [p,s] of Object.entries(files))if(read(p)!==s)throw Error("Outdated "+p);
console.log(JSON.stringify(result,null,2));
