"use strict";
function logAction(k,status){
    const t=get(k);
    if(!t||t.date>today())return;
    const prev=S.logs[k],focus=S.focus;
    if(status==="toggle")status=closed(t.log)?"open":"done";
    const l={...t.log,status};
    delete l.held;
    if(finished(l))Object.assign(l,{title:t.title,area:t.area,when:Date.now()});
    else {delete l.title;delete l.area;delete l.when;}
    S.logs[k]=l;
    if(S.focus?.key===k)S.focus=null;
    const gain=finished(l)&&!finished(t.log)&&!S.settings.hideJourney&&!S.journey?.plain?" · +10 XP":"";
    closeView();commit(({open:"Reopened",done:"Checked off",mini:"Small step recorded",skip:"Skipped for this day"})[status]+gain,()=>{
        if(prev)S.logs[k]=prev;else delete S.logs[k];
        if(focus?.key===k&&!S.focus)S.focus=focus;
        closeView();commit();
    });
}
function start(k,force=false,short=false){return switchToTask(k,force,short)}
function remaining(f){return Math.max(0,f.end?f.end-Date.now():f.left)}
function tick(){
    const f=S.focus;
    if(!f)return;
    let left=remaining(f),s=Math.ceil(left/1000);
    document.querySelectorAll(".timer").forEach(el=>el.textContent=s&&S.settings.hideTimer?(f.end?"In focus":"Paused"):s?pad(Math.floor(s/60))+":"+pad(s%60):"Time’s up");
    if(modal==="focus"){
        $(".dial")?.style.setProperty("--percent",Math.min(100,100*left/f.duration)+"%");
        if(!s&&$("#pauseTimer"))showFocus();
    }
}
function showFocus(){
    const f=S.focus,t=get(f?.key);
    if(!t){S.focus=null;closeView();return commit()}
    let s=remaining(f),i=t.steps.findIndex((_,j)=>!t.log.steps?.includes(j)),checked=t.log.steps?.length||0;
    if(!s)return finishReview();
    let now=new Date(),later=atMin(now.getHours()*60+now.getMinutes());
    let next=t.date===today()?schedule(S,t.date).find(x=>x.id!==t.id&&!closed(x.log)&&!x.log.held&&x.time&&x.time>later):null;
    let one=i>=0?t.steps[i]:t.steps.length?"All steps checked":t.cue||t.title;
    const plain=S.settings.plain;
    const end=new Date(f.end);
    const muted=f.end&&s&&S.settings.alerts&&inQuiet(S.settings,atMin(end.getHours()*60+end.getMinutes()));
    const main=`<div class="center">
        ${!plain?sprite(area(t.area).icon,36):""}${title(t.title,2)}
        ${sub(s?f.end?"In focus":"Paused":"Take a moment to finish or switch.")}
        ${muted?sub("Quiet hours will mute the timer alert."):""}
        <div class="dial${S.settings.hideTimer?" hiddenTime":""}"><div class="timer"></div></div>
        <div class="actions">${s?btn("pause",icon(f.end?"pause":"play",16)+(f.end?"Pause":"Continue"),"soft","","",'id="pauseTimer"'):""}${btn("extend","+5 min","soft")}</div>
        </div><div class="focusCue">${sub(t.steps.length?checked+" of "+t.steps.length+" steps":"Starting cue")}
        ${title(one,3)}${i>=0?btn("focusStep",icon("check",17)+"Step done","soft wide",t.key+"|"+i):""}</div>
        ${btn("finishSession","Finish session","primary wide",t.key)}
        ${btn("holdTask","Pause & set aside","soft wide",t.key)}
        ${t.mini?btn("tiny","Count the small version","text wide",t.key)+sub(esc(t.mini)):""}
        ${next?`<p class="inset">Later · ${clock(next.time)} · ${esc(next.title)}</p>`:""}
        ${btn("park",icon("journal",17)+"Save a thought for later","text wide")}
        ${t.steps.length?`<details><summary>All steps</summary>${checklist(t,true)}</details>`:""}
        ${btn("stop","Stop timer & leave open","text wide")}`;
    modalView("focus","Focus",main,"focus");
    tick();
}
function updateStep(v,inFocus){
    const [k,index]=v.split("|"),n=+index,l=S.logs[k]??={},set=new Set(l.steps||[]);
    if(set.has(n))set.delete(n);else set.add(n);
    l.steps=[...set];commit();
    if(inFocus)showFocus();else detail(k);
}
function readBackup(raw){
    staged=null;
    try{
        const o=JSON.parse(raw);
        if(o?.format===PlanIO.format&&!unreadable){importPlan();return readPlan(raw)}
        if(new TextEncoder().encode(raw).length>8000000||!validBackup(o))throw Error();
        o.focus=null;
        staged=o;
        ask("Replace local data?",`This backup contains ${o.areas.length} areas and ${o.tasks.length} routines. Restoring replaces all current plans, settings and history. Active timers stop.${o.settings.alerts||o.settings.card||o.settings.daily?" This plan uses reminders. Android may ask for permission.":""}`,"restore","","Restore");
    }catch{notice("This isn’t a valid kotsukotsu backup.")}
}
function backup(write){
    if(native)return native.backup(write);
    const el=document.createElement(write?"a":"input");
    if(write){
        el.href=URL.createObjectURL(new Blob([savedText],{type:"application/json"}));
        el.download="kotsukotsu-"+today()+".json";
        setTimeout(()=>URL.revokeObjectURL(el.href),10000);
    }else{
        el.type="file";el.accept="application/json";
        el.onchange=async()=>{if(el.files.length)readBackup(await el.files[0].text())};
    }
    el.click();
}
function setSchedule(id,prop){
    let t=original(id);
    if(S.focus?.key.startsWith(t.id+"@"))S.focus=null;
    revise(S,t,{...t,[prop]:!t[prop],sample:false});
    closeView();commit("Schedule updated");
}
function clearSamples(){
    const removed=new Set(S.tasks.filter(t=>t.sample).map(t=>t.id));
    S.tasks=S.tasks.filter(t=>!t.sample);
    for(let k of Object.keys(S.logs))if(removed.has(k.split("@")[0]))delete S.logs[k];
    for(let k of removed)delete S.versions[k];
    if(S.focus&&removed.has(S.focus.key.split("@")[0]))S.focus=null;
    closeView();commit("Starter routines cleared");
}
// Keep the actual form nodes alive so cancelling a dismissal also preserves selection and scroll.
let deferred=null;
function protectDraft(next,skip=false,review=false){
    if(deferred)return true;
    const form=$("#overlay form");
    if(!review&&(!form||(!form.dataset.dirty&&!(modal==="guide"&&wizard?.t&&wizard.stage===3&&!skip))))return false;
    deferred=next;
    const sheet=$(".sheet");
    sheet.inert=true;
    sheet.insertAdjacentHTML("afterend",`<section id="discardPanel" class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="discardTitle"><div class="inner"><h2 id="discardTitle">Discard your changes?</h2><p>These edits haven’t been saved.</p>${btn("continueEdit","Keep editing","primary wide")}${btn("discard","Discard changes","text wide")}</div></section>`);
    $('[data-act="continueEdit"]').focus();
    return true;
}
function resolveDraft(discard){
    const next=deferred;
    deferred=null;
    $("#discardPanel")?.remove();
    $(".sheet").inert=false;
    if(discard){next?.()}else $("#sheet-heading")?.focus({preventScroll:true});
}
function markEdited(){const form=$("#overlay form");if(form)form.dataset.dirty="1"}
document.addEventListener("input",markEdited);
document.addEventListener("change",markEdited);
function dispatch(act,v,confirmed=false){
    if(deferred)return resolveDraft(act==="discard");
    if(act.startsWith("jr"))return JourneyUI.act(act.slice(2),v,confirmed);
    const exits=["close","outside","guide","guideBack","pace","templates","archive","pauseTask","samples","pattern","clearJournal","journal","import","bring","planFile","imports"];
    if(!confirmed&&exits.includes(act)&&!(act==="outside"&&modal==="guide")&&protectDraft(()=>dispatch(act,v,true),act==="guideBack"&&wizard?.stage===3))return;
    switch(act){
        case "outside":case "close":
            if(modal==="bring")return leavePlan();
            if(modal==="reviewPlan")return importPlan(true);
            if(modal==="guide")return act==="outside"?null:skipGuide();
            return modal==="parking"?showFocus():closeView();
        case "bring":return importPlan();
        case "copyPrompt":return copyPlanPrompt();
        case "planFile":return pickPlan();
        case "planBack":return importPlan(true);
        case "planAll":case "planNone":
            document.querySelectorAll('#planRows input:not(:disabled)').forEach(el=>el.checked=act==="planAll");
            return updateReview();
        case "planAdd":return addPlan();
        case "imports":return showImports();
        case "planRemove":return removePlan(v,false);
        case "planRemoveConfirmed":return removePlan(v,true);
        case "guide":return guide();
        case "guideBack":return guideBack();
        case "guidePick":return pickGuide(v);
        case "guideKeep":return guidePrompts();
        case "guideBlank":return startEmpty();
        case "guideSkip":return skipGuide();
        case "dismissCoach":S.coach=false;return commit();
        case "hintEdit":S.coach=false;commit();return taskEditor(original(v));
        case "unhide":native?.unhide();return notice("Card restored for today");
        case "undo":{let back=undo;undo=null;snack.innerHTML="";return back?.()}
        case "nav":return go(v);
        case "calendar":return go("plan",day);
        case "date":day=v;return render();
        case "dateFromHistory":return go("today",v);
        case "mode":mode=v;return render();
        case "span":span=+v;return render();
        case "month":{
            const d=date(day);d.setDate(1);d.setMonth(d.getMonth()+Number(v));day=iso(d);return render();
        }
        case "jump":return modalView("jump","Choose date",form("jumpForm",field("Date","date",day,"date",'min="1900-01-01" max="2199-12-31" required'),"Show day"));
        case "settings":return settings();
        case "permission":return native?.request();
        case "precision":return native?.precision();
        case "short":return start(v,false,true);
        case "once":markEdited();$("#taskForm").elements.repeat.value="once";updateEditor();return notice("Scheduled once");
        case "later":{
            markEdited();
            const then=new Date(Date.now()+Number(v)*60000),f=$("#moveForm");
            f.elements.date.value=iso(then);
            f.elements.time.value=atMin(then.getHours()*60+then.getMinutes());
            return;
        }
        case "view":return showDayOptions();
        case "pace":return choosePace();
        case "showall":
            if(pace()==="rest")S.pace.mode="light";
            else if(pace()==="focus")S.pace.mode="normal";
            S.settings.single=false;return commit();
        case "samples":return modalView("samples","Starter routines",`<p>Try these examples, edit them in Plan, or start fresh. Saving your edits makes a routine your own.</p>${btn("keep","Keep this plan","primary wide")}${btn("library","Edit routines","soft wide")}${btn("removeAsk","Clear unedited examples","text wide")}`);
        case "library":go("plan");mode="routines";return render();
        case "removeAsk":return ask("Clear starter routines?","This removes the unedited examples and their check-ins. It keeps your own routines, areas and notes.","remove","","Clear");
        case "remove":return clearSamples();
        case "add":return taskEditor();
        case "edit":return taskEditor(original(v));
        case "template":{let t=fromTemplate(+v,newDay());t.area=areaId||filter||t.area;return taskEditor(t)}
        case "templates":return showTemplates();
        case "archive":return setSchedule(v,"archived");
        case "pauseTask":return setSchedule(v,"paused");
        case "detail":return detail(v);
        case "toggle":return S.focus?.key===v?finishReview():logAction(v,"toggle");
        case "finishSession":return finishReview();
        case "completeSession":return logAction(v,"done");
        case "holdTask":return holdTask(v);
        case "releaseHold":delete S.logs[v].held;closeView();return commit("Task is open again");
        case "continueSession":if(S.focus&&!S.focus.end)S.focus.end=Date.now()+S.focus.left;commit();return showFocus();
        case "tiny":return logAction(v,"mini");
        case "skip":return logAction(v,"skip");
        case "reschedule":return move(v);
        case "start":return start(v);
        case "switch":case "switchShort":return start(v,true,act==="switchShort");
        case "resume":return showFocus();
        case "pause":{
            let f=S.focus;
            if(f.end){f.left=remaining(f);f.end=0}else f.end=Date.now()+f.left;
            commit();return showFocus();
        }
        case "extend":{
            let f=S.focus;f.duration+=300000;
            if(f.end||!f.left)f.end=Math.max(f.end,Date.now())+300000;else f.left+=300000;
            commit();return showFocus();
        }
        case "stop":S.focus=null;closeView();return commit("Timer stopped");
        case "focusStep":case "step":return updateStep(v,act==="focusStep");
        case "area":tab="areas";areaId=v;page.scrollTop=0;return render();
        case "allareas":return go("areas");
        case "areaedit":return areaEditor(v);
        case "story":return showStory();
        case "pattern":return pattern(v);
        case "park":return parkingNote();
        case "keep":S.tasks.forEach(t=>t.sample=false);closeView();return commit("Plan kept");
        case "journal":return journal(v);
        case "clearJournal":return ask("Remove reflection?","This deletes the note and energy level for this day.","removeJournal",v,"Remove");
        case "removeJournal":delete S.journal[v];closeView();return commit("Reflection cleared");
        case "export":case "import":return backup(act==="export");
        case "restore":
            if(staged){
                const prior=S,locked=unreadable;
                S=staged;migrateGuide(S);S.guided=true;delete S.newInstall;staged=null;unreadable=false;undo=null;
                if(locked)savedText="";
                if(!persist(true)){
                    S=prior;unreadable=locked;if(locked)savedText=native?native.load():localStorage.getItem(storeKey);
                    go("today");notice("Restore failed. Your saved file hasn’t changed.");return;
                }
                go("today");
                notice(S.settings.alerts||S.settings.card||S.settings.daily?"Restored. Turn off reminders in any old copy.":"Backup restored");
                requestChannels();
            }
            return;
    }
}
document.addEventListener("click",e=>{
    let b=e.target.closest("[data-act]");
    if(!b||b.disabled||b.id==="veil"&&b!==e.target)return;
    if(b.dataset.act!=="undo"){snack.innerHTML="";undo=null}
    dispatch(b.dataset.act,b.dataset.v);
});
document.addEventListener("submit",saveForm);
document.addEventListener("change",e=>{
    if(e.target.id==="filter"){filter=e.target.value;render()}
    if(modal==="edit")updateEditor();
    if(modal==="guide"&&e.target.name==="repeat")$("#weekdays").hidden=e.target.value!=="weekly";
    if(modal==="settings")quietList();
    if(e.target.name==="daily"){
        $("#dailyTime").hidden=!e.target.checked;
        $("#dailyTime input").disabled=!e.target.checked;
    }
});
window.kotsuBack=function(confirmed=false){
    if(deferred){resolveDraft(false);return true}
    if(!confirmed&&protectDraft(()=>window.kotsuBack(true),modal==="guide"&&wizard?.stage===3))return true;
    if(modal==="reviewPlan")importPlan(true);
    else if(modal==="bring")leavePlan();
    else if(modal==="guide")guideBack();
    else if(modal==="journey")JourneyUI.back();
    else if(modal==="parking")showFocus();
    else if(modal)closeView();
    else if(tab==="areas"&&areaId)go("areas");
    else if(tab!=="today"||day!==today())go("today");
    else return false;
    return true;
};
document.addEventListener("keydown",e=>{if(e.key==="Escape")window.kotsuBack()});
window.openReminder=(k,begin=false,confirmed=false)=>{
    if(!confirmed&&protectDraft(()=>window.openReminder(k,begin,true),false,modal==="reviewPlan"))return;
    if(begin&&get(k)&&!closed(get(k).log)&&k.slice(-10)===today()&&!S.focus){go("today");return start(k)}
    if(S.focus?.key===k)return showFocus();
    if(get(k)){go("today",k.slice(-10));detail(k)}
};
window.readBackup=readBackup;
window.resumeApp=()=>{
    if($("#lastExport")&&native)$("#lastExport").textContent=exportDate();
    if($("#exact")&&native)$("#exact").innerHTML=timing();
    if($("#channelStatus"))$("#channelStatus").innerHTML=channelStatus();
    if(lastDay!==today()){
        if(day===lastDay)day=today();
        lastDay=today();
    }
    render();
};
document.addEventListener("visibilitychange",()=>{if(!document.hidden)window.resumeApp()});
let lastMinute=new Date().getMinutes();
setInterval(()=>{
    tick();
    const minute=new Date().getMinutes();
    if(minute!==lastMinute){
        lastMinute=minute;
        if(lastDay!==today()||!modal&&tab==="today"&&day===today()&&page.scrollTop===0)window.resumeApp();
    }
},1000);
render();
if(!failed&&!S.guided&&!S.focus)guide();
