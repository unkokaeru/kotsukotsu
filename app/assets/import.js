"use strict";
let planDraft=null;
const planCount=(n,word="routine")=>n+" "+word+(n===1?"":"s");
function importPlan(back=false){
    if(!back)planDraft={origin:modal,raw:"",plan:null};
    modalView("bring","Import a plan",`<div class="bringIntro">
        ${title("Add routines to your plan")}
        <p>Choose a file or paste a plan. You’ll see what it adds before you save.</p>
        ${btn("planFile",icon("plus",18)+"Choose JSON file","primary wide")}
        <form id="planTextForm" autocomplete="off">
        <label class="field">Or paste here<textarea id="planRaw" name="raw" spellcheck="false" autocapitalize="off" maxlength="262144" rows="3" placeholder="Paste JSON or a kotsukotsu code">${esc(planDraft.raw)}</textarea></label>
        <p role="alert" class="error" hidden></p>
        <button type="submit" class="soft wide">Preview plan</button></form>
        <section class="panel prompt"><h3>Ask a chat app to make a plan</h3>
        <p>Copy these instructions into any chat app. Tell it what your week looks like, then bring its reply back here.</p>
        ${btn("copyPrompt","Copy prompt","outline wide")}
        ${sub("Only the instructions are copied. Your routines and notes stay here.")}
        <details id="showPrompt"><summary>Read the prompt</summary><textarea id="planPrompt" rows="9" readonly aria-label="Plan prompt">${esc(PlanIO.prompt)}</textarea></details></section>
        ${sub("For a full backup with your history, use Restore in Settings.")}</div>`,"setup");
    if(planDraft.raw)$("#planTextForm").dataset.dirty="1";
}
function leavePlan(){
    const origin=planDraft?.origin;
    planDraft=null;
    if(origin==="guide")return guide();
    if(origin==="settings")return settings();
    closeView();
}
async function copyPlanPrompt(){
    try{
        if(native)native.copyInstructions(PlanIO.prompt);
        else await navigator.clipboard.writeText(PlanIO.prompt);
        notice("Prompt copied");
    }catch{
        $("#showPrompt").open=true;
        $("#planPrompt").focus();$("#planPrompt").select();
        notice("Use Copy on the selected instructions.");
    }
}
function pickPlan(){
    if(native)return native.pickPlan();
    const el=document.createElement("input");
    el.type="file";el.accept=".json,.txt,application/json,text/plain";
    el.onchange=async()=>{
        const file=el.files[0];if(!file)return;
        if(file.size>262144)return formError("Choose a plan smaller than 256 KB.");
        try{readPlan(await file.text())}catch{formError("Couldn’t read this file. Try pasting its contents.")}
    };
    el.click();
}
async function unpackPlanCode(code){
    const binary=atob(code.slice(3).replace(/[\s]/g,"").replace(/-/g,"+").replace(/_/g,"/"));
    const compressed=Uint8Array.from(binary,c=>c.charCodeAt(0));
    const reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    let n=0;
    const pieces=[];
    for(;;){
        const {done,value}=await reader.read();
        if(done)break;
        n+=value.length;
        if(n>262144){await reader.cancel();throw Error()}
        pieces.push(value);
    }
    return new Blob(pieces).text();
}
async function readPlan(input){
    if(!planDraft||modal!=="bring"||deferred)return;
    const current=planDraft;
    let raw=input;
    if(typeof input==="string"&&input.length<=262144&&input.trim().startsWith("K1.")){
        try{raw=await unpackPlanCode(input.trim())}
        catch{if(planDraft===current&&modal==="bring")formError("That code looks incomplete. Copy the whole code or choose the JSON file.");return}
    }
    if(current!==planDraft||modal!=="bring"||deferred)return;
    try{current.plan=PlanIO.parse(raw)}
    catch(e){return formError(e.message)}
    current.raw=raw;
    current.remove=untouched();
    current.existing=savedText;
    current.day=today();
    current.rows=PlanIO.analyse(current.plan,S,current.remove);
    current.ids=new Set(current.rows.flatMap((row,i)=>row.disabled||row.source==="optional"?[]:[i]));
    return reviewPlan();
}
window.readPlan=readPlan;
function planWhen(t){
    const repeat=t.repeat==="once"?longDate(t.start):freq(t);
    return repeat+" · "+clock(t.time)+" · "+t.minutes+" min";
}
function reviewPlan(){
    const {plan,rows,ids}=planDraft;
    let groups=new Map();
    for(const [i,r] of rows.entries()){
        const k=PlanIO.key(r.area);
        if(!groups.has(k))groups.set(k,{name:r.area,rows:[]});
        groups.get(k).rows.push({r,i});
    }
    const source={fixed:"Scheduled",suggested:"Suggested",optional:"Optional"};
    const row=({r,i})=>{
        const t=r.value;
        const why=r.past?"No upcoming dates":r.duplicate?"Already included":source[r.source];
        const more=[t.repeat!=="once"&&t.start>today()?"From "+t.start:"",t.until?"Until "+t.until:"",t.cue,...t.steps.map((step,n)=>n+1+". "+step),t.mini?"Small version · "+t.mini:""].filter(Boolean);
        return `<section class="importRow">
            <label><input type="checkbox" name="item" value="${i}" ${ids.has(i)?"checked":""} ${r.disabled?"disabled":""}>
            <span class="grow"><b>${esc(t.title)}</b>${sub(esc(planWhen(t)))}${sub(esc(why))}
            <span class="clash" id="hit${i}"></span></span></label>
            ${more.length?`<details><summary>Details</summary><p>${more.map(esc).join("<br>")}</p></details>`:""}</section>`;
    };
    const aside=plan.notes.length?`<details open class="planNotes"><summary>Notes for review</summary>${plan.notes.map(t=>`<p>${esc(t)}</p>`).join("")}</details>`:"";
    modalView("reviewPlan","Review plan",`${title(plan.name)}
        <p>${planCount(rows.length)} across ${planCount(groups.size,"area")}. Choose what to add. Times follow your phone’s clock. New reminders start off.</p>
        ${aside}
        ${untouched()?check("removeExamples","Remove unused examples",planDraft.remove,"Only the untouched starter routines will go."):""}
        <div class="actions">${btn("planAll","Select all","soft")}${btn("planNone","Clear selection","soft")}</div>
        <div id="planRows">${[...groups.values()].map(g=>`<h3 class="section">${esc(g.name)}</h3><div class="panel">${g.rows.map(row).join("")}</div>`).join("")}</div>
        <div class="planFooter"><div id="planStatus" class="sub" role="status"></div>
        <div class="actions">${btn("planBack","Back","text")}${btn("planAdd","Add selected","primary")}</div></div>`,"setup");
    updateReview();
}
function updateReview(){
    const d=planDraft;
    const examples=$('[name="removeExamples"]');
    if(examples&&d.remove!==examples.checked){
        d.remove=examples.checked;
        d.rows=PlanIO.analyse(d.plan,S,d.remove);
        for(const [i,r] of d.rows.entries())if(r.disabled)d.ids.delete(i);
        return reviewPlan();
    }
    d.ids=new Set([...document.querySelectorAll('#planRows input:checked:not(:disabled)')].map(e=>+e.value));
    const hits=PlanIO.clashes(d.rows,S,d.ids,d.remove);
    d.rows.forEach((r,i)=>$("#hit"+i).textContent=hits.has(i)?"Overlaps "+hits.get(i):"");
    const n=d.ids.size;
    $("#planStatus").textContent=hits.size?"Check the overlaps marked below each routine.":n?"Your notes and history stay as they are.":"Select routines to add. Existing matches are skipped.";
    const button=$('[data-act="planAdd"]');
    button.disabled=!n;
    button.textContent=n?"Add "+planCount(n):"Add selected";
}
function addPlan(){
    const d=planDraft;
    if(!d||!d.ids.size)return;
    if(d.existing!==savedText||d.day!==today()){importPlan(true);return formError("Your plan or date changed. Preview again before adding.")}
    let result;
    try{result=PlanIO.merge(S,d.plan,d.ids,d.remove,uid)}
    catch(e){return notice(e.message)}
    S=result.next;
    if(!persist()){render();return notice("Couldn’t save. Your original plan is unchanged.")}
    planDraft=null;
    go("today");
    notice("Added "+planCount(result.count));
}
document.addEventListener("change",e=>{
    if(modal==="reviewPlan"&&e.target.matches('#planRows input,[name="removeExamples"]'))updateReview();
});
document.addEventListener("submit",e=>{
    if(e.target.id!=="planTextForm")return;
    e.preventDefault();
    readPlan($("#planRaw").value);
});
