"use strict";
// Regenerate the public catalogue directly from the same definitions bundled on Android.
const fs=require("node:fs"),path=require("node:path");
const L=require("../../app/assets/library");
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
const row=(...cells)=>"| "+cells.map(s=>s.replaceAll("|","\\|")).join(" | ")+" |";
const out=["# Distinctions and their requirements","",
"Practice earns XP. A title marks a significant outcome with evidence. You choose what is meaningful in your own life. Only an issuing body can verify a real credential.","",
"Each set has four design influences, in order of psychology, game, biology and interface. These inform the mechanism. The names and criteria are editorial choices. See [the field guide](../output/pdf/kotsukotsu-field-guide.pdf) for the specific decisions.","",
"## Eight projects","","Each project has one title. You can change the branches, add a level or paste a list of steps. Confirm every required step and then the final outcome. When recording a prior achievement you can use a standalone record without recreating the work.","",links("proximal hero basin issues"),""];
for(const p of L.paths){
    const goal=p.nodes[0];
    out.push("### "+p.name,"","**"+goal.title+"** · "+goal.challenge,"",row("Step","Part of","What counts"),"| --- | --- | --- |");
    for(const n of p.nodes.slice(1))out.push(row(n.name,p.nodes[n.within].name,n.challenge));
    out.push("");
}
out.push("## Standalone distinctions","","A real result can stand on its own. Enter a date if known, add a result or reference, and choose whether to display the title. Keep the official name of any award in your evidence.","");
for(const g of new Set(L.titles.map(t=>t.group))){
    out.push("### "+g,"",links("identity hero chronology pin"),"",row("Title","Achievement","Requirement"),"| --- | --- | --- |");
    for(const n of L.titles.filter(t=>t.group===g))out.push(row(n.title,n.name,n.challenge));
    out.push("");
}
out.push("## Changes since 1.3","","The 12 automatic titles have retired. All 56 previous path awards and 72 standalone suggestions were reviewed. [See every decision](TITLE-REVIEW.md). Saved records keep their evidence. In Journey, choose **Titles → Review earlier records** to select any major accomplishments that deserve a title.","",
"## Practice history","","Full and small check-ins each give 10 XP. Completing an unlinked project step with no children also gives 10 XP. A branch summary carries no extra XP. Each routine contributes once per skill and once overall, even if several projects link to it. Areas track their own check-ins.","",
links("monitor xp basin well"),"","Stone starts at 0 XP, Bronze at 50, Silver at 200, Gold at 500 and Mythril at 1,000. Totals can keep growing and never decay with inactivity. Tiers measure the history saved in this app. They cannot assess anyone’s ability.");
fs.writeFileSync(doc("TITLES.md"),out.join("\n")+"\n");
