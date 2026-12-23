"use strict";
function field(label,id,value="",type="text",attr="",hint=""){
    return `<label class="field">${esc(label)}<input name="${id}" type="${type}" value="${esc(value)}" ${attr}>${hint?sub(esc(hint)):""}</label>`;
}
function selectField(label,id,options){
    return `<label class="field">${esc(label)}<select name="${id}">${options}</select></label>`;
}
function check(id,label,on,hint=""){
    return `<label class="switch"><div class="grow">${esc(label)}${hint?sub(esc(hint)):""}</div><input type="checkbox" name="${id}" ${on?"checked":""}></label>`;
}
const submit=x=>`<button type="submit" class="primary wide">${esc(x)}</button>`;
const form=(id,html,label="Save")=>`<form id="${id}" autocomplete="off">${html}<p class="error" role="alert" hidden></p>${submit(label)}</form>`;
const formError=text=>{let el=$(".error");el.hidden=false;el.textContent=text;el.scrollIntoView({block:"center"})};
function showTemplates(){
    modalView("templates","Pick a starting point",sub("Change any part before saving.")+`<div class="list">${templates.map(([a,title,time,min],i)=>btn("template",badge(area(a).icon)+`<div class="grow"><b>${esc(title)}</b>${sub(min+" min · "+esc(area(a).name))}</div>`+icon("right",20),"itemMain wide",i)).join("")}</div>`);
}
function weekdayPicker(t){
    return `<div id="weekdays" role="group" aria-label="Days of the week" ${t.repeat==="weekly"?"":"hidden"}><div class="field">Days of the week</div><div class="days">${[1,2,3,4,5,6,0].map(n=>`<label><input type="checkbox" aria-label="${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][n]}" name="days" value="${n}" ${t.days.includes(n)?"checked":""}><span>${week[n].slice(0,2)}</span></label>`).join("")}</div></div>`;
}
function newDay(){return tab==="today"||tab==="plan"?day:today()}
function taskEditor(t=null){
    let edit=t&&original(t.id);
    draft=t||task(areaId||filter||S.areas[0].id,newDay());
    t=draft;
    let repeat=selectField("Repeat","repeat",opts([["daily","Daily"],["weekly","Choose weekdays"],["interval","Every few days"],["monthly","Monthly"],["once","Just once"]],t.repeat));
    let dow=weekdayPicker(t);
    const backupHint=editingHint(t);
    let body=(edit?backupHint+btn("pattern",icon("chart",16)+"Routine history","text",t.id):line(btn("templates",sprite("star",17)+"Use a template","text"),btn("once","Just once","text")))+
        field("What will you do?","title",t.title,"text",'required maxlength="80" placeholder="e.g. Study for my exam"')+
        selectField("Life area","area",areaOptions(t.area))+
        `<div class="pair">${field("Time · optional","time",t.time,"time")}${field("Minutes","minutes",t.minutes,"number",'min="1" max="1440" required inputmode="numeric"')}</div>`+
        repeat+dow+`<div id="interval">${field("Repeat every N days","every",t.every,"number",'min="1" max="365" inputmode="numeric" required')}</div>
        <div class="pair">${field("Start date","start",t.start,"date",'min="1900-01-01" max="2199-12-31" required')}<div id="until">${field("End · optional","until",t.until,"date",'max="2199-12-31"')}</div></div>
        <div id="monthly">${sub("Shorter months use their last day.")}</div>
        <h3 class="section">Make it easier to start</h3>
        ${field("Start cue","cue",t.cue,"text",'maxlength="160" placeholder="After I make my coffee…"')}
        ${S.settings.hideJourney?"":field("Skill · optional","skill",t.skill||"","text",'maxlength="60" placeholder="e.g. Playing piano"',"Matching skill names combine practice across routines and paths.")}
        ${field("Small version","mini",t.mini,"text",'maxlength="160" placeholder="Read a single paragraph"',"You can count this on a light day.")}
        <label class="field">Steps · one per line<textarea name="steps" rows="3" maxlength="3000" placeholder="Open my notes&#10;Review one page&#10;Try a practice question">${esc(t.steps.join("\n"))}</textarea></label>
        ${check("remind","Remind me",t.remind,"At the scheduled time, outside quiet hours.")}
        <div id="alertOptions"><div role="status" id="muted"></div>${selectField("Transition warning","lead",opts([[0,"None"],[5,"5 minutes before"],[10,"10 minutes before"],[15,"15 minutes before"],[30,"30 minutes before"]],t.lead))}${check("follow","One follow-up",t.follow,"15 minutes later if still open.")}${sub("Android can delay alerts. Manage quiet hours in Settings.")}</div>`;
    const controls=edit?`<div class="actions">${!t.archived?btn("pauseTask",t.paused?"Resume schedule":"Pause schedule","soft",t.id):""}${btn("archive",t.archived?"Restore":"Archive","soft",t.id)}</div>`:"";
    modalView("edit",edit?"Edit routine":"New routine",form("taskForm",body,edit?"Save changes":"Add to plan")+controls);
    updateEditor();
}
function editingHint(t){
    return sub(t.archived?"Archived. Restore to return it to your plan.":t.paused?"Paused. Resume to schedule again.":"Edits apply from today. Past check-ins stay in your history.");
}
function quietNote(t,p=S.settings){
    if(!t.remind||!t.time||!p.quiet)return "";
    if(inQuiet(p,t.time))return "Quiet hours mute this reminder.";
    const muted=[];
    if(+t.lead&&inQuiet(p,atMin((1440+toMin(t.time)-t.lead)%1440)))muted.push("the advance warning");
    if(t.follow&&inQuiet(p,atMin((toMin(t.time)+15)%1440)))muted.push("the follow-up");
    return muted.length?"Quiet hours mute "+muted.join(" and ")+".":"";
}
function quietList(){
    const form=$("#settingsForm");
    if(!form)return;
    const p=Object.fromEntries(new FormData(form));
    const muted=S.tasks.filter(t=>!t.archived&&!t.paused&&(!t.until||t.until>=today())&&(t.repeat!=="once"||t.start>=today())&&quietNote(t,p));
    $("#mutedList").innerHTML=p.alerts&&muted.length?`<p class="inset">Quiet hours will silence some alerts for ${muted.map(t=>esc(t.title)).join(", ")}.</p>`:"";
}
function updateEditor(){
    let f=$("#taskForm");
    if(!f)return;
    const rep=f.elements.repeat.value;
    $("#weekdays").hidden=rep!=="weekly";
    $("#interval").hidden=rep!=="interval";
    f.elements.every.disabled=rep!=="interval";
    $("#until").hidden=rep==="once";
    $("#monthly").hidden=rep!=="monthly";
    $("#alertOptions").hidden=!f.elements.remind.checked;
    const warning=quietNote(Object.fromEntries(new FormData(f)));
    $("#muted").innerHTML=warning?`<p class="inset">${warning}</p>`:"";
}
function saveTask(data){
    const v=Object.fromEntries(data),days=data.getAll("days").map(Number),t=draft,old=original(t.id);
    let steps=v.steps.split("\n").map(x=>x.trim()).filter(Boolean);
    if(!v.title.trim())return formError("Give this routine a name.");
    if(v.repeat==="weekly"&&!days.length)return formError("Pick at least one day.");
    if(v.repeat!=="once"&&v.until&&v.until<v.start)return formError("The end date needs to be on or after the start.");
    if(v.remind&&!v.time)return formError("Choose a time for this reminder.");
    if(v.remind&&inQuiet(S.settings,v.time))return formError("This time falls in quiet hours. Change the time, turn off the reminder or adjust quiet hours in Settings.");
    if(steps.length>30||steps.some(x=>x.length>160))return formError("Use up to 30 steps of 160 characters each.");
    let item={...t,...(v.skill===undefined?{}:{skill:v.skill.trim()}),title:v.title.trim(),area:v.area,start:v.start,time:v.time,minutes:+v.minutes,
        until:v.repeat==="once"?"":v.until,repeat:v.repeat,days,every:+v.every||2,cue:v.cue.trim(),mini:v.mini.trim(),steps,
        remind:!!v.remind,lead:+v.lead,follow:!!v.follow,sample:false};
    if(old){
        revise(S,old,item);
        for(let [k,l] of Object.entries(S.logs)){
            if(!k.startsWith(t.id+"@")||k.slice(-10)<today()||finished(l))continue;
            if(old.time!==item.time)delete l.time;
            if(JSON.stringify(old.steps)!==JSON.stringify(item.steps))delete l.steps;
        }
        if(S.focus?.key.startsWith(t.id+"@")&&!occurs(item,S.focus.key.slice(-10)))S.focus=null;
    }else S.tasks.push(item);
    const enable=item.remind&&(!S.settings.alerts||!native?.allowed());
    if(item.remind&&!old?.remind)S.settings.alerts=true;
    const clash=item.time&&schedule(S,item.start).find(x=>x.id!==item.id&&x.time&&!closed(x.log)&&occurs(item,item.start)&&toMin(x.time)<toMin(item.time)+item.minutes&&toMin(item.time)<toMin(x.time)+x.minutes);
    if(tab==="plan"&&mode==="calendar"&&!old){day=item.start;filter="";}
    if(tab==="today"&&!old&&!occurs(item,day)){tab="plan";day=item.start;page.scrollTop=0}
    if(tab==="plan"&&filter&&filter!==item.area)filter="";
    if(!saveAndClose(clash?"Time overlaps with "+clash.title:old?"Routine updated":"Added to your plan"))return;
    if(enable)promptAlerts();
}
function areaEditor(id){
    let a=id?area(id):{id:uid(),name:"",why:"",goal:0,icon:"star"};
    draft=a;
    let body=field("Name","name",a.name,"text",'required maxlength="48" placeholder="e.g. Café shifts, driving test"')+
        field("Why it matters · optional","why",a.why,"text",'maxlength="160" placeholder="What do I want to make time for?"')+
        field("Weekly goal · optional","goal",a.goal||"","number",'min="0" max="999" inputmode="numeric" placeholder="No target"',"Small versions count too. Weeks start on Monday.")+
        `<div class="field">Symbol</div><div class="symbolGrid" role="radiogroup" aria-label="Symbol">${icons.map(im=>`<label><input aria-label="${im}" type="radio" name="icon" value="${im}" ${im===a.icon?"checked":""}>${badge(im)}<span class="symbolName">${im}</span></label>`).join("")}</div>`;
    modalView("areaedit",id?"Edit area":"New area",form("areaForm",body,id?"Save changes":"Create area"));
}
function parkingNote(){
    const d=today();
    modalView("parking","Save a thought",form("parkForm",sub("Leave a note in today’s reflection. Your timer will keep its current state.")+
        `<label class="field">Come back to…<textarea name="text" rows="4" required maxlength="300" placeholder="After this, remember to…"></textarea></label>`,"Save & return"));
}
function journal(d){
    draft=d;
    let j=S.journal[d]||{text:"",energy:""};
    let body=`<div class="field">Energy today</div><div class="energy" role="radiogroup" aria-label="Energy today">${[["low","Low","moon"],["steady","Steady","leaf"],["high","High","sun"]].map(([v,name,im])=>`<label><input type="radio" name="energy" value="${v}" ${v===j.energy?"checked":""}><span>${sprite(im,24)}${name}</span></label>`).join("")}</div>
    ${sub("Low energy puts the small version first for this day.")}
    <label class="field">What helped or got in the way?<textarea name="text" rows="5" maxlength="2000" placeholder="A note for future me…">${esc(j.text)}</textarea></label>`;
    modalView("journal",longDate(d),form("journalForm",body,"Save reflection")+(S.journal[d]?btn("clearJournal","Clear reflection","text wide",d):""));
}
function exportDate(){
    const d=native?.lastExport?.();
    return d?"Last export on this phone · "+fmt(d,{day:"numeric",month:"short",year:"numeric"}):"No backup exported from this phone yet.";
}
function settings(){
    let p=S.settings;
    let body=`${btn("guide",icon("steps",20)+"Guided setup & tour","soft wide")}${btn("bring",icon("plus",18)+"Import a plan","outline wide")}${sub("Choose a routine or journey file, paste a plan or copy a prompt.")}<h3 class="section">Comfort</h3>${check("single","One thing at a time",p.single,"Hide the rest of today’s list while you focus.")}
    ${check("plain","Simpler visuals",p.plain,"Remove scenery and simplify icons.")}
    ${check("hideJourney","Hide Journey","Hide Journey on Today and Progress, including XP messages. Your records stay saved.")}
    ${check("story","Sumi’s trail",p.story,"Read another page as you finish routines.")}
    ${check("large","Larger text",p.large)}
    ${check("dark","Dark theme",p.dark)}
    ${check("clock24","24-hour clock",p.clock24)}
    ${check("hideTimer","Hide countdown",p.hideTimer,"Keep the focus timer running without showing seconds.")}
    <h3 class="section">Notifications</h3>${returnControls(p)}
    ${check("alerts","Routine & timer alerts",p.alerts,"Use the reminders you set on routines and alert when focus time ends.")}
    <div id="channelStatus">${channelStatus()}</div>
    ${native?`<div id="exact">${timing()}</div>`:""}
    ${check("quiet","Quiet hours",p.quiet,"Suppress alerts during this time.")}
    <div class="pair">${field("From","from",p.from,"time","required")}${field("To","to",p.to,"time","required")}</div><div id="mutedList" role="status"></div>`;
    modalView("settings","Settings",form("settingsForm",body,"Save settings")+`<h3 class="section">Your data</h3>
    ${sub("Saved on this device. Backups include routines, journeys, evidence and notes in plain text. Keep them private.")}
    ${native?`<p id="lastExport" class="sub">${exportDate()}</p>`:""}
    <div class="actions">${btn("export","Export","soft")}${btn("import","Restore","soft")}</div>
    ${S.tasks.some(t=>t.importBatch)?btn("imports","Manage previous imports","soft wide"):""}
    ${S.tasks.some(t=>t.sample)?btn("samples","Manage starter routines","text wide"):""}
    <details class="policy"><summary>Privacy policy</summary><h3>kotsukotsu privacy policy</h3>${privacy.map(([h,p])=>title(h,3)+`<p>${esc(p)}</p>`).join("")}</details>
    <details class="policy"><summary>Typeface & licence</summary><pre>${esc(native?.fontLicence?.()||"Nunito · Copyright 2014 The Nunito Project Authors · SIL Open Font License 1.1")}</pre></details>
    <p class="sub">kotsukotsu${native?" · "+esc(native.version())+"<br>"+esc(native.packageId()):""}</p>`);
    quietList();
}
function timing(){
    return native.exact()?sub("Precise alarm access is available."):
        sub("For time-sensitive reminders, you can allow Alarms & reminders in Android.")+btn("precision","Set up precise timing","text");
}
function promptAlerts(){
    if(!native)return notice("System alerts need the Android app");
    if(!S.settings.alerts)return notice("Turn on reminders in Settings to receive alerts");
    if(!native.allowed())native.request();
}
function showDayOptions(){
    let p=S.settings;
    modalView("dayOptions","Day options",(day===today()?btn("pace","Shape today · "+dayPaces[pace()][0],"outline wide"):"")+form("viewForm",check("single","One thing at a time",p.single,"Show just the next routine on Today.")+check("plain","Simpler visuals",p.plain,"Hide scenery and simplify icons."))+(day<=today()?btn("journal","Add a reflection","text wide",day):""));
}
function detail(k){
    const t=get(k);if(!t)return notice("This routine has changed");
    const a=area(t.area),past=t.date<today(),future=t.date>today(),done=finished(t.log),skip=t.log.status==="skip",active=S.focus?.key===k;
    const light=t.date===today()&&lightToday(t);
    const muted=quietNote(t);
    let body=`<div class="feature">${badge(a.icon)}<div class="grow"><b>${esc(a.name)}</b>${sub(fmt(t.date)+" · "+clock(t.time)+" · "+t.minutes+" min")}</div></div>
        <div class="tags">${tag(freq(t),"repeat")}${t.remind?tag(!t.time?"No time set":!S.settings.alerts||!native?.allowed()?"Alerts off":inQuiet(S.settings,t.time)?"Muted":"Reminder on","bell"):""}</div>${muted?sub(muted):""}
        ${t.cue?`<p class="inset">${esc(t.cue)}</p>`:""}`;
    if(done||skip)body+=`<h3>${skip?"Skipped":t.log.status==="mini"?"Small version done":"Completed"}</h3>`+btn("toggle","Reopen","soft wide",k);
    else{
        if(t.log.held)body+=btn("start","Resume paused task","primary wide",k)+btn("releaseHold","Leave open without timer","text wide",k);
        else if(!past&&!future||active)body+=btn(active?"resume":"start",icon("play",17)+(active?"Return to focus":"Start focus"),"primary wide",k);
        if(!past&&!future&&!t.log.held)body+=btn("holdTask",active?"Pause & set aside":"Set aside for later","soft wide",k);
        if(!future)body+=btn("toggle",icon("check",19)+"Mark done","outline wide",k);
        if(!future&&!past&&!active&&!t.log.held&&t.minutes>2)body+=btn("short","Try just 2 minutes","text wide",k);
        if(!future&&t.mini)body+=btn("tiny",`<div class="grow"><b>${light?"Light day":"Small version"}</b>${sub(esc(t.mini))}</div>`+icon("check"),"smallAction",k,"Count small version "+t.mini);
        body+=checklist(t,false);
        body+=`<div class="actions">${!past?btn("reschedule",icon("clock",17)+"Move","soft",k):""}${btn("skip",icon("skip",16)+"Skip once","soft",k)}</div>`;
    }
    body+=`<div class="actions">${btn("pattern",icon("chart",16)+"History","text",t.id)}${btn("edit",icon("edit",16)+"Edit routine","text",t.id)}</div>`;
    modalView("detail",t.title,body);
}
function move(k){
    let t=get(k);draft=t;
    modalView("move","Move this occurrence",form("moveForm",sub("Other dates keep their usual schedule. Moving to another day creates a one-off task there.")+
        field("Date","date",t.date,"date",`required min="${today()}" max="2199-12-31"`)+field("Time","time",t.time,"time")+
        (t.date===today()?`<div class="actions">${[10,30,60].map(n=>btn("later","+"+n+" min","soft",n)).join("")}</div>`:""),"Move"));
}
function checklist(t,focus){
    if(!t.steps.length)return "";
    return `<div class="steps">${t.steps.map((s,i)=>{
        let done=t.log.steps?.includes(i);
        return btn(focus?"focusStep":"step",`<span>${done?icon("check",16):i+1}</span>${esc(s)}`,done?"marked":"",t.key+"|"+i,s,`aria-pressed="${!!done}"`);
    }).join("")}</div>`;
}
function showStory(){
    const total=results(S,"",today()).done;
    let pages=story.filter(([n])=>total>=n).reverse();
    modalView("story","Sumi’s trail",`<div class="scene"></div>${pages.map(([n,h,x])=>`<article class="chapter">${sub(n?`${n} done`:"Prologue")}${title(h,3)}<p>${esc(x)}</p></article>`).join("")}`);
}
function saveForm(e){
    if(e.target.id==="planTextForm")return;
    if(e.target.id==="paceForm"){e.preventDefault();return savePace(e.target)}
    if(e.target.id==="journeyForm"){e.preventDefault();return JourneyUI.save(e.target)}
    e.preventDefault();
    let data=new FormData(e.target),v=Object.fromEntries(data);
    switch(e.target.id){
        case "guideTask":return saveGuideTask(v,data.getAll("days").map(Number));
        case "guidePrompt":return finishGuide(v);
        case "taskForm": return saveTask(data);
        case "areaForm":{
            if(!v.name.trim())return formError("Give the area a name.");
            if(S.areas.some(a=>a.id!==draft.id&&a.name.toLowerCase()===v.name.trim().toLowerCase()))return formError("That name is already in use.");
            delete draft.importBatch;
            Object.assign(draft,{name:v.name.trim(),why:v.why.trim(),goal:+v.goal,icon:v.icon});
            if(!S.areas.includes(draft))S.areas.push(draft);
            areaId=draft.id;break;
        }
        case "settingsForm":case "viewForm":{
            if(v.quiet&&v.from===v.to)return formError("Choose different start and end times.");
            if(v.daily&&inQuiet(v,v.dailyAt))return formError("Choose a daily nudge outside quiet hours.");
            for(const el of e.target.elements)if(el.name&&!el.disabled)S.settings[el.name]=el.type==="checkbox"?el.checked:el.value;

            break;
        }
        case "parkForm":{
            if(!v.text.trim())return formError("Add a quick note first.");
            const d=today(),j=S.journal[d]||{energy:"",text:""};
            const more=[j.text,v.text.trim()].filter(Boolean).join("\n");
            if(more.length>2000)return formError("Today’s reflection is full. Shorten the note to fit.");
            S.journal[d]={...j,text:more};if(saveAndClose(""))showFocus();return;
        }
        case "journalForm":
            if(!v.energy&&!v.text.trim())return formError("Choose an energy level or add a note.");
            S.journal[draft]={text:v.text.trim(),energy:v.energy||""};break;
        case "jumpForm": day=v.date; break;
        case "moveForm":{
            const t=draft;
            if(t.remind&&v.time&&inQuiet(S.settings,v.time))return formError("Quiet hours would mute this reminder. Change the time or clear it to move without an alert.");
            if(v.date===t.date) (S.logs[t.key]??={}).time=v.time;
            else{
                const src=original(t.id);
                let moved={...src,id:uid(),repeat:"once",time:v.time,start:v.date,until:"",remind:!!v.time&&src.remind,sample:false};
                S.tasks.push(moved);
                S.logs[moved.id+"@"+v.date]={steps:t.log.steps||[]};
                if(t.log.held&&v.date<=today())S.logs[moved.id+"@"+v.date].held=t.log.held;
                S.logs[t.key]={...t.log,status:"skip"};delete S.logs[t.key].held;
                if(S.focus?.key===t.key)S.focus=null;
                day=v.date;
            }
            break;
        }
    }
    if(saveAndClose(e.target.id==="jumpForm"?"":"Saved")&&e.target.id==="settingsForm")requestChannels();
}
