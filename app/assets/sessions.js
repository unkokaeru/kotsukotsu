"use strict";
function saveHeld(f){
    const log=S.logs[f.key]??={};
    log.held={duration:f.duration,left:Math.min(f.duration,remaining(f))};
    if(S.focus?.key===f.key)S.focus=null;
}
function holdTask(k){
    const t=get(k);
    if(!t||closed(t.log)||t.log.held)return;
    const duration=t.minutes*60000;
    saveHeld(S.focus?.key===k?S.focus:{key:k,duration,left:duration,end:0});
    go("today");commit("Paused. Find it under Set aside.");
}
function heldList(){
    const held=Object.entries(S.logs).filter(([,l])=>l.held).map(([k])=>get(k)).filter(Boolean);
    if(!held.length)return "";
    return `<section class="held"><h3 class="section">Set aside · ${held.length}</h3><div class="list">${held.map(t=>{
        const f=t.log.held;
        const time=S.settings.hideTimer?"Paused":f.left?Math.ceil(f.left/60000)+" min left":"Review session";
        return `<div class="heldRow">${btn("detail",`<div class="grow"><b>${esc(t.title)}</b>${sub((t.date===today()?"":fmt(t.date)+" · ")+time)}</div>`,"itemMain",t.key)}${btn("start",f.left?"Resume":"Review","soft",t.key,"Resume "+t.title)}</div>`;
    }).join("")}</div></section>`;
}
function finishReview(){
    const f=S.focus,t=get(f?.key);
    if(!t)return;
    const left=Math.min(remaining(f),f.duration);
    const small=t.mini?btn("tiny","I did the small version","soft wide",t.key)+sub(esc(t.mini)):"";
    const steps=t.steps.length?sub((t.log.steps||[]).length+" of "+t.steps.length+" steps checked"):"";
    modalView("outcome",left?"Finish session":"Time’s up",`<div class="outcome">
        <div class="feature">${badge(area(t.area).icon)}<div class="grow"><h3>${esc(t.title)}</h3>${steps}</div></div>
        <h2>Did you finish?</h2>
        <p>${left?"The timer is paused. ":""}Your checked steps are saved.</p>
        ${btn("completeSession","Yes, mark it done","primary wide",t.key)}${small}
        ${btn("stop","Not yet · leave it open","outline wide")}
        ${left?btn("holdTask","Pause & set aside","soft wide",t.key)+btn("continueSession","Keep going","text wide"):btn("extend","Keep going for 5 min","soft wide")}
        </div>`);
    if(f.end&&left){
        f.end=0;f.left=left;
        if(!commit())closeView();
    }
}
function switchToTask(k,force,short){
    const t=get(k);
    if(!t||closed(t.log)||t.date>today())return;
    if(S.focus?.key===k)return showFocus();
    if(S.focus&&!force)return ask("Switch focus?","Your current task will wait under Set aside with its timer and steps saved.",short?"switchShort":"switch",k,"Pause & switch");
    if(S.focus)saveHeld(S.focus);
    const saved=t.log.held,duration=saved?.duration||(short?2:t.minutes)*60000;
    if(saved)delete t.log.held;
    S.focus={key:k,duration,end:Date.now()+(saved?.left??duration),left:0};
    if(commit())showFocus();
}
