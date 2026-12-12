// Generate static HTML and sitemap from the homepage and browser catalogues.
// No third-party packages. Use --check for a read-only comparison.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {dirname,resolve} from "node:path";
import {fileURLToPath} from "node:url";
function buildPages(source, main, newsSource) {
  const base = "https://janmun-editorial.github.io/";
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const esc = v => String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const readArray = (input, re, name) => {
    const match = input.match(re);
    check(match, "Missing " + name);
    // Both catalogues are JSON-compatible arrays; never evaluate browser code.
    return JSON.parse(match[1]);
  };
  const articles = readArray(main, /const articles\s*=\s*(\[[\s\S]*?\])\s*;/, "article catalogue");
  const news = readArray(newsSource, /window\.JANMUN_NEWS\s*=\s*(\[[\s\S]*?\])\s*;/, "news catalogue");
  const archiveLabels = JSON.parse(main.match(/const archiveCategories\s*=\s*(\{[^\n]*\})\s*;/)?.[1] || "{}");
  const labels = JSON.parse(main.match(/const newsCategories\s*=\s*(\{[^\n]*\})\s*;/)?.[1] || "{}");
  const meta = {
    home:["잔문 殘文 | 독립 문학 편집실","문학의 바깥을 읽는다. 읽히지 않던 문학을, 오래 남을 책으로. 독립 문학 편집실 잔문."],
    about:["설립의 말 | 잔문 殘文","창작 방식과 이력보다 작품을 대하는 태도를 중요하게 생각하는 잔문의 창립 철학."],
    editorial:["편집 철학 | 잔문 殘文","무엇을 남길 것인가. 소설의 문장, 인물, 구조와 작가의 고유한 시선을 존중하는 편집 철학."],
    ethics:["창작 윤리 | 잔문 殘文","AI 활용 여부와 관계없이 창작 과정의 정직함, 타인의 권리와 최종 원고에 대한 책임을 중요하게 생각한다."],
    members:["잔문 동인 | 온라인 문학 창작 공동체","원고 합평, 작품 연구와 문학 토론을 함께하는 잔문 동인. 첫 정기 모집 준비 중."],
    books:["잔문 총서 | 소설집 출간 프로젝트","잔문총서 001 및 종이책 출판 운영 기준. 출간 준비 중."],
    submission:["투고 안내 | 잔문 殘文","총서·문예지·SNS 투고 기준, AI 활용과 권리 안내. 현재 외부 원고 접수 전."],
    archive:["문학 아카이브 | 잔문 殘文","창립 문서, 문예지, 작가 기록, 편집 기록, 문학 비평과 출간 기록을 모으는 문학 아카이브."],
    news:["소식·공식 공지 | 잔문 殘文","잔문의 창립 준비, 동인 및 원고 모집, 출간, 행사와 운영에 관한 공식 안내."],
    "season-001":["인간은 그럼에도 | SEASON 001 | 잔문 殘文","소설 6편과 산문·에세이 3편으로 구성한 잔문의 첫 작품 연재 시즌."],
    saved:["나의 서재 | 잔문 殘文","브라우저에 저장된 읽기 목록, 문장 수집과 독서 메모를 확인하는 개인 공간."]
  };
  const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
  const date = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
  const unique = (arr, name) => check(new Set(arr).size===arr.length,"Duplicate "+name);
  unique(articles.map(a=>a.id),"article ID");
  unique(articles.map(a=>a.n),"archive number");
  unique(news.map(a=>a.id),"news ID");
  for (const a of articles) {
    check(slug.test(a.id) && ["n","title","sub","type","category","author"].every(k=>typeof a[k]==="string"&&a[k].trim()) && date(a.archivedOn) && (a.publishedOn === undefined || date(a.publishedOn)),"Invalid article: "+a.id);
    check(!["home","books","submission","archive","news","saved","journal","season-001","constructor","prototype"].includes(a.id),"Reserved article ID: "+a.id);
    check(Object.hasOwn(archiveLabels,a.category)&&a.category!=="all","Unknown article category: "+a.id);
    if (!Object.hasOwn(meta,a.id)) meta[a.id]=[a.title+" | 잔문 殘文",a.sub];
  }
  const seasonArticles=articles.filter(a=>a.season001Order!==undefined);
  unique(seasonArticles.map(a=>a.season001Order),"season 001 order");
  for(const a of seasonArticles)check(Number.isInteger(a.season001Order)&&a.season001Order>=1&&a.season001Order<=9&&a.category==="project"&&date(a.publishedOn),"Invalid season article: "+a.id);
  for (const a of news) {
    check(slug.test(a.id) && typeof a.title==="string" && a.title.trim() && typeof a.status==="string" && typeof a.pinned==="boolean" && Object.hasOwn(labels,a.category) && a.category!=="all" && date(a.date) && (a.updated===null || (date(a.updated)&&a.updated>=a.date)) && Array.isArray(a.body)&&a.body.length&&a.body.every(p=>typeof p==="string") && Array.isArray(a.links),"Invalid news: "+a.id);
  }
  const path = id => id==="home"?"":id==="journal"?"archive/?category=journal":id+"/";
  const routes = [...Object.keys(meta),...news.map(a=>"news/"+a.id)];
  const valid = new Set([...routes,"journal"]);
  const link = (id, label, cls="") => `<a${cls?` class="${cls}"`:""} href="./${path(id)}" data-route-link="${id}">${esc(label)}</a>`;
  const newsLink = l => {
    check(typeof l.label==="string" && typeof l.href==="string","Invalid news link");
    if(l.href.startsWith("#")) {const id=l.href.slice(1);check(valid.has(id),"Unknown news link: "+id);return link(id,l.label+" →","outline");}
    check(/^https:\/\//i.test(l.href),"Unsupported external news link: "+l.href);
    return `<a class="outline" href="${esc(l.href)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`;
  };
  let master = source;
  check(/data-start-route="home"/.test(master),"Build source must be homepage");
  const fill = (id, content) => {
    const begin=`<!-- STATIC ${id} BEGIN -->`, end=`<!-- STATIC ${id} END -->`;
    check(master.split(begin).length===2 && master.split(end).length===2,"Missing or duplicate static marker: "+id);
    master=master.replace(new RegExp(begin+"[\\s\\S]*?"+end),()=>begin+content+end);
  };
  const seasonCount=seasonArticles.length;
  fill("season-home",`홈페이지 수록 ${seasonCount} / 9편`);
  fill("season-progress",`<span>홈페이지 수록 <strong>${seasonCount} / 9편</strong></span><progress value="${seasonCount}" max="9" aria-label="홈페이지 수록 작품 수">${seasonCount}/9</progress>`);
  fill("season-list",Array.from({length:9},(_,i)=>{
    const order=i+1, num=String(order).padStart(3,"0"), a=seasonArticles.find(x=>x.season001Order===order);
    if(a)return `<li class="season-item"><span class="season-number">${num}</span><div><span class="eyebrow">발행 기록 · ${esc(a.publishedOn)}</span><h3>${link(a.id,a.title,"season-title-link")}</h3><p>${esc(a.sub)}</p></div>${link(a.id,"발행 기록 ↗","textlink")}</li>`;
    return `<li class="season-item"><span class="season-number">${num}</span><div><span class="eyebrow">${order===1?"FICTION · 첫 작품":"후속 작품"}</span><h3>${order===1?"남의 집":"작품 기록 준비 중"}</h3><p>홈페이지 발행 기록 미등록</p></div><span class="muted">등록 전</span></li>`;
  }).join(""));
  fill("archive-list",articles.map(a=>`<div class="archive-row"><span class="eyebrow">${esc(a.n)}</span><a href="./${path(a.id)}" data-route-link="${a.id}"><span class="archive-record-meta">${esc(a.type)} · ${esc(a.author)} · 등록 ${esc(a.archivedOn)}</span><h3>${esc(a.title)}</h3><p>${esc(a.sub)}</p></a></div>`).join(""));
  fill("news-pinned",news.filter(a=>a.pinned).map(a=>`<div class="notice-pin"><span class="eyebrow">중요 공지</span>${link("news/"+a.id,a.title,"notice-pin-title")}<p>${esc(a.body[0])}</p><span class="notice-date">${esc(a.date)}</span></div>`).join(""));
  fill("news-list",news.filter(a=>!a.pinned).sort((a,b)=>b.date.localeCompare(a.date)).map(a=>`<div class="notice-row"><span class="notice-category">${esc(labels[a.category])}</span>${link("news/"+a.id,a.title,"notice-row-title")}<span class="notice-state">${esc(a.status)}</span><time class="notice-date" datetime="${a.date}">${a.date}</time></div>`).join(""));
  // Generated reader controls for every registered article; source prose is untouched.
  for(const a of articles){
    check(a.contentMode===undefined||a.contentMode==="full"||a.contentMode==="record","Invalid contentMode: "+a.id);
    const pattern=new RegExp('(<template data-janmun-view="'+a.id+'">)([\\s\\S]*?)(</template>)');
    check(pattern.test(master),"Missing reader template: "+a.id);
    master=master.replace(pattern,(_,open,inner,close)=>{
      const full=a.contentMode==="full";
      const marker=/<!-- READER PANEL BEGIN -->[\s\S]*?<!-- READER PANEL END -->/;
      const prose='<div class="prose editorial-copy">';
      check(inner.includes(prose),"Missing reader prose: "+a.id);
      for(const attr of ["reading-time","reading-status","read","collect","note-open","note-editor","note-text","note-save","note-close"])check(inner.includes(`data-${attr}="${a.id}"`),"Missing reader control "+attr+": "+a.id);
      // Remove redundant save/share controls from older record templates.
      inner=inner.replace(new RegExp('<button class="outline" type="button" data-save="'+a.id+'" aria-pressed="false">읽기 목록에 저장</button><button class="outline" type="button" data-share="'+a.id+'">링크 복사</button>'),"");
      const panel='<!-- READER PANEL BEGIN --><div class="reader-panel" data-reader-panel hidden aria-label="읽기 설정"><div class="reader-panel-head"><span class="eyebrow">'+(full?"본문 읽기":"발행 기록 읽기")+'</span><span>글자 크기 <output data-reader-size>18px</output></span></div><div class="reader-panel-actions"><button type="button" class="outline" data-size="-1" aria-label="글자 크기 줄이기">가−</button><button type="button" class="outline" data-size="1" aria-label="글자 크기 늘리기">가+</button><button type="button" class="outline" data-reader-spacing aria-pressed="false">줄 간격 넓게</button><button type="button" class="outline" data-focus aria-pressed="false">집중 읽기</button><button type="button" class="outline" data-reader-reset>기본 설정</button><button type="button" class="outline" data-save="'+a.id+'" aria-pressed="false">읽기 목록에 저장</button><button type="button" class="outline" data-share="'+a.id+'">링크 복사</button></div><label class="reader-meter">본문 노출 범위 <progress data-reader-progress="'+a.id+'" value="0" max="100">0%</progress></label><p class="muted">스크롤 기준이며 실제 독서 완료를 의미하지 않습니다.</p></div><!-- READER PANEL END -->';
      if(marker.test(inner)) inner=inner.replace(marker,()=>panel);
      else inner=inner.replace(prose,()=>panel+prose);
      const relatedMarker=/<!-- READER RELATED BEGIN -->[\s\S]*?<!-- READER RELATED END -->/;
      if(!full){
        const group=articles.filter(x=>x.category===a.category), idx=group.findIndex(x=>x.id===a.id);
        const prev=group[idx-1],next=group[idx+1];
        const related='<!-- READER RELATED BEGIN --><nav class="reader-related" aria-label="다른 발행 기록"><span class="eyebrow">다른 발행 기록</span><div class="actions">'+(prev?link(prev.id,"← "+prev.title,"outline"):"")+(next?link(next.id,next.title+" →","outline"):"")+link("season-001","시즌 목차 ↗","outline")+link("archive","전체 아카이브 ↗","outline")+'</div></nav><!-- READER RELATED END -->';
        if(relatedMarker.test(inner))inner=inner.replace(relatedMarker,()=>related);
        else {check(inner.includes('<div class="article-end">'),"Missing article end: "+a.id);inner=inner.replace('<div class="article-end">',()=>related+'<div class="article-end">');}
      }else inner=inner.replace(relatedMarker,"");
      return open+inner+close;
    });
  }
  const templates=/<template data-janmun-view="([a-z0-9-]+)">([\s\S]*?)<\/template>/g;
  const views=[...master.matchAll(/<section class="view shell(?: reading)?" id="page-([a-z0-9-]+)"(?: hidden)?>/g)].map(m=>m[1]);
  unique(views,"view ID");
  check(views.length===Object.keys(meta).length&&views.every(id=>Object.hasOwn(meta,id)),"View/catalogue mismatch: "+views.join(", "));
  const templateIds=[...master.matchAll(templates)].map(m=>m[1]);
  unique(templateIds,"template ID");
  check(templateIds.length===views.length-1&&templateIds.every(id=>id!=="home"&&views.includes(id)),"Template/view mismatch");
  const homePattern=/(<section class="view shell" id="page-home">[\s\S]*?<\/section>)(?=\s*<template data-janmun-view=)/;
  check(homePattern.test(master),"Home view boundary missing");
  const ids=[...master.matchAll(/\s+id="([^"]+)"/g)].map(m=>m[1]);
  unique(ids,"DOM ID");
  for(const m of master.matchAll(/<a\b[^>]*data-route-link="([^"]+)"[^>]*>/g)){
    check(valid.has(m[1]),"Unknown page route: "+m[1]);
    const href=m[0].match(/\bhref="([^"]+)"/)?.[1];
    check(href==="./"+path(m[1]),"Route/link mismatch: "+m[1]+" "+href);
  }
  for(const m of master.matchAll(templates)){
    check(m[2].includes('id="page-'+m[1]+'" hidden>'),"Template/section mismatch: "+m[1]);
  }
  check(master.includes('id="draft-fields" disabled'),"Draft form must be disabled until initialized");
  for(const a of news) for(const l of a.links) newsLink(l);
  const files={};
  for (const route of routes) {
    const detail=route.startsWith("news/")?news.find(a=>"news/"+a.id===route):null;
    const id=detail?"news":route, prefix=route==="home"?"./":detail?"../../":"../", url=base+path(route);
    const article=articles.find(a=>a.id===id);
    const [title,desc]=detail?[detail.title+" | 잔문 殘文",detail.body[0].slice(0,155)]:meta[id];
    const published=detail?.date || (article?.publishedOn || null);
    const graph=route==="home"?{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":base+"#organization",name:"잔문 殘文",alternateName:"JANMUN",url:base,logo:base+"assets/janmun-mark.svg",description:"독립 문학 편집실"},{"@type":"WebSite","@id":base+"#website",name:"잔문 殘文",url:base,inLanguage:"ko",publisher:{"@id":base+"#organization"}}]}:{"@context":"https://schema.org","@type":"WebPage",name:title,description:desc,url,inLanguage:"ko",isPartOf:{"@id":base+"#website"},...(published?{datePublished:published}:{})};
    const image=base+"assets/share.png";
    const tags=["<!-- JANMUN SEO BEGIN -->",`<title>${esc(title)}</title>`,`<meta name="description" content="${esc(desc)}">`,`<link rel="canonical" href="${url}">`,`<meta name="robots" content="${route==="saved"?"noindex, follow":"index, follow"}">`,`<meta property="og:type" content="${detail?"article":"website"}">`,`<meta property="og:site_name" content="잔문 殘文">`,`<meta property="og:locale" content="ko_KR">`,`<meta property="og:title" content="${esc(title)}">`,`<meta property="og:description" content="${esc(desc)}">`,`<meta property="og:url" content="${url}">`,`<meta property="og:image" content="${image}">`,`<meta property="og:image:width" content="1200">`,`<meta property="og:image:height" content="630">`,`<meta property="og:image:alt" content="잔문 편집실 로고">`,`<meta name="twitter:card" content="summary_large_image">`,`<meta name="twitter:title" content="${esc(title)}">`,`<meta name="twitter:description" content="${esc(desc)}">`,`<meta name="twitter:image" content="${image}">`,...(detail?[`<meta property="article:published_time" content="${detail.date}">`]:[]),`<script type="application/ld+json">${JSON.stringify(graph).replace(/</g,"\\u003c")}</script>`,"<!-- JANMUN SEO END -->"];
    let page=master.replace(/data-site-root="[^"]*"/,`data-site-root="${prefix}"`).replace(/data-start-route="[^"]*"/,`data-start-route="${route}"`);
    check(page.split("<!-- JANMUN SEO BEGIN -->").length===2 && page.split("<!-- JANMUN SEO END -->").length===2,"SEO markers missing or duplicate");
    page=page.replace(/<!-- JANMUN SEO BEGIN -->[\s\S]*?<!-- JANMUN SEO END -->/,()=>tags.join("\n    "));
    if(id!=="home") page=page.replace(homePattern,(_,v)=>`<template data-janmun-view="home">${v.replace('id="page-home">','id="page-home" hidden>')}</template>`);
    page=page.replace(templates,(whole,key,inner)=>{
      if(key!==id)return whole;
      check(inner.includes(`id="page-${key}" hidden>`),"Hidden view missing: "+key);
      let view=inner.replace(`id="page-${key}" hidden>`,`id="page-${key}">`);
      if(detail) {
        const empty='<article id="news-detail" class="page-body notice-detail" hidden></article>';
        check(view.includes(empty)&&view.includes('id="news-board">'),"News detail slots missing");
        view=view.replace('id="news-board">','id="news-board" hidden>').replace(empty,()=>`<article id="news-detail" class="page-body notice-detail">${link("news","← 소식 목록","textlink")}<header class="notice-detail-head"><span class="eyebrow">${esc(labels[detail.category])} · ${esc(detail.status)}</span><h2>${esc(detail.title)}</h2><p class="notice-date">게시 ${detail.date}${detail.updated?" · 수정 "+detail.updated:""}</p></header><div class="notice-detail-copy">${detail.body.map(p=>`<p>${esc(p)}</p>`).join("")}</div><div class="actions">${detail.links.map(newsLink).join("")}</div></article>`);
      }
      return view;
    });
    // Exclude the analytics loader itself on private/preparation pages.
    if(id==="saved" || id==="submission") {
      const marker=/<!-- JANMUN ANALYTICS BEGIN -->[\s\S]*?<!-- JANMUN ANALYTICS END -->/;
      check(marker.test(page),"Analytics marker missing");
      page=page.replace(marker,"");
    }
    // All source-relative URLs, including category queries and cache versions, retain their suffix.
    page=page.replace(/\b(href|src)="\.\/([^"]*)"/g,(_,attr,value)=>`${attr}="${prefix}${value}"`);
    const outside=page.replace(templates,"");
    const visible=[...outside.matchAll(/<section class="view shell(?: reading)?" id="page-([a-z0-9-]+)"(?: hidden)?>/g)].map(m=>m[1]);
    check(visible.length===1&&visible[0]===id&&outside.includes(`id="page-${id}">`),"Active view validation failed: "+route);
    check(page.includes(`rel="canonical" href="${url}"`)&&page.includes(`data-start-route="${route}"`),"SEO/route validation failed: "+route);
    if(detail)check(outside.includes(esc(detail.title))&&outside.includes('id="news-board" hidden>'),"News detail validation failed: "+route);
    const filename=route==="home"?"index.html":route+"/index.html";
    files[filename]=page;
  }
  files["sitemap.xml"]='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+routes.filter(r=>r!=="saved").map(r=>`  <url><loc>${esc(base+path(r))}</loc></url>`).join("\n")+"\n</urlset>\n";
  // Check every site-relative page link before writing.
  for(const [filename,html] of Object.entries(files)) {
    if(!filename.endsWith(".html"))continue;
    for(const match of html.matchAll(/\b(?:href|src)="((?:\.\.?\/)[^"]*)"/g)) {
      const raw=match[1].split(/[?#]/)[0];
      const parts=filename.split("/").slice(0,-1);
      for(const seg of raw.split("/")){if(!seg||seg===".")continue;if(seg===".."){check(parts.length,"Link leaves site: "+filename+" "+raw);parts.pop();}else parts.push(seg);}
      if(raw.endsWith("/")||raw==="."||raw==="..")check(Object.hasOwn(files,[...parts,"index.html"].join("/")),"Broken page link: "+filename+" "+raw);
    }
  }
  return files;
}
const root=fileURLToPath(new URL("../",import.meta.url));
const read=p=>readFileSync(resolve(root,p),"utf8");
const args=process.argv.slice(2);
if(args.some(a=>a!=="--check")||args.length>1)throw new Error("Usage: node scripts/build-pages.mjs [--check]");
const files=buildPages(read("index.html"),read("js/main.js"),read("js/news-data.js"));
for(const [p,html] of Object.entries(files)){
  if(!p.endsWith(".html"))continue;
  for(const m of html.matchAll(/\b(?:href|src)="((?:\.\.?\/)[^"]*)"/g)){
    const raw=m[1].split(/[?#]/)[0];
    if(raw.endsWith("/")||raw==="."||raw==="..")continue;
    if(!existsSync(resolve(root,dirname(p),raw)))throw new Error("Missing local asset: "+p+" "+raw);
  }
}
const again=buildPages(files["index.html"],read("js/main.js"),read("js/news-data.js"));
if(JSON.stringify(files)!==JSON.stringify(again))throw new Error("Build is not idempotent");
const stale=Object.entries(files).filter(([p,c])=>!existsSync(resolve(root,p))||read(p)!==c);
if(args.includes("--check")){
  if(stale.length){console.error("Out of date:\n"+stale.map(([p])=>p).join("\n"));process.exitCode=1;}
  else console.log("Verified "+Object.keys(files).length+" generated files.");
}else{
  for(const [p,c] of stale){const dest=resolve(root,p);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,c,"utf8");}
  console.log("Generated "+Object.keys(files).length+" files; updated "+stale.length+".");
}
