import {readFileSync} from "node:fs";
import vm from "node:vm";
function runTests(source, run) {
  const fixture=/const config = Object\.freeze\(\{enabled: (?:true|false), siteToken: "[^"]*"\}\);/;
  if(!fixture.test(source))throw Error("Configuration fixture missing");
  const disabled=source.replace(fixture,'const config = Object.freeze({enabled: false, siteToken: ""});');
  const active=source.replace(fixture,'const config = Object.freeze({enabled: true, siteToken: "0123456789abcdef0123456789abcdef"});');
  const test=(name,{code=active,route="home",pathname="/",protocol="https:",hostname="janmun-editorial.github.io",hash="",search="",navigator={},duplicate=false}={},expected=0)=>{
    const added=[];
    const document={documentElement:{dataset:{startRoute:route}},querySelector:()=>duplicate?{}:null,createElement:()=>({setAttribute(k,v){this[k]=v}}),head:{appendChild(s){added.push(s)}}};
    const window={location:{protocol,hostname,pathname,hash,search},navigator};
    run(code,{window,document});
    if(added.length!==expected)throw Error(name+": unexpected beacon count "+added.length);
    if(expected){
      const s=added[0],data=JSON.parse(s["data-cf-beacon"]);
      if(s.src!=="https://static.cloudflareinsights.com/beacon.min.js"||data.spa!==false||data.token!=="0123456789abcdef0123456789abcdef")throw Error(name+": bad beacon settings");
    }
    return name;
  };
  return [
    test("disabled",{code:disabled}),
    test("empty token",{code:disabled.replace("enabled: false","enabled: true")}),
    test("invalid token",{code:active.replace("0123456789abcdef0123456789abcdef","invalid")}),
    test("public homepage",{},1),
    test("season page",{route:"season-001",pathname:"/season-001/"},1),
    test("public notice",{route:"news/first-content",pathname:"/news/first-content/"},1),
    test("saved excluded",{route:"saved",pathname:"/saved/"}),
    test("submission excluded",{route:"submission",pathname:"/submission/"}),
    test("local host",{hostname:"localhost"}),
    test("preview host",{hostname:"example.github.io"}),
    test("file preview",{protocol:"file:"}),
    test("DNT",{navigator:{doNotTrack:"1"}}),
    test("GPC",{navigator:{globalPrivacyControl:true}}),
    test("legacy redirect",{hash:"#saved"}),
    test("private note anchor",{route:"midok",pathname:"/midok/",hash:"#note"}),
    test("path mismatch",{route:"home",pathname:"/saved/"}),
    test("duplicate beacon",{duplicate:true}),
    test("unknown query",{search:"?note=private"}),
    test("archive filter",{route:"archive",pathname:"/archive/",search:"?category=project"},1)
  ];
}
const source=readFileSync(new URL("../js/analytics.js",import.meta.url),"utf8");
const passed=runTests(source,(code,globals)=>vm.runInNewContext(code,globals));
console.log("Passed "+passed.length+" analytics loader tests.");
