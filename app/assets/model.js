"use strict";
const journeyModel=typeof module!=="undefined"?require("./journey-model"):Journey;
const pad=n=>String(n).padStart(2,"0");
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join("-");
const today=()=>iso(new Date());
const date=s=>new Date(s+"T12:00:00");
const add=(s,n)=>{let d=date(s);d.setDate(d.getDate()+n);return iso(d)};
const dist=(a,b)=>Math.round((date(b)-date(a))/86400000);
const monday=d=>add(d,-((date(d).getDay()+6)%7));
const range=(s,n)=>Array.from({length:n},(_,i)=>add(s,i));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
const toMin=t=>+t.slice(0,2)*60+Number(t.slice(-2));
const atMin=m=>pad(Math.floor(m/60))+":"+pad(m%60);
const week=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const repeats=["once","daily","weekly","interval","monthly"];
const icons=["drop","house","book","heart","case","leaf","star","cup","moon","apple","sun","cat"];
const starterAreas=[
 ["care","Self-care","drop"],["home","Home","house"],["study","Learning","book"],["people","Relationships","heart"],["work","Work","case"],["move","Movement","leaf"]
];
const templates=[
 ["care","Morning reset","08:00",8,"After I turn off my alarm","Splash water on my face",["Open the curtains","Brush my teeth","Wash my face","Put on fresh clothes"]],
 ["home","Reset the kitchen","09:00",10,"After breakfast","Put one dish in the sink",["Move dishes to the sink","Wash up","Wipe the counter"]],
 ["study","Study session","14:00",25,"After I sit at my desk","Open my notes",["Pick one topic","Write what I remember","Check my answer"]],
 ["move","Take a walk","17:30",15,"After I close my laptop","Step outside",["Put shoes on","Walk to the corner","Choose the way back"]],
 ["people","Check in with someone","19:30",5,"After dinner","Send a quick hello",[]],
 ["work","Plan the shift","08:30",5,"When I clock in","Write one priority",["Check my handover","List the first job","Set out what I need"]],
 ["study","Certification practice","18:00",20,"When the kettle boils","Try one question",["Open the practice set","Answer five questions","Save one to revisit"]],
 ["care","Wind down","21:30",15,"After I plug in my phone","Dim one light",["Set out tomorrow’s clothes","Brush my teeth","Choose a quiet activity"]]
];
function task(area,d=today()){
    return {id:uid(),area,title:"",time:"",minutes:10,start:d,until:"",repeat:"daily",every:2,days:[date(d).getDay()],cue:"",steps:[],mini:"",remind:false,lead:0,follow:false};
}
function fromTemplate(i,d=today()){
    let [area,title,time,minutes,cue,mini,steps]=templates[i];
    return {...task(area,d),title,time,minutes,cue,mini,steps:[...steps]};
}
function initial(empty=false){
    return {version:1,areas:starterAreas.map(([id,name,icon])=>({id,name,icon,goal:0,why:""})),
        tasks:empty?[]:templates.slice(0,5).map((_,i)=>({...fromTemplate(i),sample:true})),
        logs:{},journal:{},versions:{},focus:null,
        settings:{alerts:false,quiet:true,from:"22:00",to:"08:00",single:false,plain:false,dark:false,large:false,story:true,clock24:false,hideTimer:false}};
}
function occurs(t,d){
    if(t.archived||t.paused||d<t.start||t.until&&d>t.until)return false;
    switch(t.repeat){
        case "daily":return true;
        case "once":return d===t.start;
        case "weekly":return t.days.includes(date(d).getDay());
        case "interval":return dist(t.start,d)%t.every===0;
        case "monthly":{
            const a=date(d);
            const last=new Date(a.getFullYear(),a.getMonth()+1,0).getDate();
            return a.getDate()===Math.min(last,date(t.start).getDate());
        }
    }
    return false;
}
function revise(s,t,newTask){
    const list=s.versions[t.id]??=[];
    if(!list.length||list[list.length-1].before!==today())list.push({before:today(),task:t});
    s.tasks[s.tasks.indexOf(t)]=newTask;
}
const finished=l=>l?.status==="done"||l?.status==="mini";
const closed=l=>finished(l)||l?.status==="skip";
function schedule(s,d,area=""){
    const items=[];
    for(let now of s.tasks){
        let t=d<today()?(s.versions[now.id]?.find(v=>d<v.before)?.task||now):now;
        const key=t.id+"@"+d,l=s.logs[key]||{};
        if(!occurs(t,d)&&!finished(l)&&!l.held&&s.focus?.key!==key)continue;
        const a=l.area||t.area;
        if(area&&area!==a)continue;
        items.push({...t,key,date:d,area:a,title:l.title||t.title,time:l.time??t.time,log:l});
    }
    return items.sort((a,b)=>(a.time||"99").localeCompare(b.time||"99"));
}
function choose(items,active,d,now=new Date()){
    const open=items.filter(i=>!closed(i.log)&&!i.log.held),minutes=now.getHours()*60+now.getMinutes();
    const current=open.find(i=>active?.key===i.key);
    if(current||d!==today())return current||open[0];
    // Prefer ongoing appointments, then the next planned start. Old items stay available below.
    const due=open.filter(i=>i.time&&toMin(i.time)<=minutes);
    return due.filter(i=>toMin(i.time)+i.minutes+15>=minutes).pop()
        ||open.find(i=>i.time&&toMin(i.time)>minutes)
        ||open.find(i=>!i.time)
        ||due.pop();
}
function results(s,from,to,area=""){
    let a=Object.entries(s.logs).filter(([k,l])=>finished(l)&&(!area||l.area===area)&&k.slice(-10)>=from&&k.slice(-10)<=to);
    return {done:a.length,small:a.filter(([,l])=>l.status==="mini").length,days:new Set(a.map(([k])=>k.slice(-10))).size,entries:a};
}
function migrateGuide(s){
    s.settings.card??=false;
    s.settings.daily??=false;
    s.settings.dailyAt??="09:00";
    s.settings.hideTimer??=false;
}
function validBackup(s){
    const id=x=>typeof x==="string"&&/^[a-z0-9_-]{1,64}$/i.test(x)&&!(x in Object.prototype);
    const str=(x,n=200)=>typeof x==="string"&&x.length<=n;
    const day=x=>str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&iso(date(x))===x;
    const time=x=>str(x,5)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
    const num=(x,n)=>Number.isInteger(x)&&x>=0&&x<=n;
    const obj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
    try{
        if(s.pace!==undefined&&(!obj(s.pace)||!day(s.pace.date)||!["rest","light","normal","focus"].includes(s.pace.mode)))return false;
        if(!journeyModel.valid(s.journey)||s.version!==1||!Array.isArray(s.areas)||!s.areas.length||!Array.isArray(s.tasks)||!obj(s.logs)||!obj(s.journal)||!obj(s.versions))return false;
        const areas=new Set(s.areas.map(a=>a.id)),tasks=new Set(s.tasks.map(t=>t.id));
        const key=k=>tasks.has(k.slice(0,-11))&&k.at(-11)==="@"&&day(k.slice(-10));
        const flags=(x,names)=>names.every(k=>x[k]===undefined||typeof x[k]==="boolean");
        const ok=t=>(t.skill===undefined||str(t.skill,60))&&(t.importBatch===undefined||id(t.importBatch)&&str(t.importName,80)&&day(t.importedOn))&&flags(t,["archived","paused","remind","sample","follow"])&&id(t.id)&&areas.has(t.area)&&str(t.title)&&t.title.trim()&&str(t.cue)&&str(t.mini)&&day(t.start)&&(t.until===""||day(t.until)&&t.until>=t.start)
            &&(t.time===""||time(t.time))&&num(t.minutes,1440)&&t.minutes>0&&Array.isArray(t.steps)&&t.steps.length<=30&&t.steps.every(x=>str(x,160))&&repeats.includes(t.repeat)
            &&Array.isArray(t.days)&&(t.repeat!=="weekly"||t.days.length>0)&&t.days.every(x=>num(x,6))&&num(t.every,365)&&t.every>=1&&num(t.lead,60);
        return flags(s,["newInstall","guided"])&&(!s.coach||id(s.coach))&&areas.size===s.areas.length&&tasks.size===s.tasks.length&&s.areas.every(a=>id(a.id)&&(a.importBatch===undefined||id(a.importBatch))&&str(a.name)&&str(a.why)&&icons.includes(a.icon)&&num(a.goal,999))
            &&s.tasks.every(ok)&&Object.entries(s.versions).every(([k,v])=>tasks.has(k)&&Array.isArray(v)&&v.every(o=>day(o.before)&&o.task.id===k&&ok(o.task)))
            &&Object.entries(s.logs).every(([k,l])=>key(k)&&obj(l)
                &&(l.held===undefined||obj(l.held)&&num(l.held.duration,Number.MAX_SAFE_INTEGER)&&l.held.duration>0&&num(l.held.left,l.held.duration)&&!closed(l)&&s.focus?.key!==k)
                &&(l.title===undefined||str(l.title))&&(l.area===undefined||areas.has(l.area))&&(!finished(l)||str(l.title)&&areas.has(l.area))&&(l.time===undefined||l.time===""||time(l.time))&&(l.status===undefined||["open","skip","done","mini"].includes(l.status))&&(l.when===undefined||Number.isFinite(l.when))&&(l.steps===undefined||Array.isArray(l.steps)&&l.steps.every(x=>num(x,29))))
            &&Object.entries(s.journal).every(([d,j])=>day(d)&&obj(j)&&str(j.text,2000)&&["","low","steady","high"].includes(j.energy))
            &&(s.focus==null||obj(s.focus)&&key(s.focus.key)&&num(s.focus.duration,Number.MAX_SAFE_INTEGER)&&s.focus.duration>0&&num(s.focus.end,Number.MAX_SAFE_INTEGER)&&num(s.focus.left,Number.MAX_SAFE_INTEGER))
            &&obj(s.settings)&&flags(s.settings,["card","daily","hideJourney"])&&(s.settings.dailyAt===undefined||time(s.settings.dailyAt))
            &&Object.keys(initial(true).settings).every(k=>k==="hideTimer"&&s.settings[k]===undefined?true:["from","to"].includes(k)?time(s.settings[k]):typeof s.settings[k]==="boolean");
    }catch{return false;}
}
if(typeof module!=="undefined")module.exports={initial,task,fromTemplate,occurs,schedule,choose,revise,results,validBackup,add,dist,monday,today};
