// Build JANMUN public pages from the approved catalogue, index.html and notices.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {dirname} from "node:path";
import vm from "node:vm";

function buildPages(source,articles,news,assets){
 const base="https://janmun-editorial.github.io/";
 const meta={home:["잔문 殘文 | 독립 문학 편집실","문학의 바깥을 읽는다. 읽히지 않던 문학을, 오래 남을 책으로. 독립 문학 편집실 잔문."],about:["설립의 말 | 잔문 殘文","창작 방식과 이력보다 작품을 대하는 태도를 중요하게 생각하는 잔문의 창립 철학."],editorial:["편집 철학 | 잔문 殘文","무엇을 남길 것인가. 소설의 문장, 인물, 구조와 작가의 고유한 시선을 존중하는 편집 철학."],ethics:["창작 윤리 | 잔문 殘文","AI 활용 여부와 관계없이 창작 과정의 정직함, 타인의 권리와 최종 원고에 대한 책임을 중요하게 생각한다."],members:["잔문 동인 | 온라인 문학 창작 공동체","원고 합평, 작품 연구와 문학 토론을 함께하는 잔문 동인. 첫 정기 모집 준비 중."],books:["잔문 총서 | 소설집 출간 프로젝트","잔문총서 001 및 종이책 출판 운영 기준. 출간 준비 중."],submission:["투고 안내 | 잔문 殘文","총서·문예지·SNS 투고 기준, AI 활용과 권리 안내. 현재 외부 원고 접수 전."],archive:["문학 아카이브 | 잔문 殘文","창립 문서, 문예지, 작가 기록, 편집 기록, 문학 비평과 출간 기록을 모으는 문학 아카이브."],news:["소식·공식 공지 | 잔문 殘文","잔문의 창립 준비, 동인 및 원고 모집, 출간, 행사와 운영에 관한 공식 안내."],saved:["나의 서재 | 잔문 殘文","브라우저에 저장된 읽기 목록, 문장 수집과 독서 메모를 확인하는 개인 공간."]};
 const labels={notice:"공지",content:"콘텐츠",members:"동인 모집",submission:"원고 모집",publication:"출간",events:"행사",operations:"운영"};
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const path=id=>id==="home"?"":id==="journal"?"archive/?category=journal":id+"/";
 const link=(id,cls,text)=>`<a class="${cls}" href="./${path(id)}" data-route-link="${id}">${text}</a>`;
 const idPattern=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 for(const list of [articles,news]){
   const ids=list.map(x=>x.id);if(new Set(ids).size!==ids.length||ids.some(id=>!idPattern.test(id)))throw Error("Invalid or duplicate id");
 }
 const published=articles.filter(a=>a.category==="project");
 for(const a of published){if(!a.label||!a.seoDescription||!a.archivedOn||!a.noticeId||!news.some(n=>n.id===a.noticeId))throw Error("Incomplete published catalogue entry: "+a.id);meta[a.id]=[a.title+" | 잔문 殘文",a.seoDescription];}
 const routes=[...Object.keys(meta),...news.map(n=>"news/"+n.id)];
 const valid=new Set([...routes,"journal"]);
 let master=source.replace(/ data-site-root="[^"]*"| data-start-route="[^"]*"/g,"");
 // In source only home is a live view; all other views are inert templates.
 const homePattern=/^      <section class="view shell" id="page-home"(?: hidden)?>[\s\S]*?^      <\/section>/m;
 if(!homePattern.test(master))throw Error("Home view missing");
 master=master.replace(homePattern,full=>`<template data-janmun-view="home">${full}</template>`);
 const ids=[...master.matchAll(/<template data-janmun-view="([^"]+)">/g)].map(m=>m[1]);
 if(new Set(ids).size!==ids.length||ids.length!==Object.keys(meta).length||Object.keys(meta).some(id=>!ids.includes(id)))throw Error("Catalogue and views are inconsistent: "+ids.join(","));
 const fill=(name,content)=>{
  const begin=`<!-- STATIC ${name} BEGIN -->`,end=`<!-- STATIC ${name} END -->`;
  const re=new RegExp(begin+"[\\s\\S]*?"+end);
  if(!re.test(master))throw Error("Missing static section: "+name);
  master=master.replace(re,()=>begin+content+end);
 };
 const rows=articles.map(a=>`<div class="archive-row"><span class="eyebrow">${esc(a.n)}</span><a href="./${path(a.id)}" data-route-link="${a.id}"><span class="archive-record-meta">${esc(a.type)} · ${esc(a.author)} · 등록 ${esc(a.archivedOn)}</span><h3>${esc(a.title)}</h3><p>${esc(a.id==="normal-usage"?(a.cardSub||a.sub):a.sub)}</p></a></div>`).join("");
 const pins=news.filter(n=>n.pinned).map(n=>`<div class="notice-pin"><span class="eyebrow">중요 공지</span>${link("news/"+n.id,"notice-pin-title",esc(n.title))}<p>${esc(n.body[0])}</p><span class="notice-date">${esc(n.date)}</span></div>`).join("");
 const list=news.filter(n=>!n.pinned).sort((a,b)=>b.date.localeCompare(a.date)).map(n=>`<div class="notice-row"><span class="notice-category">${esc(labels[n.category]||n.category)}</span>${link("news/"+n.id,"notice-row-title",esc(n.title))}<span class="notice-state">${esc(n.status)}</span><time class="notice-date" datetime="${esc(n.date)}">${esc(n.date)}</time></div>`).join("");
 fill("archive-list",rows);fill("news-pinned",pins);fill("news-list",list);
 const recent=[...published].sort((a,b)=>b.archivedOn.localeCompare(a.archivedOn)).slice(0,3);
 const cards=recent.map(a=>`<a href="./${path(a.id)}" data-route-link="${a.id}" class="jm-volume"><div class="jm-label"><span>${esc(a.label)}</span><time datetime="${esc(a.archivedOn)}">${esc(a.archivedOn.slice(5).replace("-","."))}</time></div><h3>${a.id==="midok"?"미독<span>未讀</span>":esc(a.title)}</h3><p>${esc(a.cardSub||a.sub)}</p><div class="jm-by"><span>${esc(a.author)}</span><span>읽기　↗</span></div></a>`).join("");
 if(!/<div class="jm-volumes">[\s\S]*?<\/section>/.test(master))throw Error("Recent shelf missing");
 master=master.replace(/<div class="jm-volumes">[\s\S]*?<\/section>/,()=>'<div class="jm-volumes">'+cards+'</div></section>');
 const latest=recent[0];
 if(latest)master=master.replace(/<div class="home-notice">[\s\S]*?<\/div>/,()=>`<div class="home-notice"><span class="eyebrow">편집실 소식</span><a href="./news/${latest.noticeId}/" data-route-link="news/${latest.noticeId}">${Number(latest.archivedOn.slice(5,7))}월 ${Number(latest.archivedOn.slice(8))}일, 〈${esc(latest.title)}〉을 공개했습니다. <span aria-hidden="true">→</span></a></div>`);
 // Content-based versioning for changed CSS and JS. Identical source yields identical pages.
 function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16).padStart(8,"0");}
 const seen=new Set();
 master=master.replace(/((?:href|src)="\.\/)([^"?]+)(?:\?v=[^"]*)?"/g,(match,prefix,path)=>{if(!Object.hasOwn(assets,path))return match;seen.add(path);return prefix+path+"?v="+hash(assets[path])+'"';});
 for(const asset of Object.keys(assets))if(!seen.has(asset))throw Error("Missing asset tag: "+asset);
 const files={};
 for(const route of routes){
  const detail=route.startsWith("news/")?news.find(n=>"news/"+n.id===route):null,id=detail?"news":route,prefix=route==="home"?"./":detail?"../../":"../",url=base+path(route);
  const [title,desc]=detail?[detail.title+" | 잔문 殘文",detail.body[0].slice(0,155)]:meta[route];
  const article=published.find(a=>a.id===route);
  const graph=route==="home"?{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":base+"#organization","name":"잔문 殘文","alternateName":"JANMUN","url":base,"logo":base+"assets/janmun-mark.svg","description":"독립 문학 편집실"},{"@type":"WebSite","@id":base+"#website","name":"잔문 殘文","url":base,"inLanguage":"ko","publisher":{"@id":base+"#organization"}}]}:{"@context":"https://schema.org","@type":"WebPage","name":article?.title||title,"description":desc,"url":url,"inLanguage":"ko","isPartOf":{"@id":base+"#website"},...((detail||article)?{datePublished:detail?.date||article.archivedOn}:{})};
  const tags=["<!-- JANMUN SEO BEGIN -->",`<title>${esc(title)}</title>`,`<meta name="description" content="${esc(desc)}">`,`<link rel="canonical" href="${url}">`,`<meta name="robots" content="${route==="saved"?"noindex, follow":"index, follow"}">`,`<meta property="og:type" content="${detail?"article":"website"}">`,`<meta property="og:site_name" content="잔문 殘文">`,`<meta property="og:locale" content="ko_KR">`,`<meta property="og:title" content="${esc(title)}">`,`<meta property="og:description" content="${esc(desc)}">`,`<meta property="og:url" content="${url}">`,`<meta property="og:image" content="${base}assets/share.png">`,`<meta property="og:image:width" content="1200">`,`<meta property="og:image:height" content="630">`,`<meta property="og:image:alt" content="잔문 편집실 로고">`,`<meta name="twitter:card" content="summary_large_image">`,`<meta name="twitter:title" content="${esc(title)}">`,`<meta name="twitter:description" content="${esc(desc)}">`,`<meta name="twitter:image" content="${base}assets/share.png">`,...(detail?[`<meta property="article:published_time" content="${esc(detail.date)}">`]:[]),`<script type="application/ld+json">${JSON.stringify(graph).replace(/</g,"\\u003c")}</script>`,"<!-- JANMUN SEO END -->"];
  let page=master.replace('<html lang="ko" data-theme="light">',`<html lang="ko" data-theme="light" data-site-root="${prefix}" data-start-route="${route}">`).replace(/<!-- JANMUN SEO BEGIN -->[\s\S]*?<!-- JANMUN SEO END -->/,()=>tags.join("\n    "));
  let count=0;
  page=page.replace(/<template data-janmun-view="([^"]+)">([\s\S]*?)<\/template>/g,(full,key,body)=>{
   count++;let v=body.replace(/(id="page-[\w-]+")(?: hidden)?>/,(_,x)=>x+(key===id?"":" hidden")+">");
   if(detail&&key==="news"){
    const paragraphs=detail.body.map(p=>`<p>${esc(p)}</p>`).join("");
    const links=detail.links.map(l=>{
      if(/^https:\/\//.test(l.href))return `<a class="outline" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`;
      const target=l.href.replace(/^#/,"");if(!valid.has(target))throw Error("Unknown notice route: "+target);
      return link(target,"outline",esc(l.label)+" →");
    }).join("");
    v=v.replace('id="news-board">','id="news-board" hidden>').replace('<article id="news-detail" class="page-body notice-detail" hidden></article>',()=>`<article id="news-detail" class="page-body notice-detail">${link("news","textlink","← 소식 목록")}<header class="notice-detail-head"><span class="eyebrow">${esc(labels[detail.category]||detail.category)} · ${esc(detail.status)}</span><h2>${esc(detail.title)}</h2><p class="notice-date">게시 ${esc(detail.date)}${detail.updated?" · 수정 "+esc(detail.updated):""}</p></header><div class="notice-detail-copy">${paragraphs}</div><div class="actions">${links}</div></article>`);
   }
   return key===id?v.trimEnd():`<template data-janmun-view="${key}">${v}</template>`;
  });
  if(count!==ids.length)throw Error("View count mismatch for "+route);
  page=page.replace(/(href|src)="\.\/([^"]*)"/g,(_,attr,value)=>`${attr}="${prefix+value}"`);
  const outside=page.replace(/<template data-janmun-view="[^"]+">[\s\S]*?<\/template>/g,"");
  if((outside.match(/class="view shell(?: reading)?" id="page-[^"]+">/g)||[]).length!==1||!outside.includes('id="page-'+id+'"')||!page.includes(`data-start-route="${route}"`)||!page.includes(`rel="canonical" href="${url}"`)||(detail&&!outside.includes(esc(detail.title))))throw Error("Static validation failed "+route);
  files[route==="home"?"index.html":route+"/index.html"]=page;
 }
 // Validate all local page and route links before writing output.
 for(const [file,page] of Object.entries(files)){
  for(const m of page.matchAll(/data-route-link="([^"]+)"/g))if(!valid.has(m[1]))throw Error("Unknown route "+m[1]+" in "+file);
  for(const m of page.matchAll(/(?:href|src)="((?:\.\.\/|\.\/)[^"]*)"/g)){
   const raw=m[1].split(/[?#]/)[0], parts=file.split("/").slice(0,-1);
   for(const part of raw.split("/")){if(part==="..")parts.pop();else if(part!==""&&part!==".")parts.push(part);}
   const target=parts.length?parts.join("/")+"/":"";
   if(raw.endsWith("/")&&!Object.hasOwn(files,target+"index.html"))throw Error("Missing page "+target+" in "+file);
  }
 }
 const indexed=Object.keys(files).filter(f=>f!=="saved/index.html").map(f=>base+(f==="index.html"?"":f.replace(/index\.html$/,"")));
 files["sitemap.xml"]='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+indexed.map(u=>"  <url><loc>"+esc(u)+"</loc></url>").join("\n")+"\n</urlset>\n";
 return files;
}

const scope={window:{}};
const assets=Object.fromEntries(["css/style.css","js/articles-data.js","js/news-data.js","js/main.js"].map(p=>[p,readFileSync(p,"utf8")]));
vm.runInNewContext(assets["js/articles-data.js"],scope);
vm.runInNewContext(assets["js/news-data.js"],scope);
const files=buildPages(readFileSync("index.html","utf8"),scope.window.JANMUN_ARTICLES,scope.window.JANMUN_NEWS,assets);
if(process.argv.includes("--check")){
 const drift=Object.entries(files).filter(([p,c])=>!existsSync(p)||readFileSync(p,"utf8")!==c).map(([p])=>p);
 if(drift.length){console.error("Outdated pages:",drift.join(", "));process.exitCode=1;}else console.log("Verified "+Object.keys(files).length+" generated files.");
}else{
 for(const [p,c] of Object.entries(files)){mkdirSync(dirname(p),{recursive:true});writeFileSync(p,c,"utf8");}
 console.log("Generated "+Object.keys(files).length+" files.");
}
