"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const native=window.Kotsu;
const storeKey="kotsukotsu-v1";
let S,failed=false,unreadable=false,savedText="";
try{
    let raw=native?native.load():localStorage.getItem(storeKey);
    savedText=raw||"";
    S=raw?JSON.parse(raw):{...initial(),newInstall:true};
    if(raw&&!validBackup(S))throw Error("Unknown data format");
    migrateGuide(S);
    if(!raw){
        S.settings.clock24=native?.uses24HourClock?.()??(Intl.DateTimeFormat(undefined,{hour:"numeric"}).resolvedOptions().hour12===false);
        persist();
    }
}catch(e){failed=unreadable=true; S=initial(true);migrateGuide(S)}
let tab="today", day=today(), lastDay=day, mode="calendar", filter="", areaId="", span=7, modal="", lastFocus, undo=null, timeout, staged=null, draft=null;
const page=$("#page"),tabs=$("#tabs"),overlay=$("#overlay"),snack=$("#snack");
function persist(replacing=false){
    if(unreadable)return false;
    try{
        if(!validBackup(S))throw Error("Invalid planner state");
        let raw=JSON.stringify(S);
        if(new TextEncoder().encode(raw).length>8000000)throw Error("Size");
        if(native){if(!(replacing?native.restore(raw):native.save(raw)))throw Error("Storage");}
        else localStorage.setItem(storeKey,raw);
        savedText=raw;failed=false;return true;
    }catch(e){
        failed=true;
        S=savedText?JSON.parse(savedText):initial(true);
        migrateGuide(S);
        return false;
    }
}
function notice(text,back=null){
    clearTimeout(timeout);undo=back;
    snack.innerHTML=`<div>${esc(text)}${back?btn("undo","Undo","text"):""}</div>`;
    timeout=setTimeout(()=>{snack.innerHTML="";undo=null},native?.messageDuration?.(!!back)||(back?10000:5000));
}
function saveAndClose(msg){
    if(!persist()){
        render();
        if(modal==="edit")draft=original(draft.id)||draft;
        if(modal==="areaedit")draft=S.areas.find(a=>a.id===draft.id)||draft;
        return formError("Couldn’t save. Check space on this device and the 8 MB plan limit. Your edits are still here.");
    }
    closeView();render();
    if(msg)notice(msg);
    return true;
}
function commit(msg,back){
    const ok=persist();
    render();
    if(!ok){notice("Couldn’t save. Your last saved plan is unchanged.");return false}
    if(msg)notice(msg,back);
    return true;
}
const area=id=>S.areas.find(a=>a.id===id)||S.areas[0];
const original=id=>S.tasks.find(t=>t.id===id);
const get=k=>k?schedule(S,k.slice(-10)).find(t=>t.key===k):null;
const fmt=(d,opt={day:"numeric",month:"short"})=>date(d).toLocaleDateString("en-GB",opt);
const longDate=d=>fmt(d,{weekday:"long",day:"numeric",month:"long"});
const clock=t=>!t?"Anytime":S.settings.clock24?t:`${+t.slice(0,2)%12||12}:${t.slice(3)} ${+t.slice(0,2)>=12?"pm":"am"}`;
const freq=t=>({once:fmt(t.start,{day:"numeric",month:"short",year:"numeric"}),daily:"Every day",weekly:[1,2,3,4,5,6,0].filter(i=>t.days.includes(i)).map(i=>week[i]).join(", "),interval:"Every "+t.every+" days",monthly:"Monthly · day "+date(t.start).getDate()})[t.repeat];
const btn=(act,inner,css="",val="",label="",attr="")=>`<button type="button" data-act="${act}" data-v="${esc(val)}" class="${css}" ${label?`aria-label="${esc(label)}"`:""} ${attr}>${inner}</button>`;
const ib=(act,name,label,val="",css="")=>btn(act,icon(name),"icon "+css,val,label);
const line=(a,b,css="")=>`<div class="line ${css}">${a}${b}</div>`;
const sub=x=>`<div class="sub">${x}</div>`;
const title=(x,n=2)=>`<h${n}>${esc(x)}</h${n}>`;
const empty=(text,action="",im="leaf")=>`<div class="empty panel">${sprite(im,36)}<p>${esc(text)}</p>${action}</div>`;
const bar=(x,n)=>`<div class="bar"><i style="width:${Math.min(100,n?x*100/n:0)}%"></i></div>`;
const opts=(arr,sel)=>arr.map(([v,x])=>`<option value="${esc(v)}" ${v===sel?"selected":""}>${esc(x)}</option>`).join("");
const areaOptions=sel=>opts(S.areas.map(a=>[a.id,a.name]),sel);
const tag=(text,ico)=>`<span class="tag">${ico?icon(ico,15):""}${esc(text)}</span>`;
const heading=(h,s,action=ib("settings","gear","Settings","","disc"))=>`<header class="heading">${line(title(h,1),action)}${s?sub(esc(s)):""}</header>`;
function modalView(id,h,body,css=""){
    if(!modal)lastFocus=document.activeElement;
    if(!["bring","reviewPlan"].includes(id)&&typeof planDraft!=="undefined")planDraft=null;
    modal=id;
    native?.theme(S.settings.dark,false);
    overlay.innerHTML=`<div id="veil" data-act="outside"><section role="dialog" aria-modal="true" aria-labelledby="sheet-heading" class="sheet ${css}"><header>${line(`<h2 tabindex="-1" id="sheet-heading">${esc(h)}</h2>`,ib("close","close","Close"))}</header><div class="inner">${body}</div></section></div>`;
    page.inert=true;tabs.inert=true;
    $("#sheet-heading").focus({preventScroll:true});
}
function closeView(){
    planDraft=null;
    modal="";native?.theme(S.settings.dark,tab==="today"&&!S.settings.plain);overlay.innerHTML="";page.inert=false;tabs.inert=false;
    lastFocus?.focus?.({preventScroll:true});
}
function ask(h,text,act,v="",label="Confirm"){
    modalView("confirm",h,`<p>${esc(text)}</p><div class="actions">${btn("close","Cancel","soft")}${btn(act,esc(label),"primary",v)}</div>`);
}
function go(to,d=today()){
    closeView();tab=to;day=d;filter="";areaId="";mode="calendar";page.scrollTop=0;render();
}
function render(){
    let p=S.settings;
    document.body.className=[p.dark?"dark":"",p.large?"large":"",p.plain?"plain":""].join(" ");
    native?.theme(p.dark,!modal&&tab==="today"&&!p.plain);
    if(unreadable){
        page.innerHTML=`<div class="content"><h1>Couldn’t open your plan</h1><p>Your saved file is still here. Export a copy before restoring an earlier backup. If you’ve used a newer version, try updating the app first.</p>${btn("export","Export saved file","primary wide")}${btn("import","Restore a backup","soft wide")}</div>`;
        tabs.innerHTML="";return;
    }
    let content=tab==="today"?todayPage():tab==="plan"?planner():tab==="areas"?areasPage():progressPage();
    let banner=failed?`<div class="warn" role="alert">Couldn’t save your change. Check free space or the 8 MB limit. ${btn("export","Export saved plan","text wide")}</div>`:"";
    let active=S.focus&&get(S.focus.key);
    page.innerHTML=banner+content+(active?btn("resume",icon("play",17)+`<b>${esc(active.title)}</b><span class="timer"></span>`,"running"):"");
    if(failed)page.scrollTop=0;
    tabs.innerHTML=[["today","home","Today"],["plan","calendar","Plan"],["add","plus","Add"],["areas","areas","Areas"],["progress","chart","Progress"]].map(([id,im,label])=>id==="add"?btn("add",icon("plus",29),"add","","Add routine or task"):btn("nav",icon(im,24)+label,id===tab?"selected":"",id,label,id===tab?'aria-current="page"':"")).join("");
    tick();
}
function weekBar(){
    return `<div class="week">${range(monday(day),7).map(d=>{
        let arr=schedule(S,d),count=arr.filter(t=>finished(t.log)).length;
        return btn("date",`<span>${week[date(d).getDay()]}</span><b>${date(d).getDate()}</b><i class="${count?"lit":arr.length?"dot":""}"></i>`,d===day?"chosen":d===today()?"now":"",d,longDate(d)+", "+count+" done",d===day?'aria-pressed="true"':"");
    }).join("")}</div>`;
}
function todayPage(){
    const p=S.settings,now=day===today(),label=now?"Today":day===add(today(),1)?"Tomorrow":day===add(today(),-1)?"Yesterday":week[date(day).getDay()]+" "+date(day).getDate();
    const head=`<header class="sky">
        ${line(`<strong class="brand">${sprite("leaf",23)} kotsukotsu</strong>`,`<div class="row jTools">${p.hideJourney?"":btn("jrPaths",sprite(S.journey?.avatar||"cat",22)+"Journey","glass jJump","","Your journey")}${ib("settings","gear","Settings","","glass")}</div>`)}
        ${btn("calendar",`<h1>${label}${icon("down",22)}</h1><span>${longDate(day)}</span>`,"dateTitle","","Choose date")}
    </header>`;
    let items=schedule(S,day), count=items.filter(i=>finished(i.log)).length, total=items.filter(i=>i.log.status!=="skip").length;
    let chosen=now?choose(items,S.focus,day):null;
    let rest=items.filter(i=>i!==chosen&&!closed(i.log)&&(!now||!i.log.held)),done=items.filter(i=>closed(i.log));
    let low=now&&lightToday(chosen);
    const labelRight=`<div class="row">${total?`<b class="counter">${count} / ${total} done</b>`:""}${ib("view","sliders","Day options")}</div>`;
    let starter=S.tasks.length&&S.tasks.every(t=>t.sample);
    const dayHeading=starter?btn("samples",title("Starter plan")+icon("down",17),"starter","","Manage starter plan"):title("Day plan");
    let html=line(dayHeading,labelRight,"dayhead")+(total?bar(count,total):"");
    if(!now)html+=btn("date",icon("left",15)+"Back to today","text",today());
    if(now&&pace()!=="auto")html+=btn("pace",dayPaces[pace()][0]+" · Change pace","text");
    else if(low)html+=btn("pace","Light day · small steps first","text");
    if(!items.length)html+=empty(now?"Nothing planned for today.":"Nothing planned for this day.",btn("add","Add to this day","primary"),"sun");
    if(chosen)html+=nextCard(chosen,low);
    if(now)html+=heldList();
    if(now&&!chosen&&items.length&&!items.some(t=>t.log.held))html+=empty(count?"That’s the last one for today.":"No more routines today.",btn("journal","Reflect on today","soft",day),"cat");
    if(oneAtATime()&&now&&chosen)html+=(pace()==="rest"?fixedToday(items,chosen):"")+btn("showall",icon("steps",18)+"Show the whole day","soft wide");
    else {
        if(rest.length)html+=`<div class="list">${rest.map(t=>itemRow(t)).join("")}</div>`;
        if(done.length)html+=`<h3 class="section">Checked in</h3><div class="list">${done.map(t=>itemRow(t)).join("")}</div>`;
    }
    if(day<=today()){
        let j=S.journal[day];
        html+=btn("journal",icon("journal",22)+`<span>${j?.text?esc(j.text):"How’s your day going?"}</span>`+icon("right",18),"reflect",day);
    }
    if(!starter&&S.tasks.some(t=>t.sample))html+=btn("samples","Edit or clear starter routines","text wide");
    return head+weekBar()+`<div class="content daybody">${now?coach():""}${html}</div>`;
}
function nextCard(t,low){
    const a=area(t.area),active=S.focus?.key===t.key;
    let step=low&&t.mini?t.mini:t.steps.find((_,i)=>!t.log.steps?.includes(i))||t.cue;
    return `<article class="next">
        ${line(`<span class="eyebrow">${sprite("star",19)} ${active?"In focus":"Up next"}</span>`,ib("detail","more","Routine options",t.key))}
        ${btn("detail",badge(a.icon)+`<div class="grow"><h3>${esc(t.title)}</h3>${sub(icon("clock",15)+clock(t.time)+" · "+t.minutes+" min")}</div>`,"feature",t.key)}
        ${low&&t.mini?btn("tiny",icon("check",17)+"Count small version · "+esc(t.mini),"smallAction mini",t.key):step?`<div class="cue">${icon("arrow",17)} <span>${esc(step)}</span></div>`:""}
        <div class="actions">${btn(active?"resume":"start",icon("play",16)+(active?"Resume":"Start"),"primary",t.key)}${btn("toggle",icon("check",19)+"Done","outline",t.key,"Mark "+t.title+" done")}</div>
    </article>`;
}
function itemRow(t){
    let a=area(t.area),skip=t.log.status==="skip",done=finished(t.log);
    let info=skip?"Skipped":t.log.status==="mini"?"Small step":clock(t.time)+" · "+t.minutes+" min";
    return `<div class="item ${done||skip?"done":""}">${btn("detail",badge(a.icon)+`<div class="grow"><b>${esc(t.title)}</b>${sub(esc(t.date===today()&&pace()==="light"&&lightToday(t)&&!done&&!skip&&t.mini?info+" · "+t.mini:info)+(t.remind?icon("bell",14):""))}</div>`,"itemMain",t.key)}
    ${t.date>today()?ib("detail","right","View "+t.title,t.key):btn("toggle",`<span>${done?icon("check",17):skip?icon("repeat",16):""}</span>`,"tick",t.key,(done||skip?"Reopen ":"Mark done ")+t.title,`aria-pressed="${done}"`)}</div>`;
}
function taskRow(t){
    return btn("edit",badge(area(t.area).icon)+`<div class="grow"><b>${esc(t.title)}</b>${sub((t.archived?"Archived · ":t.paused?"Paused · ":"")+freq(t)+" · "+clock(t.time))}</div>`+icon("right",18),"itemMain wide",t.id);
}
function month(){
    const first=day.slice(0,8)+"01";
    const days=range(monday(first),dist(monday(first),add(first,31))>35?42:35);
    return `<section class="month panel">
        ${line(ib("month","left","Previous month","-1"),btn("jump",fmt(day,{month:"long",year:"numeric"})+icon("down",16),"bold")+ib("month","right","Next month","1"))}
        <div class="grid7">${[1,2,3,4,5,6,0].map(i=>`<small>${week[i]}</small>`).join("")}
        ${days.map(d=>{
            let arr=schedule(S,d,filter);
            return btn("date",date(d).getDate()+`<i class="${arr.some(t=>finished(t.log))?"lit":arr.length?"dot":""}"></i>`,day===d?"chosen":d===today()?"now":d.slice(0,7)===day.slice(0,7)?"":"muted",d,longDate(d)+" · "+arr.length+" planned"+(arr.some(t=>finished(t.log))?", has check-ins":""),`aria-pressed="${d===day}"`);
        }).join("")}</div></section>`;
}
function planner(){
    const calendar=mode==="calendar",items=schedule(S,day,filter);
    let tasks=S.tasks.filter(t=>!filter||t.area===filter),live=tasks.filter(t=>!t.archived),arch=tasks.filter(t=>t.archived);
    const segment=`<div class="segment">${btn("mode","Calendar",calendar?"on":"","calendar","",`aria-pressed="${calendar}"`)}${btn("mode","Routines",!calendar?"on":"","routines","",`aria-pressed="${!calendar}"`)}</div>`;
    const selector=`<select id="filter" aria-label="Filter by area"><option value="">All areas</option>${areaOptions(filter)}</select>`;
    let html=calendar?month()+line(title(fmt(day,{weekday:"short",day:"numeric",month:"short"})),btn("date","Today","text",today()),"section")+
        (items.length?`<div class="list">${items.map(itemRow).join("")}</div>`:empty("No plans here yet.",btn("add","Add to this day","soft"))):
        btn("bring",icon("plus",17)+"Import a plan","soft wide importShortcut")+
        line(title("All routines"),btn("templates","Templates","text"),"section")+
        (live.length?`<div class="list">${live.map(taskRow).join("")}</div>`:empty("No routines in this view.",btn("add","Add routine","soft")))+
        (arch.length?`<details><summary>Archived (${arch.length})</summary>${arch.map(taskRow).join("")}</details>`:"");
    return `<div class="content">${heading("Plan","") }${segment}${selector}${html}</div>`;
}
function areasPage(){
    const begin=monday(today());
    if(areaId){
        let a=area(areaId),tasks=S.tasks.filter(t=>t.area===a.id&&!t.archived),res=results(S,begin,today(),a.id);
        return `<div class="content">${line(btn("allareas",icon("left",18)+"All areas","text"),ib("areaedit","edit","Edit area",a.id))}
        <div class="areahead">${badge(a.icon)}${title(a.name,1)}${sub(esc(a.why))}</div>
        ${stats(res,"This week")}${comparison(res.done,results(S,add(begin,-7),add(today(),-7),a.id).done,"Same days last week")}${a.goal?`<div class="panel goal">Weekly goal · ${res.done} of ${a.goal}${bar(res.done,a.goal)}</div>`:""}
        ${line(title("Routines"),btn("add",icon("plus",18)+"Add","text"),"section")}
        ${tasks.length?`<div class="list">${tasks.map(taskRow).join("")}</div>`:empty("Choose something that matters in this area.",btn("add","Create routine","primary"),a.icon)}
        ${history(results(S,add(today(),-27),today(),a.id).entries)}</div>`;
    }
    return `<div class="content">${heading("Life areas","Your week so far",ib("areaedit","plus","New area","","disc"))}<div class="areaList">${S.areas.map(a=>{
        let r=results(S,begin,today(),a.id),num=S.tasks.filter(t=>!t.archived&&!t.paused&&t.area===a.id).length;
        return btn("area",badge(a.icon)+`<div class="grow"><h3>${esc(a.name)}</h3>${sub(num+" active · "+r.done+(a.goal?" / "+a.goal:"")+" done")}${a.goal?bar(r.done,a.goal):""}</div>`+icon("right",18),"area panel",a.id);
    }).join("")}</div>${btn("areaedit",icon("plus",18)+"New area","soft wide")}</div>`;
}
const story=[
    [0,"The first morning","An arrow points out of the valley. Sumi, a cat in a red scarf, sits facing the other way. When you sit down too, she moves over to share the sun."],
    [1,"Something in the grass","Sumi taps your shoe. Between two daisies lies a tiny brass key with a tag that reads ‘For rainy days’. She lets you carry it."],
    [3,"A box under the bridge","The key turns once. Inside the little wooden box are a spool of red thread, a blunt needle and a map with a tear right through the river."],
    [7,"A new river","You stitch the paper together. The river on the map now winds a little differently. Sumi follows it with one paw, all the way to an orchard."],
    [12,"Windfalls","Under the oldest apple tree is a picnic table, set for two. Sumi climbs into a basket of warm apples. You’ll have to carry them in your pockets."],
    [20,"The night train","At dusk, a little train pulls up. The conductor accepts two apples for a ticket. Sumi has a season pass."],
    [35,"An old address","You find a postcard in the seat pocket. Someone has drawn the valley in green pencil. On the back, in very small writing, is your name."],
    [50,"Home by the long way","The train circles back. You tuck the postcard behind the signpost. Sumi turns the arrow towards home, where a light has been left on for you."]
];
function stats(r,h){
    return `<section class="panel stats"><b>${h}</b><div>${[[r.done,"Done"],[r.small,"Small steps"],[r.days,"Active days"]].map(([x,label])=>`<span><strong>${x}</strong>${label}</span>`).join("")}</div></section>`;
}
function history(entries){
    return entries.length?`<h2 class="section">Recent activity</h2><div class="list">${entries.sort((a,b)=>b[0].slice(-10).localeCompare(a[0].slice(-10))||(b[1].when||0)-(a[1].when||0)).slice(0,12).map(([k,l])=>btn("dateFromHistory",badge(area(l.area).icon)+`<div class="grow"><b>${esc(l.title)}</b>${sub(fmt(k.slice(-10))+" · "+(l.status==="mini"?"Small step":"Done"))}</div>`+icon("right",16),"itemMain wide",k.slice(-10))).join("")}</div>`:"";
}
function comparison(n,prev,label){
    if(!prev)return "";
    return `<div class="comparison">${esc(label)} · ${prev} done${n===prev?" · Same count":n>prev?" · "+(n-prev)+" more this time":" · "+(prev-n)+" fewer this time"}</div>`;
}
function pattern(id){
    let t=original(id);
    if(!t)return;
    const d=today(),days=range(add(d,-27),28);
    const cells=days.map(x=>{
        const item=schedule(S,x).find(i=>i.id===id);
        return {d:x,status:item?(item.log.status||"open"):"off"};
    });
    const counts=key=>cells.filter(c=>c.status===key).length;
    const done=counts("done")+counts("mini"),prev=results(S,add(d,-55),add(d,-28)).entries.filter(([k])=>k.startsWith(id+"@")).length;
    const labels={off:"Unscheduled",skip:"Skipped",open:"Open",done:"Done",mini:"Small step"};
    let message=counts("mini")?"You did the small version "+counts("mini")+(counts("mini")===1?" time.":" times."):
        counts("open")>2&&!t.mini?"What would a two-minute version of this look like? Add one in Edit routine.":
        done?"What helped you get started?":"Tap a day to review your schedule or tick off an earlier routine.";
    modalView("pattern",t.title,`<h3>Last 28 days</h3>${sub(fmt(days[0])+" – "+fmt(d))}
        <div class="pattern">${cells.slice(0,7).map(c=>`<small>${week[date(c.d).getDay()]}</small>`).join("")}
        ${cells.map(c=>btn("dateFromHistory",date(c.d).getDate(),"p-"+c.status,c.d,fmt(c.d)+", "+labels[c.status])).join("")}</div>
        <div class="tags">${Object.keys(labels).map(k=>`<span class="tag p-${k}">${labels[k]} · ${counts(k)}</span>`).join("")}</div>
        <p>${done} done including small steps</p>${comparison(done,prev,"Previous 28 days")}
        <p class="inset">${esc(message)}</p>${btn("edit","Edit routine","soft wide",id)}`);
}
function progressPage(){
    let start=add(today(),1-span),r=results(S,start,today()),dates=range(start,span),all=results(S,"",today()).done;
    let current=story.filter(([n])=>all>=n).at(-1),next=story.find(([n])=>n>all);
    let values=dates.map(d=>r.entries.filter(([k])=>k.endsWith(d)).length),max=Math.max(1,...values);
    let notes=dates.filter(d=>S.journal[d]).reverse();
    let chapter=S.settings.story?btn("story",sprite("cat",42)+`<div class="grow"><small>Sumi’s trail · ${all} all-time</small><h3>${current[1]}</h3>${sub(next?`${next[0]-all} more until the next page`:"All pages found")}</div>`+icon("right",18),"panel story"):"";
    return `<div class="content">${heading("Progress","Totals include small steps.")}${S.settings.hideJourney?"":JourneyUI.entry()}${chapter}
    <div class="segment">${[7,28].map(n=>btn("span","Last "+n+" days",n===span?"on":"",n,"",`aria-pressed="${n===span}"`)).join("")}</div>
    ${stats(r,fmt(start)+" – "+fmt(today()))}
    ${comparison(r.done,results(S,add(start,-span),add(start,-1)).done,"Previous "+span+" days")}
    <section class="panel plot"><h3>Routines done</h3><div class="columns ${span===28?"dense":""}">
    ${span===28?values.map(x=>`<i aria-hidden="true" style="height:${4+76*x/max}px"></i>`).join(""):values.map((x,i)=>btn("dateFromHistory",`<i style="height:${4+76*x/max}px">${span===7&&x?`<b>${x}</b>`:""}</i>${span===7?week[date(dates[i]).getDay()]:""}`,"",dates[i],fmt(dates[i])+" · "+x+" done")).join("")}</div>
    ${span===28?line(sub(fmt(start)),sub("Today"))+`<details><summary>Daily totals</summary>${dates.map((d,i)=>btn("dateFromHistory",line(esc(longDate(d)),values[i]+" done"),"wide dayTotal",d)).reverse().join("")}</details>`:""}</section>
    <h2 class="section">By area</h2><div class="panel breakdown">${S.areas.map(a=>{
        let part=results(S,start,today(),a.id);
        return btn("area",sprite(a.icon,24)+`<div class="grow">${line(esc(a.name),`<b>${part.done}</b>`)}${bar(part.done,r.done)}</div>`,"wide",a.id);
    }).join("")}</div>
    ${line(title("Reflections"),btn("journal","Add note","text",today()),"section")}
    ${notes.length?notes.map(d=>btn("journal",`<b>${fmt(d)} · ${S.journal[d].energy||"Note"}</b>${sub(esc(S.journal[d].text))}`,"panel note",d)).join(""):sub("Jot down what made starting easier or harder.")}
    ${history(r.entries)}</div>`;
}
