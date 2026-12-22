"use strict";
// Rebuild both editions from the same entries. Broken or miscategorised references fail the build.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {chromium}=require("../../.tools/playwright/package");
process.chdir(path.resolve(__dirname,"../.."));
const read=file=>fs.readFileSync(file,"utf8").trim().replace(/\r/g,"");
const data=(file,type="image/png")=>"data:"+type+";base64,"+fs.readFileSync(file).toString("base64");
const lines=file=>read("docs/handbook/"+file).split("\n").map(x=>x.trim()).filter(Boolean);
const html=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const pad=n=>String(n).padStart(2,"0");
const links=Object.fromEntries([...read("docs/DESIGN.md").matchAll(/^\[([^\]]+)\]: (https:.+)$/gm)].map(m=>m.slice(1)));
const groups=[],refs={},pages=[];
let category,chapter;
for(const line of lines("sources.txt")){
    if(line.startsWith("# ")) {category={name:line.slice(2),index:groups.length,items:[]};groups.push(category);continue}
    const [id,name,title,body,url=links[id]]=line.split("|");
    assert(!refs[id]&&url?.startsWith("https://")&&body,id);
    const code="PGBI"[category.index]+pad(category.items.length+1);
    const ref={id,name,title,body,url,code,cat:category.index,used:[]};
    refs[id]=ref;category.items.push(ref);
}
let total=0;
for(const file of ["01-entry.txt","02-return.txt","03-visual.txt","04-identity.txt"]){
    for(const line of lines(file)){
        if(line.startsWith("# ")){chapter=line.slice(2);continue}
        if(line.startsWith("## ")){pages.push({chapter,name:line.slice(3),items:[]});continue}
        const [name,body,codes]=line.split("|");
        const rs=codes.split(" ").map(k=>refs[k]);
        assert.deepEqual(rs.map(x=>x?.cat),[0,1,2,3],line);
        const number=String(++total).padStart(3,"0");
        rs.forEach(r=>r.used.push(number));
        pages.at(-1).items.push({name,body,rs,number});
    }
}
assert(pages.every(p=>p.items.length===6));
const inventory=pages.flatMap(p=>p.items).map(x=>x.body).join(" ").toLowerCase();
for(const file of ["app/assets/style.css","app/assets/icons.js","app/res/drawable/cat.xml"]){
    for(const color of new Set(read(file).match(/#[a-fA-F0-9]{3,8}\b/g)))assert(inventory.includes(color.toLowerCase()),"Missing "+color);
}
for(const r of Object.values(refs))assert(r.used.length>0,"Unused "+r.id);
const font=data("app/assets/Nunito.ttf","font/ttf");
const swatch=x=>`<span class="swatch" style="background:${x}"></span>${x}`;
function mark(s){return html(s).replace(/#[0-9A-F]{6,8}\b/g,swatch)}
function luminance(hex){
    let [r,g,b]=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
}
const sets=[
 ["Page text","#1F372F","#F8F9F3"],["Secondary on card","#556A61","#FFFEFA"],["Secondary on mint","#556A61","#E2F3E5"],
 ["Primary action","#FFFFFF","#20654E"],["Small version","#5E4405","#FFE4A1"],["Errors","#8F301E","#FFE8D6"],
 ["Dark page text","#F1F7ED","#17241F"],["Dark secondary","#B4CABB","#202F29"],["Dark action","#123326","#A0E6C5"],["Undo","#FFDA7D","#193D30"]
];
for(const [name,a,b] of sets){
    const x=luminance(a),y=luminance(b);
    assert((Math.max(x,y)+.05)/(Math.min(x,y)+.05)>=4.5,name+" needs more contrast");
}
const head=(ch,name)=>`<div class="kicker">${html(ch)}</div><h2>${html(name)}</h2>`;
const wrap=(title,section,body,cls="")=>`<section class="page ${cls}" id="${section}" data-title="${html(title)}">${body}</section>`;
const cover=wrap("Introduction","cover",`<img class="valley" src="${data("app/assets/valley.png")}" alt="Sumi looks across the valley"><div class="kicker">Kotsukotsu   /   Android 1.0.0</div>
<h1>Why it works<br>this way</h1><p class="deck">A field guide to ${total} decisions, from the first tap to the colour of a checkmark.</p>
<div class="covergrid"><div><h3>When opening the app is itself a task</h3><p>Try one real routine and the silent Up next card. Give the first step a name you can act on without opening a list. If the card starts to blend in, try one daily prompt at a useful time instead.</p></div>
<div><h3>What the references mean</h3><p>Each decision has four links. The paper motivates a question. The game and interface show precedents. The biological observation is an analogy. These links cannot establish that the app works for you.</p></div></div>
<p class="limit">This is a design audit of version 1.0.0. It includes retrospective explanations. The app has been tested for functionality, without a clinical trial or a participant usability study.</p>`,"cover");
const refsStart=5+pages.length;
let sourcePages=[];
for(const g of groups){
    for(let i=0;i<g.items.length;){
        const remaining=g.items.length-i;
        const n=Math.ceil(remaining/Math.ceil(remaining/6));
        let part=g.items.slice(i,i+n);
        i+=n;
        for(let ref of part)ref.page=refsStart+sourcePages.length;
        sourcePages.push({group:g.name,name:g.name+" / "+part[0].code+" to "+part.at(-1).code,items:part});
    }
}
const contents=wrap("Contents","contents",head("Reading map","Find a decision")+
    `<div class="toc">${[0,20].map(start=>`<div>${pages.slice(start,start+20).map((p,i,arr)=>
    (arr[i-1]?.chapter===p.chapter?"":`<h3>${html(p.chapter)}</h3>`)+
    `<a href="#topic${i+start}"><span>${html(p.name)}</span><b>${pad(i+start+5)}</b></a>`).join("")}</div>`).join("")}</div>
    <div class="tocend"><a href="#method">03   Reading a reference</a> <a href="#colour">04   Measured contrast</a> <a href="#sources0">${refsStart}   Sources</a></div>`);
const method=wrap("Reading a reference","method",head("Method and limits","Follow a choice back to a source")+`<p>Start with a decision number. Its paragraph describes the mechanism we hope to support. The four links open the original sources. To see how a source was used, look up its letter and number in the register beginning on page ${refsStart}.</p>
<div class="sourceGrid">${groups.map((g,i)=>`<div><h3>${"PGBI"[i]} · ${html(g.name)}</h3><p>${["Experiments, reviews and interviews support different inferences. An observation about starting a task is not a prescription for how many buttons to show.","A mechanic, art direction or relationship to time is a design precedent. All art and writing in the app are original to this project.","A process such as habituation or navigation by landmarks gives a model to think with. The analogy cannot determine the effect on a person.","A familiar interaction, standard or platform behaviour supplies a concrete comparison. Our defaults can differ from the referenced product."][i]}</p></div>`).join("")}</div>
<h3>Worked example   /   One changing card</h3>
<p>An external cue can reduce the burden of remembering an intention. A static cue could become familiar enough to miss. We update its contents when the next action changes, borrowing the brevity of a microgame and the quiet-channel control of Android. The effect on attention is still a hypothesis.</p>
<h3>Where the evidence ends</h3>
<p>Every duration, character limit, weight, colour, threshold and story beat is a design choice unless a platform rule is named. Specific code values are measured from this build. The rationale describes the job we want each choice to do. It does not claim that a paper prescribed the exact value.</p>
<p class="limit">Try a week with the card and a week with a daily prompt. Record whether you noticed it, whether you wanted the interruption and whether you acted. Compare comfort as well as completions. Two different weeks cannot establish causality.</p>`);
const contrast=wrap("Contrast","colour",head("A measurable check","Text against its actual background")+`<p>For each opaque pair, linearise the sRGB channels and calculate relative luminance. Divide the lighter value plus 0.05 by the darker value plus 0.05. The W3C reference for ordinary text is 4.5 to 1.</p>
<table><thead><tr><th>Role</th><th>Ink</th><th>Surface</th><th>Ratio</th></tr></thead><tbody>${sets.map(([t,c,b])=>{
    const x=luminance(c),y=luminance(b),r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
    return `<tr><th style="background:${b};color:${c}">${t}</th><td>${swatch(c)}</td><td>${swatch(b)}</td><td>${r.toFixed(2)}${r<4.5?" *":""}</td></tr>`
}).join("")}</tbody></table>
<h3>What this check leaves out</h3><p>The ten pairs above meet the ordinary-text reference. Translucent layers, the illustrated sky, thin controls, chart marks, focus outlines and system rendering need separate checks. Daily totals gives the 28-day chart an accessible list alternative.</p>
<p class="limit">Sources include <a href="${refs.contrast.url}">${refs.contrast.title}</a> and the <a href="${refs.wcag.url}">W3C contrast guidance</a>. Every visual decision on the following pages has its own four reference links.</p>`);
const chapters=pages.map((p,i)=>wrap(p.name,"topic"+i,head(p.chapter,p.name)+
    p.items.map(it=>`<article id="d${it.number}"><h3><span class="num">${it.number}</span>${html(it.name)}</h3><p>${mark(it.body)}</p>
        <div class="links">${it.rs.map(r=>`<a class="g${r.cat}" href="${r.url}" target="_blank" rel="noopener" title="${html(r.title)} · Register p. ${r.page}"><b>${r.code}</b> ${html(r.name)}</a>`).join("")}</div></article>`).join(""),"decisions"));
const register=sourcePages.map((p,i)=>wrap(p.name,"sources"+i,head("Source register",p.name)+p.items.map(r=>`<article id="r${r.code}"><h3><span class="num g${r.cat}">${r.code}</span><a href="${r.url}" target="_blank" rel="noopener">${html(r.title)}</a></h3><p>${html(r.body)}</p><small>${new URL(r.url).hostname} · ${r.used.length} ${r.used.length===1?"decision":"decisions"} · see ${r.used.slice(0,6).map(n=>`<a href="#d${n}">${n}</a>`).join(", ")}${r.used.length>6?" and others":""}</small></article>`).join(""),"register"));
const all=[cover,contents,method,contrast,...chapters,...register];
const content=all.map((s,i)=>s.replace("</section>",`<footer><b>kotsukotsu</b><span>${i>=4&&i<refsStart-1?"P   Psychology      G   Game      B   Biology      I   Interface":"Design field guide     /     1.0.0"}</span><b>${pad(i+1)} / ${all.length}</b></footer></section>`)).join("");
const report=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>kotsukotsu · Why it works this way</title><style>@font-face{font-family:Nunito;src:url(${font});font-weight:200 1000}${read("docs/handbook/book.css")}</style></head>
<body><nav><a href="#contents">Contents</a><input type="search" aria-label="Search decisions or references" placeholder="Find a rule, colour or source…"><select aria-label="Jump to page"></select><span id="results" role="status"></span></nav>
<main>${content}</main><script>${read("docs/handbook/search.js")}</script></body></html>`;
const file=path.resolve("docs/Field-guide.html");
fs.writeFileSync(file,report);
console.log(total,"decisions",Object.keys(refs).length,"references",all.length,"pages");
(async()=>{
    let browser=await chromium.launch({executablePath:process.env.COMET_PATH||"C:/Program Files/Perplexity/Comet/Application/comet.exe",headless:true});
    try{
        const p=await browser.newPage();
        p.on("pageerror",e=>{throw e});
        await p.goto(pathToFileURL(file).href);
        await p.evaluate(()=>document.fonts.ready);
        await p.emulateMedia({media:"print"});
        let issues=await p.evaluate(()=>Array.from(document.querySelectorAll("section")).flatMap((s,i)=>{
            const f=s.querySelector("footer");
            return [...s.children].filter(x=>x!==f&&(x.getBoundingClientRect().bottom>f.getBoundingClientRect().top-2||x.scrollWidth>x.clientWidth+1)).map(x=>[i+1,x.innerText.slice(0,60),Math.ceil(x.getBoundingClientRect().bottom-f.getBoundingClientRect().top)]);
        }));
        console.log("Overflow issues",issues);
        assert.equal(issues.length,0);
        fs.mkdirSync("output/pdf",{recursive:true});
        await p.pdf({path:"output/pdf/kotsukotsu-field-guide.pdf",preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});
        await p.emulateMedia({media:"screen"});
        await p.setViewportSize({width:360,height:785});
        assert(await p.evaluate(()=>document.documentElement.scrollWidth===360));
        await p.fill("input","Nunito");
        assert(await p.locator("article:visible").count()>0);
        await p.fill("input","#20654e");
        assert(await p.locator("article:visible").count()>0);
        await p.fill("input","");
        assert.equal(await p.locator(".decisions article:visible").count(),total);
        console.log("Search and mobile checks passed");
    }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
