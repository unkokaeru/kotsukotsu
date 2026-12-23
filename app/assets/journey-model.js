"use strict";
// A shared path describes a curriculum. Only its owner can record a result.
const Journey=(()=>{
    const format="kotsukotsu.journey/2", legacy="kotsukotsu.journey/1", limit=2000;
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
    const pathKeys=["name","role","nodes","skill"],nodeKeys=["name","title","challenge","after","tip","target","kind","within"];
    const step=n=>n.kind==="step";
    // Parents always precede their children. One reverse sweep counts all descendants,
    // even for a very deep outline. Nothing here depends on the JS call stack.
    function outline(p){
        const rows=p.nodes.map((n,i)=>({i,n,children:[],total:0,done:0,depth:0,locked:false}));
        const roots=[];
        for(const row of rows){
            if(row.n.within==null){roots.push(row);continue}
            const parent=rows[row.n.within];
            parent.children.push(row);row.depth=parent.depth+1;
            row.locked=parent.locked||!!parent.n.when;
        }
        for(let i=rows.length-1;i>=0;i--){
            const r=rows[i],parent=rows[r.n.within];
            if(parent){parent.total+=1+r.total;parent.done+=Number(!!r.n.when)+r.done}
        }
        const next=rows.filter(r=>!r.n.when&&r.total===r.done&&(r.n.after==null||rows[r.n.after].n.when)).sort((a,b)=>(a.n.due||"z").localeCompare(b.n.due||"z")||a.i-b.i)[0];
        return {rows,roots,next};
    }
    function checkPath(p,saved,ids){
        const identity=o=>!saved||id(o.id)&&!ids.has(o.id)&&ids.add(o.id);
        const prior=(v,i)=>v==null||Number.isInteger(v)&&v>=0&&v<i;
        if(!fields(p,[...pathKeys,...(saved?["id"]:["optional"])])||(!saved&&p.optional!==undefined&&typeof p.optional!=="boolean")||!identity(p)||!text(p.name,80)||!p.name.trim()||!opt(p.role,60)||!opt(p.skill,60)||!Array.isArray(p.nodes)||p.nodes.length>limit)return false;
        if(!p.nodes.every((n,i)=>fields(n,[...nodeKeys,...(saved?["id","link","proof","when","context","due"]:["context","routine","proposal"])])&&identity(n)
            &&text(n.name,100)&&n.name.trim()&&text(n.challenge,320)&&n.challenge.trim()
            &&(step(n)?(n.title===undefined||n.title==="")&&n.proposal===undefined:(n.kind===undefined||n.kind==="title"||n.kind==="legacy")&&text(n.title,80)&&n.title.trim()&&n.within==null)
            &&(n.proposal===undefined||fields(n.proposal,["date","evidence"])&&recordDate(n.proposal.date)&&text(n.proposal.evidence,1000)&&n.proposal.evidence.trim())
            &&opt(n.routine,200)&&opt(n.tip,240)&&opt(n.context,280)&&prior(n.after,i)&&prior(n.within,i)
            &&(n.target===undefined||Number.isInteger(n.target)&&n.target>0&&n.target<=9999)
            &&(!saved||((n.link===undefined||n.link===""||id(n.link))&&(n.due===undefined||n.due===""||text(n.due,10)&&n.due.length===10&&recordDate(n.due))&&opt(n.proof,1000)&&(n.when===undefined||n.when===""||recordDate(n.when)&&n.proof?.trim())))))return false;
        return outline(p).rows.every(r=>(!r.n.when||r.done===r.total)&&(!r.n.proposal||!r.total));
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
        if(!fields(data,["format","paths"])||![format,legacy].includes(data.format)||!Array.isArray(data.paths)||!data.paths.length||data.paths.length>40)fail("Use a kotsukotsu journey with 1 to 40 paths.");
        const names=new Set();
        data.paths.forEach((p,i)=>{
            if(!checkPath(p,false)||!p.nodes.length)fail("Check path "+(i+1)+". Each step needs a name and challenge. A title needs a name for the award and must be at the top level. Parents must come earlier. Results, IDs and history cannot be imported.");
            if(data.format===legacy&&p.nodes.some(n=>n.kind!==undefined||n.within!==undefined))fail("Use journey/2 for steps and titles.");
            for(const n of p.nodes)n.kind??="legacy";
            if(names.has(key(p.name)))fail("Use a different name for each path.");
            names.add(key(p.name));
        });
        return data.paths;
    }
    function share(p){
        if(!p.nodes.length)fail("Add a quest first.");
        let out=JSON.stringify({format,paths:[{name:p.name,role:p.role,skill:p.skill,nodes:p.nodes.map(n=>Object.fromEntries(nodeKeys.filter(k=>n[k]!==undefined).map(k=>[k,n[k]])))}]},null,2);
        if(new TextEncoder().encode(out).length>262144)out=JSON.stringify(JSON.parse(out));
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
        const promoted=path.nodes[index].within;
        const shift=x=>x==null?null:x>index?x-1:x;
        return path.nodes.filter((_,i)=>i!==index).map(n=>({...n,after:shift(n.after===index?null:n.after),within:shift(n.within===index?promoted:n.within)}));
    }
    function facts(state,until,period=""){
        const j=state.journey||blank();
        const include=d=>d<=until&&d.startsWith(period);
        const logs=Object.entries(state.logs).filter(([k,l])=>include(k.slice(-10))&&["done","mini"].includes(l.status))
            .map(([k,l])=>({day:k.slice(-10),task:k.slice(0,-11),area:l.area,title:l.title,small:l.status==="mini"})).sort((a,b)=>a.day.localeCompare(b.day));
        const wins=j.paths.flatMap(p=>p.nodes.filter(n=>!step(n)&&n.when&&(n.when==="undated"?(!period||period==="undated"):include(n.when))).map(n=>({...n,path:p.name,role:p.role}))).sort((a,b)=>a.when.localeCompare(b.when));
        const countBy=(a,f)=>{const m=new Map();for(const v of a){let k=f(v);m.set(k,(m.get(k)||0)+1)}return m};
        const areas=countBy(logs,l=>l.area),counts=countBy(logs,l=>l.task);
        const days=[...new Set(logs.map(l=>l.day))];
        const small=logs.filter(l=>l.small).length;
        const comeBack=days.find((d,i)=>i&&Date.parse(d)-Date.parse(days[i-1])>=8*86400000);
        return {logs,wins,areas,counts,days,small,comeBack};
    }
    function earned(f){return f.wins.filter(n=>n.kind==="title"&&n.proof?.trim())}
    const tiers=[["Stone",0],["Bronze",50],["Silver",200],["Gold",500],["Mythril",1000]];
    function rank(xp){
        let i=0;
        while(tiers[i+1]&&xp>=tiers[i+1][1])i++;
        const [name,start]=tiers[i],next=tiers[i+1];
        return {i,name,start,next:next?.[0],end:next?.[1]};
    }
    function experience(s,f,until){
        const skills=new Map(),areas=new Map(),paths=new Map();
        const getSkill=name=>{
            const k=key(name);
            if(!skills.has(k))skills.set(k,{name:name.trim(),xp:0,links:new Set()});
            return skills.get(k);
        };
        let steps=0;
        for(const [id,n] of f.areas)areas.set(id,n*10);
        for(const t of s.tasks)if(t.skill?.trim())getSkill(t.skill).links.add(t.id);
        for(const p of s.journey?.paths||[]){
            const skill=getSkill(p.skill?.trim()||p.name),links=new Set();
            let xp=0;
            for(const r of outline(p).rows){
                const n=r.n;
                if(n.link){links.add(n.link);skill.links.add(n.link)}
                else if(step(n)&&!r.total&&n.when&&n.when!=="undated"&&n.when<=until){
                    steps++;xp+=10;skill.xp+=10;
                }
            }
            for(const id of links)xp+=(f.counts.get(id)||0)*10;
            paths.set(p.id,xp);
        }
        for(const sk of skills.values())for(const id of sk.links)sk.xp+=(f.counts.get(id)||0)*10;
        return {areas,paths,skills:[...skills.values()].filter(x=>x.xp).sort((a,b)=>b.xp-a.xp),steps,total:(steps+f.logs.length)*10};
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
    return {format,recordDate,blank,valid,parse,key,merge,share,matchRoutine,removeNode,facts,earned,prose,limit,outline,step,experience,rank,tiers};
})();
if(typeof module!=="undefined")module.exports=Journey;
