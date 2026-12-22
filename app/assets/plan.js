"use strict";
// A plan describes new routines only. It never supplies internal IDs, settings or history.
const PlanIO=(()=>{
    const core=typeof module!=="undefined"?require("./model.js"):{task,occurs,today,add};
    const format="kotsukotsu.plan/1";
    const weekdays=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const symbols=["drop","house","book","heart","case","leaf","star","cup","moon","apple","sun","cat"];
    const prompt=()=>`Today is ${core.today()} in my local time. Help me turn my commitments and habits into an editable kotsukotsu plan. Ask me first about my fixed times, repeat days, goals, constraints and what makes starting difficult. Use my answers. Don’t look things up or contact anyone. If something is unclear, ask or leave it in notes. Keep names and sensitive details out unless I choose to include them.

Keep fixed commitments intact. Leave travel time and gaps. Put one thing at a time in a slot. Suggest a lighter version of effortful tasks. Avoid inventing dates, medical instructions or a full day of chores. Label proposed times "suggested", established commitments "fixed", and extras I could leave out "optional". Use local time.

Once I’ve answered, return only valid UTF-8 JSON I can paste, and if possible offer the same content as a file named my-plan.json. Use exactly this shape. Replace both examples:
{"format":"kotsukotsu.plan/1","name":"My week","notes":["Check meeting length"],"routines":[{"title":"Practise guitar","area":"Music","days":["Tue","Thu"],"time":"18:30","minutes":15,"source":"suggested","cue":"After dinner","steps":["Pick up my guitar","Play the chorus"],"mini":"Play one chord"},{"title":"Collect parcel","area":"Home","date":"2030-05-15","minutes":10,"source":"fixed"}]}

Use 1 to 100 routines. Each needs title (up to 80 characters), area (48), minutes (whole number 1–1440), and exactly one of days or date. Use days:"daily" or an array from Mon,Tue,Wed,Thu,Fri,Sat,Sun. For one-offs use date:"YYYY-MM-DD". Repeaters may have start and until dates in that format. Omit time for anytime, otherwise use HH:mm with a 24-hour clock. Optional cue, mini and up to 30 steps each have a 160 character limit, 3000 characters total for steps. Use at most 12 short notes (200 characters each), name up to 80. No other fields, IDs, logs, alerts or comments.`;
    const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
    const key=x=>x.trim().normalize("NFKC").replace(/\s+/g," ").toLowerCase();
    const day=x=>typeof x==="string"&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(x)&&core.add(x,0)===x;
    const fail=s=>{throw new Error(s)};
    function parse(input){
        if(typeof input!=="string"||!input.trim())fail("Paste your plan or choose a JSON file.");
        if(new TextEncoder().encode(input).length>262144)fail("Choose a plan smaller than 256 KB.");
        let p;
        const raw=input.trim();
        try{p=JSON.parse(raw)}
        catch{
            const blocks=[...raw.matchAll(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/gi)];
            if(blocks.length>1)fail("Paste one plan at a time.");
            const piece=blocks[0]?.[1]||raw.slice(raw.indexOf("{"),raw.lastIndexOf("}")+1);
            try{p=JSON.parse(piece)}
            catch{fail("This isn’t complete JSON. Copy everything from the first { through the final }.")}
        }
        if(object(p)&&p.version===1&&p.tasks)fail("This is a full backup. Use Settings → Restore to replace your plan and history.");
        if(!object(p)||p.format!==format)fail("Use the kotsukotsu plan format. Copy the prompt below to get an example.");
        let prefix="";
        function check(ok,msg){if(!ok)fail(prefix+msg)}
        function fields(o,allowed){
            const extra=Object.keys(o).find(k=>!allowed.includes(k));
            check(extra===undefined,"Unexpected field “"+String(extra).slice(0,45)+"”.");
        }
        function label(value,n,name){
            check(typeof value==="string"&&!!value.trim()&&value.trim().length<=n&&!/[\u0000-\u001f\u007f]/.test(value),name+" needs 1–"+n+" characters on one line.");
            return value.trim();
        }
        const optional=(x,n,name)=>x===undefined||x===""?"":label(x,n,name);
        fields(p,["name","format","notes","routines"]);
        const name=optional(p.name,80,"Plan name")||"My plan";
        check(p.notes===undefined||Array.isArray(p.notes)&&p.notes.length<=12,"Use up to 12 notes.");
        const notes=(p.notes||[]).map(x=>label(x,200,"Note"));
        check(Array.isArray(p.routines)&&p.routines.length>=1&&p.routines.length<=100,"Include 1 to 100 routines.");
        const rows=p.routines.map((r,i)=>{
            prefix="Routine "+(i+1)+" · ";
            check(object(r),"Use a JSON object.");
            fields(r,["area","title","date","days","start","until","time","minutes","cue","steps","mini","source","icon"]);
            const area=label(r.area,48,"Area"),title=label(r.title,80,"Title");
            const source=r.source===undefined?"suggested":r.source;
            check(["fixed","suggested","optional"].includes(source),"Source must be fixed, suggested or optional.");
            check(r.icon===undefined||symbols.includes(r.icon),"Remove the unrecognised icon.");
            check(Number.isInteger(r.minutes)&&r.minutes>0&&r.minutes<=1440,"Enter minutes as a whole number from 1 to 1440.");
            const time=r.time===undefined?"":r.time;
            check(typeof time==="string"&&(time===""||/^([01]\d|2[0-3]):[0-5]\d$/.test(time)),"Use 24-hour time, for example 08:15.");
            const once=r.date!==undefined;
            check(once!==(r.days!==undefined),"Use either days or date.");
            if(once)check(day(r.date)&&r.start===undefined&&r.until===undefined,"Use one date in YYYY-MM-DD format.");
            else{
                check(r.start===undefined||day(r.start),"Start must be YYYY-MM-DD.");
                check(r.until===undefined||day(r.until)&&(!r.start||r.start<=r.until),"Check the end date.");
                check(r.days==="daily"||Array.isArray(r.days)&&r.days.length>0&&r.days.length<=7&&r.days.every(d=>weekdays.includes(d))&&new Set(r.days).size===r.days.length,"Use daily or a list of different weekdays, such as Mon and Wed.");
            }
            const days=once?[]:r.days==="daily"?[0,1,2,3,4,5,6]:r.days.map(d=>weekdays.indexOf(d)).sort();
            const start=once?r.date:r.start||core.today(),until=r.until||"";
            check(r.steps===undefined||Array.isArray(r.steps)&&r.steps.length<=30,"Use up to 30 steps.");
            const steps=(r.steps||[]).map(s=>label(s,160,"Step"));
            check(steps.join("\n").length<=3000,"Keep the full checklist under 3,000 characters.");
            const value={...core.task("",start),title,time,minutes:r.minutes,days,until,steps,
                repeat:once?"once":days.length===7?"daily":"weekly",cue:optional(r.cue,160,"Cue"),mini:optional(r.mini,160,"Small version"),planSource:source};
            const first=start<core.today()?core.today():start;
            const past=!Array.from({length:7},(_,j)=>core.add(first,j)).some(d=>core.occurs(value,d));
            return {area,icon:r.icon||"star",value,source,past};
        });
        return {name,notes,rows};
    }
    function identity(a,t){
        const repeat=t.repeat==="once"?t.start:t.repeat==="weekly"?[...t.days].sort().join(","):t.repeat;
        return JSON.stringify([key(a),key(t.title),t.time,repeat]);
    }
    function analyse(plan,state,removeExamples){
        const names=new Map(state.areas.map(a=>[a.id,a.name]));
        const seen=new Map(),now=core.today();
        function remember(id,t){
            if(!seen.has(id))seen.set(id,[]);
            seen.get(id).push(t);
        }
        for(const t of state.tasks){
            if(t.archived||removeExamples&&t.sample||t.until&&t.until<now||t.repeat==="once"&&t.start<now)continue;
            remember(identity(names.get(t.area),t),t);
        }
        return plan.rows.map(row=>{
            const id=identity(row.area,row.value);
            let value=row.value,renewAfter="";
            const hasNext=t=>Array.from({length:7},(_,j)=>core.add(t.start,j)).some(d=>core.occurs(t,d));
            // A renewal may add dates after an existing term. Never schedule the shared dates twice.
            const overlaps=t=>{
                const start=[now,t.start,value.start].sort().at(-1);
                for(let i=0;i<7;i++){
                    const d=core.add(start,i);
                    if(core.occurs(t.paused?{...t,paused:false}:t,d)&&core.occurs(value,d))return true;
                }
                return false;
            };
            let match=seen.get(id)?.find(overlaps);
            while(match?.until&&!match.paused&&match.area&&value.repeat!=="once"&&(!value.until||value.until>match.until)){
                const continuation={...value,start:core.add(match.until,1)};
                if(!hasNext(continuation))break;
                renewAfter=match.until;
                value=continuation;
                match=seen.get(id)?.find(overlaps);
            }
            const duplicate=!!match;
            if(!row.past&&!duplicate)remember(id,value);
            return {...row,value,renewAfter,matchPaused:!!match?.paused,duplicate,disabled:duplicate||row.past};
        });
    }
    // Compare the next week, each later start and every one-off date, including moved occurrences.
    function clashes(rows,state,selected,removeExamples){
        const all=state.tasks.filter(t=>!t.archived&&!t.paused&&!(removeExamples&&t.sample)).map(t=>({t,i:-1}));
        rows.forEach(({value:t},i)=>{if(selected.has(i))all.push({t,i})});
        const hits=new Map(),dates=new Set();
        const now=core.today();
        const week=d=>{for(let j=0;j<7;j++)dates.add(core.add(d,j))};
        week(now);
        for(const {t} of all)if(t.start>now){if(t.repeat==="once")dates.add(t.start);else if(t.repeat==="daily"||t.repeat==="weekly")week(t.start)}
        for(const d of dates){
            const blocks=[];
            for(const {t,i} of all){
                if(!core.occurs(t,d))continue;
                const log=i<0?state.logs[t.id+"@"+d]:null;
                const time=log?.time??t.time;
                if(!time||["done","skip","mini"].includes(log?.status))continue;
                const start=Number(time.slice(0,2))*60+Number(time.slice(3));
                blocks.push({start,end:start+t.minutes,i,title:t.title});
            }
            blocks.sort((a,b)=>a.start-b.start);
            let latest=null;
            for(const b of blocks){
                if(latest&&b.start<latest.end){
                    if(b.i>=0&&!hits.has(b.i))hits.set(b.i,latest.title);
                    if(latest.i>=0&&!hits.has(latest.i))hits.set(latest.i,b.title);
                }
                if(!latest||b.end>latest.end)latest=b;
            }
        }
        return hits;
    }
    function merge(state,plan,selected,removeExamples,newID){
        if(removeExamples&&(!state.tasks.every(t=>t.sample)||state.focus||Object.keys(state.logs).length))fail("Your examples have changed. Review this plan again.");
        const rows=analyse(plan,state,removeExamples);
        const areas=[...state.areas],tasks=removeExamples?[]:[...state.tasks];
        const versions=removeExamples?{}:state.versions;
        const batch=newID();
        let count=0;
        rows.forEach((r,i)=>{
            if(!selected.has(i)||r.disabled)return;
            let a=areas.find(x=>key(x.name)===key(r.area));
            if(!a){
                a={id:newID(),name:r.area,icon:r.icon,goal:0,why:"",importBatch:batch};
                areas.push(a);
            }
            tasks.push({...r.value,area:a.id,importBatch:batch,importName:plan.name,importedOn:core.today()});
            count++;
        });
        if(!count)fail("Select at least one new routine.");
        const next={...state,areas,tasks,versions,guided:true,coach:false};
        delete next.newInstall;
        return {next,count,batch};
    }
    // Remove only unchanged, unused items. Preserve later activity even when the source was imported.
    function removal(state,batch){
        if(!batch)fail("Choose a saved import.");
        const members=state.tasks.filter(t=>t.importBatch===batch);
        if(!members.length)fail("This import is no longer available.");
        const active=new Set(Object.keys(state.logs).map(k=>k.split("@")[0]));
        if(state.focus)active.add(state.focus.key.split("@")[0]);
        const unused=new Set(members.filter(t=>!active.has(t.id)&&!state.versions[t.id]?.length).map(t=>t.id));
        const tasks=state.tasks.filter(t=>!unused.has(t.id)).map(t=>{
            if(t.importBatch!==batch)return t;
            const {importBatch,importName,importedOn,...kept}=t;
            return kept;
        });
        const versions={...state.versions};
        for(const id of unused)delete versions[id];
        const inUse=new Set(tasks.map(t=>t.area));
        for(const list of Object.values(versions))for(const v of list)inUse.add(v.task.area);
        for(const l of Object.values(state.logs))if(l.area)inUse.add(l.area);
        const areas=state.areas.filter(a=>a.importBatch!==batch||inUse.has(a.id));
        if(!areas.length)fail("Keep at least one life area.");
        return {next:{...state,areas,tasks,versions},count:unused.size,kept:members.length-unused.size};
    }
    return {format,prompt,parse,analyse,merge,clashes,key,removal};
})();
if(typeof module!=="undefined")module.exports=PlanIO;
