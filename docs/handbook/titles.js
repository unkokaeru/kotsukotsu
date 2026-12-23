"use strict";
// Regenerate the public catalogue directly from the same definitions bundled on Android.
const fs=require("node:fs"),path=require("node:path");
const J=require("../../app/assets/journey-model"),L=require("../../app/assets/library"),M=require("../../app/assets/model");
const doc=file=>path.join(__dirname,"..",file);
const lines=fs.readFileSync(doc("DESIGN.md"),"utf8");
const sources=new Map(fs.readFileSync(doc("handbook/sources.txt"),"utf8").trim().split(/\r?\n/).map(line=>{
    const [key,name,,,url]=line.split("|");
    return [key,[name,url||lines.match(new RegExp("^\\["+key+"\\]: (\\S+)","m"))?.[1]]];
}));
function links(keys){
    return keys.split(" ").map(k=>{
        const [name,url]=sources.get(k);
        if(!url)throw Error(k);
        return "["+name+"]("+url+")";
    }).join(" · ");
}
const list=J.badges(J.facts(M.initial(true),M.today()));
const row=(...cells)=>"| "+cells.map(s=>s.replaceAll("|","\\|")).join(" | ")+" |";
const out=["# Titles and their requirements","",
"Pick a title for a result you can describe. A name can make a memory easier to find. The requirement underneath it tells you what to check. Keep the real name of any award or qualification in your record. You can edit the wording or add your own.","",
"The links for each set cover psychology, a game, biology and a familiar interface, in that order. They explain the design of the set. The wording and thresholds are editorial choices. See [the field guide](../output/pdf/kotsukotsu-field-guide.pdf) for each design decision.","",
"## 56 milestones in eight paths","",
"Worked examples show how a longer pursuit can break into smaller steps. The suggested order leaves room to start midway. Each milestone needs your confirmation and evidence.","",links("examples skills ants tasks"),""];
for(const p of L.paths){
    out.push("### "+p.name,"",row("Title","Requirement","Suggested first"),"| --- | --- | --- |");
    for(const n of p.nodes)out.push(row(n.title,n.challenge,n.after==null?"Any starting point":p.nodes[n.after].title));
    out.push("");
}
out.push("## 72 standalone titles","","Browse by a real event you remember. A short title helps distinguish one record from another. Choose which one to show on your profile.","",links("examples hero petals pin"),"");
for(const g of new Set(L.titles.map(t=>t.group))){
    out.push("### "+g,"",row("Title","Requirement"),"| --- | --- |");
    for(const n of L.titles.filter(t=>t.group===g))out.push(row(n.title,n.challenge));
    out.push("");
}
out.push("## 12 titles earned from activity","","These describe saved actions. They update if the underlying records change. Small versions count, and the days can be weeks apart.","",links("monitor hero rings tick"),"",row("Title","Requirement"),"| --- | --- |");
for(const n of list)out.push(row(n.title,n.name));
fs.writeFileSync(doc("TITLES.md"),out.join("\n")+"\n");
