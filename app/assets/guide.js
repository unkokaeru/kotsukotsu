"use strict";
// No routine or permission changes until the last page is confirmed.
let wizard;
function untouched(){
    return S.tasks.length>0&&S.tasks.every(t=>t.sample)&&!Object.keys(S.logs).length&&!S.focus;
}
function guide(){
    wizard={stage:1,replace:untouched(),t:null};
    const first=S.newInstall&&!S.guided;
    const options=templates.map(([a,h],i)=>btn("guidePick",sprite(area(a).icon,24)+esc(h),"pick",i));
    const intro=first?"What would you like to try?":"Want to add a routine?";
    const explain=wizard.replace?first?"Choose a routine to edit, bring in a plan or start with an empty day.":"Choose a routine to replace the five untouched examples, or keep them all.":"Keep everything you’ve logged. You can add one routine or go straight to reminders.";
    modalView("guide","Getting started",`<div class="scene"></div>
        <div class="eyebrow">Step 1 of 3 · Your plan</div>
        <h2>${intro}</h2><p>${explain}</p>
        ${!first?btn("guideKeep","Keep my plan & set reminders","primary wide"):""}
        <div class="picks">${options.slice(0,4).join("")}</div>
        <details><summary>More routines</summary><div class="picks">${options.slice(4).join("")}</div>
        ${first?btn("guideKeep","Use the five examples","soft wide"):""}</details>
        ${btn("guidePick",icon("plus",18)+"Write my own",first?"primary wide":"soft wide","own")}
        ${btn("bring","Import a plan","soft wide")}
        ${first&&wizard.replace?`<div class="actions">${btn("guideBlank","Start empty","text")}${btn("guideSkip","Try examples","text")}</div>`:btn("guideSkip","Maybe later","text wide")}`,"setup");
}
function startEmpty(){
    if(!S.newInstall||S.guided||!untouched())return guide();
    S.tasks=[];
    S.guided=true;
    delete S.newInstall;
    if(!persist()){render();return notice("Couldn’t save. Your plan is unchanged.")}
    go("today");
}
function pickGuide(v){
    wizard.t=v==="own"?task(S.areas[0].id):fromTemplate(+v);
    if(!S.areas.some(a=>a.id===wizard.t.area))wizard.t.area=S.areas[0].id;
    guideTask();
}
function guideTask(){
    const t=wizard.t;
    wizard.stage=2;
    const body=`<div class="eyebrow">Step 2 of 3 · Make it yours</div>
        <h2>How will you start?</h2>
        ${field("Routine","title",t.title,"text",'required maxlength="80" placeholder="e.g. Practise guitar"')}
        ${field("First step","step",t.steps[0]||t.mini,"text",'maxlength="160" placeholder="e.g. Pick up my guitar"',"This will be the first instruction when you tap Start.")}
        ${field("Time · optional","time",t.time,"time")}
        <details><summary>More options · ${esc(area(t.area).name)} · ${t.minutes} min</summary>
        ${field("Start cue · optional","cue",t.cue,"text",'maxlength="160" placeholder="After I finish breakfast"')}
        ${field("Small version","mini",t.mini,"text",'maxlength="160" placeholder="e.g. Play one chord"',"On a hard day you can count this instead.")}
        ${selectField("Life area","area",areaOptions(t.area))}
        ${field("Minutes","minutes",t.minutes,"number",'min="1" max="1440" required inputmode="numeric"')}
        </details>
        ${selectField("Repeat","repeat",opts([["daily","Every day"],["weekly","Choose days"],["once","Today only"]],t.repeat))}
        ${weekdayPicker(t)}
        ${t.steps.length>1?sub("Then · "+t.steps.slice(1).map(esc).join(" → ")):""}
        ${sub("To change the steps or repeat days later, tap the title and choose Edit routine.")}`;
    modalView("guide","Your routine",form("guideTask",body,"Choose reminders")+btn("guideBack","Back","text wide"),"setup");
}
function saveGuideTask(v,days){
    if(v.repeat==="weekly"&&!days.length)return formError("Pick at least one day.");
    if(!v.title.trim())return formError("Give your routine a name.");
    let t=wizard.t;
    if(!v.step.trim()&&t.steps.length>1)return formError("Enter the step you want to start with.");
    const steps=[v.step.trim(),...t.steps.slice(1)].filter(Boolean);
    Object.assign(t,{title:v.title.trim(),area:v.area,time:v.time,cue:v.cue.trim(),mini:v.mini.trim(),minutes:+v.minutes,steps,repeat:v.repeat,days});
    guidePrompts();
}
function inQuiet(p,time){return p.quiet&&(p.from<p.to?time>=p.from&&time<p.to:time>=p.from||time<p.to)}
function returnControls(p){
    return `${check("card","Up next card",p.card,"One silent notification follows your next step. Tap Start or hide it for today.")}
        ${check("daily","Daily nudge",p.daily,"One reminder if you still have plans and haven’t ticked anything off. Skips focus time.")}
        <div id="dailyTime" ${p.daily?"":"hidden"}>${field("Nudge time","dailyAt",p.dailyAt,"time",p.daily?"required":"required disabled")}</div>`;
}
function channelStatus(){
    if(!native)return sub("Notifications are available in the Android app.");
    let blocked=(S.settings.card&&!native.cardAllowed())||((S.settings.alerts||S.settings.daily)&&!native.allowed());
    return (blocked?sub("Some notifications are blocked in Android. Check the app permission and channels."):"")+
        btn("permission",blocked?"Allow in Android":"Android notification settings","text")+
        (native.cardHidden()&&S.settings.card?btn("unhide","Show today’s card again","text wide"):"");
}
function requestChannels(){
    if(!native)return;
    const p=S.settings;
    if((p.card&&!native.cardAllowed())||((p.alerts||p.daily)&&!native.allowed()))native.request();
}
function guidePrompts(){
    wizard.stage=3;
    const p=S.settings,t=wizard.t;
    const body=`<div class="eyebrow">${t?"Step 3 of 3":"Last step"} · Reminders</div>
        <h2>What would help you remember?</h2>
        <p>Try the silent card first. If it fades into the background, add a daily nudge.</p>
        <div class="preview">${sprite("leaf",22)}<div class="grow"><small>Up next · Preview</small><b>${esc(t?.title||choose(schedule(S,today()),S.focus,today())?.title||"Your next routine")}</b>
        ${sub(esc(t?.steps[0]||"Tap to open your routine"))}</div></div>
        ${returnControls(p)}
        ${t?.time?check("remind","At "+clock(t.time),!!t.remind,"Also turns on alerts for focus timers and any other reminders you’ve set."):""}
        <p class="sub">${p.quiet?"Quiet hours · "+clock(p.from)+" to "+clock(p.to)+". ":""}Android can delay alerts. You can leave these off and change them later in Settings.</p>`;
    modalView("guide","Reminders",form("guidePrompt",body,t?"Save my routine":"Go to Today")+btn("guideBack","Back","text wide"),"setup");
}
function finishGuide(v){
    const t=wizard.t,p=S.settings;
    if(v.daily&&inQuiet(p,v.dailyAt))return formError("Choose a time outside quiet hours.");
    if(v.remind&&inQuiet(p,t.time))return formError("That time is inside quiet hours. Go back to change it, or turn off the timed alert.");
    p.card=!!v.card;p.daily=!!v.daily;p.dailyAt=v.dailyAt||p.dailyAt;
    if(t){
        if(wizard.replace&&untouched())S.tasks=[];
        t.remind=!!v.remind;
        if(t.remind)p.alerts=true;
        t.start=today();
        S.tasks.push(t);
    }
    S.guided=true;delete S.newInstall;
    S.coach=t?.id||"tour";
    if(!persist()){render();return formError("Couldn’t save. Check storage and try again.")}
    go("today");requestChannels();
}
function guideBack(){
    if(wizard.stage===3&&wizard.t)return guideTask();
    if(wizard.stage>1)return guide();
    skipGuide();
}
function skipGuide(){
    S.guided=true;delete S.newInstall;
    closeView();commit("Find Guided setup in Settings");
}
function coach(){
    const blocked=native&&((S.settings.card&&!native.cardAllowed())||((S.settings.daily||S.settings.alerts)&&!native.allowed()));
    if(!S.coach)return blocked?`<aside class="coach panel">${channelStatus()}</aside>`:"";
    const t=original(S.coach);
    const next=t&&!occurs(t,today())&&!t.archived&&!t.paused?range(t.start>today()?t.start:add(today(),1),367).find(d=>occurs(t,d)):null;
    const head=t?"“"+t.title+"” is in your plan":"A quick tour";
    return `<aside class="coach panel">${line(title(head,3),ib("dismissCoach","close","Dismiss quick tour"))}
    ${next?sub("Next on "+longDate(next)+"."):""}
    <p>Tap a title to edit it, <b>Start</b> to see the steps or <b>Done</b> to tick it off.</p>
    ${blocked?channelStatus():""}
    <div class="actions">${t?btn("hintEdit","Edit routine","soft",t.id):btn("library","Edit my plan","soft")}${btn("dismissCoach","Got it","primary")}</div></aside>`;
}
