"use strict";
// A shared path describes a curriculum. Only its owner can record a result.
const Journey=(()=>{
    const format="kotsukotsu.journey/1";
    const obj=o=>o&&typeof o==="object"&&!Array.isArray(o);
    const text=(s,n)=>typeof s==="string"&&s.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
    const id=s=>typeof s==="string"&&/^[a-zA-Z0-9_-]{1,64}$/.test(s)&&!(s in Object.prototype);
    const key=s=>s.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();
    const ymd=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&new Date(s+"T12:00:00Z").toISOString().slice(0,10)===s;
    function recordDate(s){
        if(s==="undated")return true;
        if(!text(s,10)||!/^(19|20|21)\d\d(?:-\d\d(?:-\d\d)?)?$/.test(s))return false;
        try{return ymd(s+(s.length===4?"-01-01":s.length===7?"-01":""))}catch{return false}
    }
    const fail=msg=>{throw Error(msg)};
    const blank=()=>({name:"",avatar:"cat",roles:"",gear:"",party:"",plain:false,equipped:"",paths:[],chapters:{}});
    const fields=(o,names)=>obj(o)&&Object.keys(o).every(k=>names.includes(k));
    const opt=(s,n)=>s===undefined||text(s,n);
    const pathKeys=["name","role","nodes"],nodeKeys=["name","title","challenge","after","tip","target"];
    function checkPath(p,saved,ids){
        const identity=o=>!saved||id(o.id)&&!ids.has(o.id)&&ids.add(o.id);
        if(!fields(p,[...pathKeys,...(saved?["id"]:["optional"])])||(!saved&&p.optional!==undefined&&typeof p.optional!=="boolean")||!identity(p)||!text(p.name,80)||!p.name.trim()||!opt(p.role,60)||!Array.isArray(p.nodes)||p.nodes.length>100)return false;
        return p.nodes.every((n,i)=>fields(n,[...nodeKeys,...(saved?["id","link","proof","when","context"]:["context","routine","proposal"])])&&identity(n)
            &&text(n.name,100)&&n.name.trim()&&text(n.title,80)&&n.title.trim()&&text(n.challenge,320)&&n.challenge.trim()
            &&(n.proposal===undefined||fields(n.proposal,["date","evidence"])&&recordDate(n.proposal.date)&&text(n.proposal.evidence,1000)&&n.proposal.evidence.trim())
            &&opt(n.routine,200)&&opt(n.tip,240)&&opt(n.context,280)&&(n.after==null||Number.isInteger(n.after)&&n.after>=0&&n.after<i)
            &&(n.target===undefined||Number.isInteger(n.target)&&n.target>0&&n.target<=9999)
            &&(!saved||((n.link===undefined||n.link===""||id(n.link))&&opt(n.proof,1000)&&(n.when===undefined||n.when===""||recordDate(n.when)&&n.proof?.trim()))));
    }
    function valid(j){
        try{
            if(j===undefined)return true;
            const ids=new Set();
            return fields(j,Object.keys(blank()))&&text(j.name,60)&&text(j.roles,200)&&text(j.gear,200)&&text(j.party,200)
                &&["cat","leaf","star","sun","moon","book","cup","heart","house","case","apple","drop"].includes(j.avatar)
                &&typeof j.plain==="boolean"&&text(j.equipped,80)&&Array.isArray(j.paths)&&j.paths.length<=200&&j.paths.every(p=>checkPath(p,true,ids))
                &&obj(j.chapters)&&Object.entries(j.chapters).every(([k,v])=>(k==="undated"||/^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(k))&&text(v,1600));
        }catch{return false}
    }
    function parse(raw){
        if(typeof raw!=="string"||new TextEncoder().encode(raw).length>262144)fail("Choose a journey smaller than 256 KB.");
        let data;
        try{data=JSON.parse(raw)}catch{fail("Check that the journey JSON is complete.")}
        if(!fields(data,["format","paths"])||data.format!==format||!Array.isArray(data.paths)||!data.paths.length||data.paths.length>40)fail("Use a kotsukotsu journey with 1 to 40 paths.");
        const names=new Set();
        data.paths.forEach((p,i)=>{
            if(!checkPath(p,false)||!p.nodes.length)fail("Check path "+(i+1)+". Each quest needs a name, title and challenge. Prerequisites must come earlier. Results, IDs and history cannot be imported.");
            if(names.has(key(p.name)))fail("Use a different name for each path.");
            names.add(key(p.name));
        });
        return data.paths;
    }
    function share(p){
        if(!p.nodes.length)fail("Add a quest first.");
        const out=JSON.stringify({format,paths:[{name:p.name,role:p.role,nodes:p.nodes.map(n=>Object.fromEntries(nodeKeys.filter(k=>n[k]!==undefined).map(k=>[k,n[k]])))}]},null,2);
        parse(out);
        return out;
    }
    function matchRoutine(n,tasks){
        if(!n.routine)return;
        const matches=tasks.filter(t=>!t.archived&&!t.sample&&key(t.title)===key(n.routine));
        return matches.length===1?matches[0]:undefined;
    }
    function merge(current,paths,uid,tasks=[]){
        const j=current||blank(),names=new Set(j.paths.map(p=>key(p.name))),added=[];
        for(const p of parse(JSON.stringify({format,paths}))){
            if(names.has(key(p.name)))continue;
            names.add(key(p.name));
            const {optional,...path}=p;
            added.push({...path,id:uid(),nodes:p.nodes.map(n=>{
                const {routine,proposal,...rest}=n;
                return {...rest,id:uid(),link:matchRoutine(n,tasks)?.id||""};
            })});
        }
        if(!added.length)fail("Those paths are already in your journey.");
        const next={...j,paths:[...j.paths,...added]};
        if(!valid(next))fail("There is room for 200 paths. Try fewer at a time.");
        return next;
    }
    function removeNode(path,index){
        return path.nodes.filter((_,i)=>i!==index).map(n=>n.after==null?n:{...n,after:n.after===index?null:n.after>index?n.after-1:n.after});
    }
    function facts(state,until,period=""){
        const j=state.journey||blank();
        const include=d=>d<=until&&d.startsWith(period);
        const logs=Object.entries(state.logs).filter(([k,l])=>include(k.slice(-10))&&["done","mini"].includes(l.status))
            .map(([k,l])=>({day:k.slice(-10),task:k.slice(0,-11),area:l.area,title:l.title,small:l.status==="mini"})).sort((a,b)=>a.day.localeCompare(b.day));
        const wins=j.paths.flatMap(p=>p.nodes.filter(n=>n.when&&(n.when==="undated"?(!period||period==="undated"):include(n.when))).map(n=>({...n,path:p.name,role:p.role}))).sort((a,b)=>a.when.localeCompare(b.when));
        const countBy=(a,f)=>{const m=new Map();for(const v of a){let k=f(v);m.set(k,(m.get(k)||0)+1)}return m};
        const areas=countBy(logs,l=>l.area),counts=countBy(logs,l=>l.task);
        const days=[...new Set(logs.map(l=>l.day))];
        const small=logs.filter(l=>l.small).length;
        const comeBack=days.find((d,i)=>i&&Date.parse(d)-Date.parse(days[i-1])>=8*86400000);
        return {logs,wins,areas,counts,days,small,comeBack};
    }
    // Derived from dated events, including back-filled entries. No points for opening the app.
    function badges(f){
        const tests=[
            ["seed","First Footfall","First check-in",f.logs.length>0],
            ["small","Keeper of Embers","Count a small version",f.small>0],
            ["return","The Returner","Check in after a week away",!!f.comeBack],
            ["many","Bridge Builder","Check in across three life areas",f.areas.size>=3],
            ["week","Seven Suns","Check in on seven different days",f.days.length>=7],
            ["page","A Chapter Written","Record a quest with evidence",f.wins.length>0],
            ["tinker","Many Hands","Complete quests on two different paths",new Set(f.wins.map(n=>n.path)).size>=2],
            ["hundred","Hundredfold","Record 100 check-ins",f.logs.length>=100],
            ["month","Moonwatcher","Check in on 28 different days",f.days.length>=28],
            ["cross","Keeper of the Crossroads","Finish a quest and log small steps in two areas",f.wins.length&&new Set(f.logs.filter(x=>x.small).map(x=>x.area)).size>=2],
            ["root","Deep Roots","Return to one routine 30 times",Array.from(f.counts.values()).some(c=>c>=30)],
            ["compass","The Cartographer","Complete quests on five paths",new Set(f.wins.map(n=>n.path)).size>=5]
        ];
        return tests.map(([id,title,name,earned])=>({id:"badge-"+id,title,name,earned:!!earned}));
    }
    function earned(f){
        return [...f.wins,...badges(f).filter(b=>b.earned)];
    }
    function prose(s,period,until){
        const f=facts(s,until,period),lines=[];
        const num=(n,word)=>n+" "+word+(n===1?"":"s");
        const stamp=d=>new Date(d+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"long"});
        if(f.logs.length){
            const first=f.logs[0],day=stamp(first.day);
            const best=[...f.counts].sort((a,b)=>b[1]-a[1])[0];
            const last=f.logs.filter(l=>l.task===best[0]).at(-1);
            lines.push("On "+day+" you "+(first.small?"chose the smaller version of ":"checked off ")+"“"+first.title+"”.");
            if(f.logs.length>1){
                const names=s.areas.filter(a=>f.areas.has(a.id)).map(a=>a.name);
                const breadth=names.length>1?" across "+num(names.length,"part")+" of your life":"";
                lines.push("You made "+num(f.logs.length,"check-in")+" on "+(f.days.length===1?"that day":num(f.days.length,"different day"))+breadth+".");
                if(best[1]>1)lines.push("One familiar thread was “"+last.title+"”. You recorded it "+(best[1]===2?"twice":num(best[1],"time"))+".");
                if(f.small>1||f.small&&!first.small)lines.push("You chose a smaller version "+(f.small===1?"once":num(f.small,"time"))+".");
                if(f.comeBack)lines.push("On "+stamp(f.comeBack)+", after a gap in the record, you picked things up with “"+f.logs.find(l=>l.day===f.comeBack).title+"”.");
            }
        }
        if(period==="undated"&&f.wins.length){
            lines.push("Your record holds "+num(f.wins.length,"milestone")+" without exact dates. They belong to your story even without a place on the calendar.");
            for(const p of [...new Set(f.wins.map(n=>n.path))].slice(0,4)){
                const items=f.wins.filter(n=>n.path===p);
                lines.push("In "+p+" you recorded “"+items[0].name+"”"+(items.length>1?" and "+num(items.length-1,"other milestone"):"")+".");
            }
        }else if(f.wins.length){
            if(f.wins.length>3)lines.push("You recorded "+num(f.wins.length,"milestone")+". Here are the latest three.");
            for(const n of f.wins.filter(n=>n.when!=="undated").slice(-3))lines.push((n.when.length===10?"On "+stamp(n.when):"In "+(n.when.length===4?n.when:new Date(n.when+"-01T12:00:00").toLocaleDateString("en-GB",{month:"long",year:"numeric"})))+" you marked “"+n.name+"” complete in "+n.path+".");
        }
        const note=s.journey?.chapters?.[period];
        if(note)lines.push(note);
        return lines;
    }
    return {format,recordDate,blank,valid,parse,key,merge,share,matchRoutine,removeNode,facts,badges,earned,prose};
})();
if(typeof module!=="undefined")module.exports=Journey;
