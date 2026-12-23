"use strict";
const JourneyUI=(()=>{
    const j=()=>S.journey||Journey.blank();
    const facts=()=>Journey.facts(S,today());
    const path=id=>j().paths.find(p=>p.id===id);
    const parent=id=>j().paths.find(p=>p.nodes.some(n=>n.id===id));
    const node=id=>parent(id)?.nodes.find(n=>n.id===id);
    const titleOf=(f)=>Journey.earned(f).find(n=>n.id===j().equipped)?.title;
    const label=(rpg,plain)=>j().plain?plain:rpg;
    const count=(n,word)=>n+" "+word+(n===1?"":"s");
    const b=(a,t,c="soft wide",v="")=>btn("jr"+a,t,c,v);
    const row=(a,id,head,info,im="star")=>b(a,sprite(im,26)+`<div class="grow"><b>${esc(head)}</b>${sub(esc(info))}</div>`+icon("right",16),"jRow",id);
    const group=x=>`<div class="panel jGroup">${x}</div>`;
    const note=(h,id,s="",limit=320,rows=3)=>`<label class="field">${esc(h)}<textarea name="${id}" rows="${rows}" maxlength="${limit}">${esc(s)}</textarea></label>`;
    const input=(h,id,value="",n=80,req=false)=>field(h,id,value,"text",`maxlength="${n}" ${req?"required":""}`);
    const todayYear=()=>today().slice(0,4);
    const displayWhen=d=>d==="undated"?"Date unknown":d.length===10?fmt(d,{day:"numeric",month:"short",year:"numeric"}):periodName(d);
    const periodName=d=>d==="undated"?"Beyond the calendar":d.length===4?d:fmt(d+"-01",{month:"long",year:"numeric"});
    const menu=(items,value)=>opts(items,value);
    const tabs=["Paths","Titles","Life story"];
    let view="",key="",prev=null,review=null,copy="",period="",draftTitle=null;
    function display(name,body,up=null){
        prev=up;
        const html=up?b("Back",icon("left",16)+esc(up[2]||"Back"),"text jBack"):`<div class="segment jTabs">${tabs.map((h,i)=>b(["Paths","Titles","Book"][i],i===1?label(h,"Records"):h,view===["Paths","Titles","Book"][i]?"on":"")).join("")}</div>`;
        modalView("journey",name,html+body,"setup journey");
    }
    function entry(){
        const data=j(),f=facts(),name=data.name||"Your journey",ep=titleOf(f);
        return b("Paths",sprite(data.avatar,36)+`<div class="grow"><h3>${esc(name)}</h3>${sub(esc(!data.plain&&ep?ep:data.paths.length?count(data.paths.length,"path")+" · "+count(f.wins.length,"milestone")+" · Life story":label("Skill trees, titles & your life story","Paths, records & your life story")))}</div>`+icon("right",17),"panel story jEntry");
    }
    const back=()=>prev?show(...prev):closeView();
    function profile(f){
        const data=j(),ep=titleOf(f),roles=[...new Set([...data.roles.split(","),...data.paths.map(p=>p.role||"")].map(t=>t.trim()).filter(Boolean))];
        return `<section class="panel jHero${S.settings.plain||data.plain?" flat":""}">
            ${line(`<div class="jAvatar">${sprite(data.avatar,42)}</div>`,b("Profile",icon("edit",16)+" Profile","soft"))}
            <h2>${esc(data.name||"Your journey")}</h2>
            ${ep&&!data.plain?`<b class="jEquipped">${sprite("star",18)} ${esc(ep)}</b>`:""}
            ${roles.length?sub(esc(roles.join(" · "))):sub("Choose a project or record a past achievement.")}
            ${data.gear||data.party?`<details><summary>${label("Equipment & party","Tools & support")}</summary>${sub(esc([data.gear,data.party].filter(Boolean).join("\n")))}</details>`:""}
        </section>`;
    }
    function meter(xp){
        const t=Journey.rank(xp);
        return `<div class="jMeter">${line(`<strong>${t.name}</strong>`,`<b>${xp.toLocaleString()} XP</b>`)}
          ${t.end?bar(xp-t.start,t.end-t.start)+sub((t.end-xp)+" XP to "+t.next):sub("Highest tier · practice continues")}</div>`;
    }
    function xpCard(x){
        const t=Journey.rank(x.total);
        return b("XP",`<span class="jStone gem${t.i}" aria-hidden="true">${sprite("star",23)}</span><div class="grow">${meter(x.total)}</div>${icon("right",16)}`,"jXP");
    }
    function experience(){
        const f=facts(),x=Journey.experience(S,f,today());
        const rows=arr=>group(arr.map(([name,xp,im])=>`<div class="jRow">${sprite(im,26)}<div class="grow"><b>${esc(name)}</b>${meter(xp)}</div></div>`).join(""));
        display("Practice history",`<section class="panel jBox">${meter(x.total)}
            <p>${count(f.logs.length,"check-in")} · ${count(x.steps,"project step")}</p>
            ${sub("Your tier shows how much you’ve logged here. It says nothing about your ability. There’s no streak to lose.")}
            <details><summary>How XP works</summary>
            <p>Every full or small check-in earns 10 XP. A finished project step earns 10 XP if it has no smaller steps or linked routine. A linked routine counts through its check-ins. Titles and past awards carry no points.</p>
            <p>${Journey.tiers.map(([name,min])=>name+" "+min).join(" · ")} XP</p>
            <p>Skill and area totals are different views of your history. Linking one routine twice to the same skill counts it once. The overall total counts each check-in once across all skills. Edits and undo recalculate these totals.</p></details></section>
            <h3 class="section">Skills</h3>${sub("Name a skill on a routine or path. Matching names combine past practice. An unnamed path uses its own name.")}
            ${x.skills.length?rows(x.skills.map(s=>[s.name,s.xp,"leaf"])):""}
            <h3 class="section">Life areas</h3>${sub("Areas appear after the first check-in.")}
            ${rows(S.areas.filter(a=>x.areas.has(a.id)).map(a=>[a.name,x.areas.get(a.id),a.icon]))}`,["Paths"]);
    }
    const targetDate=n=>n?.due&&!n.when?" · "+fmt(n.due,{day:"numeric",month:"short",year:"numeric"}):"";
    function paths(){
        const data=j(),f=facts(),xp=Journey.experience(S,f,today());
        const items=data.paths.map(p=>{
            const done=p.nodes.filter(n=>n.when).length;
            const outline=Journey.outline(p),next=outline.next?.n;
            const goal=p.nodes.find(n=>n.kind==="title"&&!n.when);
            return b("Tree",`<div class="grow">${line(`<b>${esc(p.name)}</b>`,`<small>${done} / ${p.nodes.length}</small>`)}
                ${bar(done,p.nodes.length)}${sub(esc(next?"Next · "+next.name+targetDate(next):p.nodes.length?"All recorded":"Add your first step"))}
                ${!data.plain&&(goal||xp.paths.get(p.id))?`<small class="jTrail">${esc([goal?.title,xp.paths.get(p.id)?xp.paths.get(p.id)+" XP":""].filter(Boolean).join(" · "))}</small>`:""}</div>${icon("right",18)}`,"panel jPath",p.id);
        }).join("");
        display("Journey",profile(f)+(data.plain?"":xpCard(xp))+
            line(title(label("Skill trees","Paths")),b("NewPath",icon("plus",15)+" New","text"),"section")+
            (items||sub("Start with a big goal. Break it into steps as you go."))+
            b("Presets","Browse "+Library.paths.length+" starter paths",items?"soft wide":"primary wide")+
            b("Import","Import a journey","outline wide")+b("Prompt","Get a prompt for a chat app","text wide")+
            (data.plain&&xp.areas.size?group(S.areas.filter(a=>xp.areas.has(a.id)).map(a=>`<div class="jRow">${esc(a.name)} · ${count(f.areas.get(a.id),"check-in")}</div>`).join("")):""));
    }
    function branchMap(p){
        if(S.settings.plain||p.nodes.length<3||p.nodes.length>14||!p.nodes.some(n=>n.within!=null||n.after!=null))return "";
        const depth=[],columns=[];
        p.nodes.forEach((n,i)=>{
            const a=n.within??n.after,d=a==null?0:depth[a]+1;
            depth.push(d);(columns[d]??=[]).push(i);
        });
        const max=Math.max(...columns.map(c=>c.length));
        if(max>5||columns.length>5)return "";
        const pos=p.nodes.map((n,i)=>{
            const col=columns[depth[i]];
            return [(depth[i]+.5)*100/columns.length,(col.indexOf(i)+.5)*100/col.length];
        });
        const edges=p.nodes.map((n,i)=>{
            const par=n.within??n.after;
            if(par==null)return "";
            const [x,y]=pos[par],[a,b]=pos[i],mid=(a+x)/2;
            return `<path vector-effect="non-scaling-stroke" d="M${x} ${y} C${mid} ${y} ${mid} ${b} ${a} ${b}"/>`;
        }).join("");
        const pins=p.nodes.map((n,i)=>btn("jrQuest",String(i+1),"jPin"+(n.when?" achieved":"")+(n.kind==="title"?" goal":""),n.id,(i+1)+". "+n.name+(n.when?", recorded":""),`style="left:${pos[i][0]}%;top:${pos[i][1]}%"`)).join("");
        return `<div class="panel jMap" style="height:${max*54+12}px"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${pins}</div>`;
    }
    const legacy=n=>!n.kind||n.kind==="legacy";
    function nodesView(p,rows,f){
        return rows.map(({n,i,total,done})=>{
            const num=f.counts.get(n.link)||0;
            const info=n.when?"Recorded · "+displayWhen(n.when):total?done+" / "+count(total,"step")+" complete":n.link&&original(n.link)?num+" / "+(n.target||1)+" check-ins"+(num>=(n.target||1)?" · Review":""):n.kind==="title"?"Ready for evidence":legacy(n)?"Earlier milestone":"Ready to work on";
            return b("Quest",`<span class="jNode">${n.when?icon("check",18):i+1}</span><div class="grow">${!j().plain&&n.kind==="title"?`<small class="jTrail">${sprite("star",16)} ${esc(n.title)}</small>`:""}<b>${esc(n.name)}</b>${total?bar(done,total):""}${sub(esc(info+targetDate(n)))}</div>${icon("right",15)}`,"jQuest"+(n.when?" won":""),n.id);
        }).join("");
    }
    function tree(p){
        const f=facts(),outline=Journey.outline(p);
        const done=p.nodes.filter(n=>n.when).length,goal=outline.roots.find(r=>!r.n.when&&r.n.kind==="title");
        const next=outline.next;
        const roots=outline.roots;
        display(p.name,`${line(`<b>${done} of ${p.nodes.length} recorded</b>`,b("EditPath","Edit path","text",p.id))}${bar(done,p.nodes.length)}
            ${sub(esc([p.role,p.skill].filter(Boolean).join(" · ")))}
            ${next&&next.depth?row("Quest",next.n.id,next.n.name,"Next step · "+p.nodes[next.n.within].name+targetDate(next.n),"leaf"):""}
            ${branchMap(p)}
            ${p.nodes.length>4?'<label class="field">Find a step<input type="search" id="jFind" placeholder="Search all branches"></label>':""}
            <div id="jResults" class="jTree">${nodesView(p,roots,f)}</div>
            ${!p.nodes.length?sub("Choose a final outcome or start with the work. Open any unfinished item to break it down."):""}
            ${goal?b("Bulk","Add steps to the goal","primary wide",goal.n.id):b("Goal",label("Plan a title","Plan a major outcome"),"primary wide",p.id)}
            ${b("NewQuest","Add a top-level step","soft wide",p.id)}
            ${p.nodes.length?b("Share","Share this path","outline wide",p.id):""}`,["Paths","","All paths"]);
        if($("#jFind"))$("#jFind").oninput=e=>{
            const q=Journey.key(e.target.value);
            const found=q?outline.rows.filter(r=>Journey.key([r.n.name,r.n.title,r.n.challenge].join(" ")).includes(q)):roots;
            $("#jResults").innerHTML=nodesView(p,found,f)||sub("No match in this path.");
        };
    }
    function quest(n){
        const p=parent(n.id),pre=p.nodes[n.after],data=j(),f=facts(),t=original(n.link),total=f.counts.get(n.link)||0;
        const {rows}=Journey.outline(p),r=rows[p.nodes.indexOf(n)],up=p.nodes[n.within],step=Journey.step(n),ready=r.total===r.done;
        const route=up?["Quest",up.id,up.name]:["Tree",p.id,p.name];
        display(step?"Project step":n.kind==="title"?label("Title","Major outcome"):"Earlier milestone",`
            ${up?b("Tree",icon("steps",16)+esc(p.name)+" · All branches","text wide",p.id):""}
            <div class="panel jBox">
            ${!data.plain&&!step?`<div class="eyebrow">${legacy(n)?"Earlier name":n.when?"Earned":"Title"} · ${esc(n.title)}</div>`:""}
            ${title(n.name)}${targetDate(n)?sub(esc("Target"+targetDate(n))):""}${n.challenge!==n.name?`<p>${esc(n.challenge)}</p>`:""}${n.tip?sub(esc(n.tip)):""}
            ${n.context?`<p class="inset">${esc(n.context)}</p>`:""}
            ${r.total?bar(r.done,r.total)+sub(r.done+" of "+count(r.total,"step")+" complete"):""}</div>
            ${pre?row("Quest",pre.id,pre.name,"Suggested first · "+(pre.when?"Recorded":"Optional"),"leaf"):""}
            ${t?`<div class="panel jBox"><b>${esc(t.title)}</b>${bar(total,n.target||1)}${sub("All-time practice · "+total+" of "+(n.target||1)+" check-ins. You decide when the work is complete.")}${t.paused||t.archived?sub("Routine paused or archived."):schedule(S,today()).some(i=>i.id===t.id)?b("Practice","Open today’s routine","soft wide",t.id):""}</div>`:n.link?sub("This routine is gone. You can link another in Edit."):""}
            ${n.when?`<h3>Recorded · ${esc(displayWhen(n.when))}</h3>${sub(esc(n.proof))}${!data.plain&&n.kind==="title"?equipButton(n.id):""}${b("Record","Edit record","soft wide",n.id)}${b("Portfolio","Preview a portfolio note","outline wide",n.id)}`:
                ready?(step?b("Done","Complete step"+(!data.plain&&!n.link&&!r.total?" · +10 XP":""),"primary wide",n.id):b("Record",n.kind==="title"?label("Confirm title with evidence","Record evidence"):"Record what I did","primary wide",n.id)):sub("Finish the remaining steps first.")}
            ${!n.when?b("Bulk",icon("plus",16)+"Break into steps","soft wide",n.id):""}
            ${r.children.length?`<div class="jTree">${nodesView(p,r.children,f)}</div>`:""}
            ${b("EditQuest","Edit & link routine","outline wide",n.id)}
            ${n.when&&!r.locked?b("Reopen","Reopen milestone","text wide",n.id):""}
            ${r.locked?sub("Reopen the completed parent first to remove or reopen this step."):b("Remove","Remove from path","text wide",n.id)}`,route);
    }
    function equipButton(id){return b("Equip",j().equipped===id?"Take off title":"Wear this title","primary wide",id)}
    function titles(){
        const f=facts(),data=j(),rewards=data.plain?f.wins:Journey.earned(f);
        const earlier=f.wins.filter(legacy);
        const list=rewards.slice().reverse().map(n=>row("Quest",n.id,label(n.title,n.name),(!data.plain&&data.equipped===n.id?"Wearing · ":"")+label(n.name,displayWhen(n.when)))).join("");
        display(label("Titles","Records"),`${line(title(count(rewards.length,label("title","record"))),b("Goal","Add your own","text"),"section")}
            ${sub(label("Save a title for a major accomplishment. Finish its steps and record the evidence. No amount of XP awards a title.","Record major outcomes here. Use project steps for everyday work."))}
            ${list?group(list):""}${b("Shelf",label("Browse distinctions","Browse outcomes"),"primary wide")}
            ${!data.plain&&earlier.length?b("Earlier","Review "+count(earlier.length,"earlier record"),"soft wide"):""}`);
    }
    function earlier(){
        const entries=facts().wins.filter(legacy);
        display("Earlier records",form("journeyForm",`<p>Earlier versions named every milestone. Your dates and evidence are safe. Select only the major achievements you want to keep as titles.</p>
          ${entries.map(n=>`<label class="jPick"><input type="checkbox" name="keep" value="${esc(n.id)}"><span>${esc(n.title)}${sub(esc(n.name+" · "+displayWhen(n.when)))}${sub(esc(n.proof))}</span></label>`).join("")}`,"Confirm selected titles"),["Titles"]);
    }
    const bank=[...Library.titles,...Library.paths.map(p=>({...p.nodes[0],group:"Project outcomes"}))];
    function shelf(){
        display(label("Title ideas","Milestone ideas"),`<p>${bank.length} examples. Choose a major outcome you can back up with evidence. You can add steps after saving.</p>
            <label class="field">Search<input id="jSearch" type="search" placeholder="Try degree, book or service"></label>
            ${selectField("Category","jGroup",opts([["","All categories"],...[...new Set(bank.map(n=>n.group))].map(s=>[s,s])],""))}
            <div id="jMatches" aria-live="polite"></div>`,["Titles"]);
        const filter=()=>{
            const term=Journey.key($("#jSearch").value),g=$('[name="jGroup"]').value;
            const matches=bank.flatMap((n,i)=>(!g||g===n.group)&&Journey.key([j().plain?"":n.title,n.name,n.challenge,n.group].join(" ")).includes(term)?
                [row("Idea",String(i),label(n.title,n.name),label(n.name,n.group))]:[]);
            $("#jMatches").innerHTML=matches.length?group(matches.join("")):sub("No matching ideas.")+b("Goal","Write your own","soft wide");
        };
        $("#jSearch").oninput=filter;$('[name="jGroup"]').onchange=filter;filter();
    }
    function book(){
        const f=facts(),data=j();
        const dates=[...f.logs.map(x=>x.day),...f.wins.filter(x=>x.when!=="undated").map(x=>x.when),...Object.keys(S.journal),...Object.keys(data.chapters).filter(d=>d!=="undated"),today()];
        const years=[...new Set(dates.map(d=>d.slice(0,4)))].sort().reverse();
        if(f.wins.some(n=>n.when==="undated")||data.chapters.undated)years.push("undated");
        if(!period||!years.includes(period==="undated"?period:period.slice(0,4)))period=todayYear();
        const year=period==="undated"?period:period.slice(0,4);
        const months=[...new Set(dates.filter(d=>d.startsWith(year)&&d.length>=7).map(d=>d.slice(0,7)))].sort().reverse();
        if(period.length>4&&!months.includes(period))period=year;
        const m=Journey.facts(S,today(),period),lines=Journey.prose(S,period,today());
        const notes=Object.keys(S.journal).filter(d=>d.startsWith(period)&&d<=today()).sort().reverse();
        const energy=notes.filter(d=>S.journal[d].energy);
        const low=energy.filter(d=>S.journal[d].energy==="low");
        const checkDays=new Set(m.logs.filter(x=>x.small).map(x=>x.day));
        const snapshot=low.length>=3?`<p class="inset">On ${low.filter(d=>checkDays.has(d)).length} of the ${low.length} days you marked low energy, you recorded a small version. ${b("Light","Review today’s lighter options","text wide")}</p>`:"";
        display("Life story",`<div class="jPeriods">${selectField("Year","jYear",menu(years.map(y=>[y,y==="undated"?"Undated":y]),year))}${selectField("Chapter","jMonth",menu([[year,year==="undated"?"Undated":"Whole year"],...months.map(d=>[d,fmt(d+"-01",{month:"long"})])],period))}</div>
            <article class="panel jPaper"><div class="eyebrow">${count(m.days.length,"active day")} · ${count(m.wins.length,"milestone")}</div>
            ${title(periodName(period))}${lines.length?lines.map(l=>`<p>${esc(l)}</p>`).join(""):`<p>Your check-ins and dated milestones will write this chapter. You can start with a memory of your own.</p>`}
            ${b("Memory",data.chapters[period]?"Edit my words":"Add my own words","outline wide")}</article>
            ${sub("Written on your device from recorded dates. Edits and undo update the story. Journal entries stay separate.")}
            ${lines.length?b("CopyStory","Preview chapter to copy","text wide"):""}${snapshot}
            ${m.wins.length?title("Milestones",3)+group(m.wins.slice().reverse().map(n=>row("Quest",n.id,n.name,displayWhen(n.when)+" · "+n.path)).join("")):""}
            ${m.days.length?`<details><summary>Days in this chapter</summary>${group(m.days.slice().reverse().map(d=>row("Day",d,longDate(d),"Review the saved day","sun")).join(""))}</details>`:""}
            ${notes.length?`<details><summary>Reflections · ${notes.length}</summary>${notes.map(d=>b("Note",longDate(d),"text wide",d)).join("")}</details>`:""}`);
        $('[name="jYear"]').onchange=e=>{period=e.target.value;book()};
        $('[name="jMonth"]').onchange=e=>{period=e.target.value;book()};
    }

    function editor(type,id){
        const data=j();
        const panel=(heading,body,saveAs,up)=>display(heading,form("journeyForm",body,saveAs),up);
        if(type==="Profile")return panel("Your profile",
            input("Name or nickname", "name",data.name,60)+selectField("Companion symbol","avatar",opts(icons.map(x=>[x,x[0].toUpperCase()+x.slice(1)]),data.avatar))+
            input("Other roles · separate with commas","roles",data.roles,200)+sub("Path roles also appear on your profile.")+
            input("Equipment · tools you use","gear",data.gear,200)+input("Party · people or groups who help","party",data.party,200)+
            sub("Private on this device. Use nicknames and keep backups safe.")+check("plain","Simple language",data.plain,"Hide fantasy titles and levels. Keep paths, records and your story."),"Save profile",["Paths"]);
        if(type==="Memory")return panel(periodName(period),note("What do you want to remember?","text",data.chapters[period],1600,8)+sub("These words appear in the chapter. Clear the field to remove them."),"Save memory",["Book"]);
        if(type==="NewPath"||type==="EditPath"){
            const p=path(id);
            panel(p?"Edit path":"New path",input("Path name","name",p?.name,80,true)+input("Role · optional","role",p?.role,60)+input("Skill · optional","skill",p?.skill,60)+sub("Use a skill like Writing to combine practice across paths and routines. Leave blank to use the path name."),"Save path",p?["Tree",p.id]:["Paths"]);
            if(p)$(".journey .inner").insertAdjacentHTML("beforeend",b("DeletePath","Remove path","text wide",p.id));
            return;
        }
        if(type==="Record"){
            const n=node(id);
            return panel("Record achievement",title(n.name,3)+`<p>${esc(n.challenge)}</p>`+
                field("When did you do it?","when",n.when==="undated"?"":n.when||today(),"text",'maxlength="10" placeholder="YYYY-MM-DD"',"Use YYYY, YYYY-MM or YYYY-MM-DD. Leave blank if unknown.")+
                note("What did you do? Include a result or reference.","proof",n.proof,1000,4)+
                sub("Use the real award name for a qualification. Avoid certificate numbers. This record is self-reported.")+
                check("confirm","I’ve met this requirement",false),"Save achievement",["Quest",id]);
        }
        if(type==="Bulk"){
            const owner=node(id);
            return panel("Break into steps",title(owner.name,3)+sub("One step per line. You can open any step to add more levels. Each branch needs finishing before its parent.")+
                note("Steps","lines","",30000,8)+sub("Up to 100 characters per step. You can also paste a list."),"Add steps",["Quest",id]);
        }
        const editing=type==="EditQuest",n=editing?node(id):draftTitle||{};
        const p=editing?parent(id):path(id),goal=type==="Goal"||editing&&!Journey.step(n);
        const options=p?p.nodes.slice(0,editing?p.nodes.indexOf(n):p.nodes.length):[];
        const routines=S.tasks.filter(t=>!t.archived||t.id===n.link);
        const choices=options.flatMap((x,i)=>!x.when||n.within===i?[[String(i),(i+1)+". "+x.name]]:[]);
        panel(editing?"Edit milestone":goal?label("Major title","Major outcome"):"New step",
            (p?sub(esc(p.name)):selectField("Path","path",opts([["","Personal milestones"],...data.paths.filter(p=>Journey.key(p.name)!=="personal milestones").map(p=>[p.id,p.name])],"")))+
            input(goal?"Major accomplishment":"Step","name",n.name,100,true)+
            (goal?input(label("Title to unlock","Record label"),"title",n.title,80,true)+sub("Use a title for something you would still be proud of years from now."):"")+
            (legacy(n)&&editing?check("promote","Treat as a major accomplishment",false,"Select only for a significant outcome. Existing evidence will count."):"")+
            (goal&&p&&!editing&&p.nodes.some(x=>x.within==null&&Journey.step(x))?check("wrap","Include existing top-level steps",true,"Finish these branches before you record this title."):"")+
            (!goal&&choices.length?selectField("Part of","within",opts([["","Top level"],...choices],n.within==null?"":String(n.within))):"")+
            note(goal?"What evidence will show you achieved it?":"What counts as done? · optional","challenge",n.challenge)+note("First step or resource · optional","tip",n.tip,240,2)+
            field("Target date · optional","due",n.due||"","date",'min="1900-01-01" max="2199-12-31"',"Earlier dates bring ready steps forward. Dates stay private and don’t schedule alerts.")+
            (options.length?selectField("Suggested first · optional","after",opts([["","No suggestion"],...options.map((x,i)=>[String(i),x.name])],n.after==null?"":String(n.after))):"")+
            selectField("Practice routine · optional","link",opts([["","None"],...routines.map(t=>[t.id,t.title+" · "+area(t.area).name+" · "+clock(t.time)])],n.link||""))+
            field("Review after this many check-ins","target",n.target||1,"number",'required min="1" max="9999"',"All recorded dates count. Linked steps use practice XP from the routine.")+
            (n.context?note("Private context","context",n.context,280):"")+
            (n.when?sub("Edits change the existing record too. Reopen it first if the requirement is new."):""),
            goal?"Save milestone":"Save step",editing?["Quest",id]:draftTitle?["Shelf"]:p?["Tree",p.id]:["Titles"]);
    }
    function preview(name,what,body,up){
        copy=body;
        display(name,`<p>${esc(what)}</p><label class="field">Text to copy<textarea readonly id="jCopy" rows="11">${esc(body)}</textarea></label>${b("Copy","Copy text","primary wide")}<div role="status" id="jCopied"></div>`,up);
    }
    function light(){
        const list=schedule(S,today()).filter(t=>t.mini&&!closed(t.log)&&!t.log.held);
        display("Lighter options",`<p>Choose a smaller version for today. Times and reminders stay as planned.</p>${list.length?group(list.map(t=>row("Practice",t.id,t.title,t.mini,"leaf")).join("")):sub("Add a small version in a routine’s More options.")}`,["Book"]);
    }
    function show(type,id=""){
        view=type;key=id;
        const data=j(),f=facts();
        switch(type){
            case "ImportBack":planDraft=review.d;review=null;return importPlan(true);
            case "Paths":return paths();
            case "Tree":return path(id)?tree(path(id)):show("Paths");
            case "Quest":return node(id)?quest(node(id)):show("Paths");
            case "Titles":return titles();
            case "Shelf":return shelf();
            case "Book":return book();
            case "Light":return light();
            case "Prompt":return preview("Journey prompt","Paste these instructions into a chat app. Only this text is copied. You decide what to tell it.",
                'Help me design a kotsukotsu project. Ask about my outcome, evidence, and the phases, deliverables and smallest useful actions. Give everyday work kind "step". Reserve kind "title" for a rare, substantial achievement such as a degree or an entire published book. One title per major project, always at the root. Never invent achievements. Return only JSON like {"format":"kotsukotsu.journey/2","paths":[{"name":"A book","skill":"Writing","nodes":[{"kind":"title","name":"Publish a book","title":"Author of Record","challenge":"Publish a finished full-length book for readers."},{"kind":"step","name":"Manuscript","challenge":"Complete the full text.","within":0},{"kind":"step","name":"Opening chapter","challenge":"Revise chapter one.","within":1}]}]}. Up to 40 uniquely named paths (80 characters), optional skill or role (60), up to 2000 nodes each. Each needs name (100), challenge (320), kind and only for titles a title (80). Optional within is the zero-based index of an earlier parent. Nest freely. Optional tip (240), after (earlier suggestion), routine (200), target (1–9999). No IDs, evidence or results. Keep under 256 KiB.',["Paths"]);
            case "Earlier":return earlier();
            case "XP":return experience();
            case "Presets":return display("Choose a path",sub("Each path leads to one major outcome. Change the outline to match your own project.")+group(Library.paths.map((p,i)=>row("Preset",String(i),p.name,p.nodes[0].title,["book","star","book","leaf","house","heart","cup","sun"][i])).join(""))+b("NewPath","Make a custom path","outline wide"),["Paths"]);
            case "Preset":{
                const p=Library.paths[+id],existing=data.paths.find(x=>Journey.key(x.name)===Journey.key(p.name));
                return display(p.name,sub(esc(label("Final title · "+p.nodes[0].title,"Finish the steps and confirm the result.")))+group(p.nodes.map((n,i)=>`<div class="jRow"><div class="grow"><b>${i+1}. ${esc(n.name)}</b>${sub(esc(n.challenge))}${n.within==null?"":sub("Part of "+(n.within+1))}</div></div>`).join(""))+
                (existing?b("Tree","Open saved path","primary wide",existing.id):b("Take","Add this path","primary wide",id)),["Presets"]);
            }
            case "Share":{
                const p=path(id);
                return preview("Share a path","Check for personal details in names, roles, skills and instructions. Results, dates, private context and routine links stay on your device. Paste into Import a plan.",Journey.share(p),["Tree",id]);
            }
            case "Portfolio":{
                const n=node(id);
                return preview("Portfolio note","Only the text below goes to your clipboard. Check names and details before sharing.",[n.name,displayWhen(n.when),n.proof].join("\n"),["Quest",id]);
            }
            case "CopyStory":return preview("Copy chapter","Check the text, including your personal memories. No separate journal entries are copied.",[periodName(period),...Journey.prose(S,period,today())].join("\n\n"),["Book"]);
            case "Bulk":case "Goal":case "NewPath":case "EditPath":case "Profile":case "Record":case "Memory":case "NewQuest":case "EditQuest":return editor(type,id);
        }
    }
    function persistJourney(data,next,id="",message=""){
        if(!Journey.valid(data))return notice("Check the fields, branch order and unfinished steps. Each path holds up to 2,000 items.");
        const old=S.journey;
        S.journey=data;
        if(!persist()){
            S.journey=old;
            render();
            return $("#journeyForm")?formError("Couldn’t save. The previous version is safe."):notice("Couldn’t save your changes.");
        }
        render();show(next,id);
        if(message)notice(message);
    }
    const clone=()=>JSON.parse(JSON.stringify(j()));
    const find=(data,id)=>data.paths.flatMap(p=>p.nodes).find(n=>n.id===id);
    function save(el){
        const fd=new FormData(el),v=Object.fromEntries([...fd].map(([k,v])=>[k,v.trim()]));
        const data=clone(),p=data.paths.find(p=>p.id===key),n=find(data,key);
        switch(view){
            case "Profile":
                Object.assign(data,{name:v.name,avatar:v.avatar,roles:v.roles,gear:v.gear,party:v.party,plain:!!v.plain});
                return persistJourney(data,"Paths");
            case "Memory":
                if(v.text)data.chapters[period]=v.text;
                else delete data.chapters[period];
                return persistJourney(data,"Book");
            case "NewPath":case "EditPath":{
                if(!v.name)return formError("Name your path.");
                if(data.paths.some(x=>x!==p&&Journey.key(x.name)===Journey.key(v.name)))return formError("You already have a path with this name.");
                const item=p||{id:uid(),nodes:[]};
                if(!p)data.paths.push(item);
                Object.assign(item,{name:v.name,role:v.role,skill:v.skill});
                return persistJourney(data,"Tree",item.id);
            }
            case "Record":
                if(!v.proof||!v.confirm)return formError("Describe the result and confirm you met the requirement.");
                if(v.when&&(!Journey.recordDate(v.when)||v.when>today()))return formError("Use a real year, month or date through today.");
                n.proof=v.proof;n.when=v.when||"undated";
                return persistJourney(data,"Quest",key);
            case "Earlier":{
                const chosen=new Set(fd.getAll("keep"));
                if(!chosen.size)return formError("Select a major achievement to keep as a title.");
                for(const p of data.paths)for(const n of p.nodes)if(chosen.has(n.id)&&n.when&&legacy(n))n.kind="title";
                return persistJourney(data,"Titles");
            }
            case "Bulk":{
                const owner=data.paths.find(x=>x.nodes.includes(n));
                if(!owner||n.when)return formError("Reopen this item first.");
                const lines=v.lines.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
                if(!lines.length||lines.some(x=>x.length>100))return formError("Add a step on each line, up to 100 characters each.");
                if(lines.length+owner.nodes.length>Journey.limit)return formError("This path has room for "+(Journey.limit-owner.nodes.length)+" more steps.");
                const within=owner.nodes.indexOf(n);
                for(const name of lines)owner.nodes.push({kind:"step",name,challenge:name,id:uid(),within});
                return persistJourney(data,"Quest",key);
            }
            case "Goal":case "NewQuest":case "EditQuest":{
                const isGoal=view==="Goal"||n&&!Journey.step(n);
                if(!v.name||isGoal&&(!v.title||!v.challenge))return formError("Enter the accomplishment, title and evidence needed.");
                let owner=n?data.paths.find(x=>x.nodes.includes(n)):p||data.paths.find(x=>v.path?x.id===v.path:Journey.key(x.name)==="personal milestones");
                if(!owner){owner={id:uid(),name:"Personal milestones",role:"",nodes:[]};data.paths.push(owner)}
                const item=n||{id:uid()};
                if(!n&&owner.nodes.length>=Journey.limit)return formError("This path is full. Start another path.");
                const kind=isGoal?(n&&legacy(n)&&!v.promote?"legacy":"title"):"step";
                Object.assign(item,{name:v.name,kind,title:v.title||"",challenge:v.challenge||v.name,due:v.due,tip:v.tip,after:v.after?+v.after:null,within:v.within?+v.within:null,link:v.link,target:+v.target,context:v.context||""});
                if(!n&&v.wrap){
                    if(item.after!=null)return formError("Clear the suggested first step when grouping existing branches.");
                    for(const r of owner.nodes){
                        if(r.after!=null)r.after++;
                        if(r.within!=null)r.within++;
                        else if(Journey.step(r))r.within=0;
                    }
                    owner.nodes.unshift(item);
                }else if(!n)owner.nodes.push(item);
                draftTitle=null;
                return persistJourney(data,"Quest",item.id);
            }
        }
    }
    function reviewFile(paths,d){
        review={paths,d};
        const names=new Set(j().paths.map(p=>Journey.key(p.name)));
        const records=paths.flatMap((p,i)=>names.has(Journey.key(p.name))?[]:p.nodes.flatMap((n,k)=>n.proposal&&
            (n.proposal.date==="undated"||n.proposal.date<=today())?[{n,i,k}]:[]));
        const proposals=records.length?`<section class="panel jBox"><h3>Past achievements</h3>
            <p>Check dates and evidence. Untick anything uncertain. These stay open unless you confirm the list.</p>
            ${records.map(({n,i,k})=>`<label class="jPick"><input type="checkbox" data-path="${i}" name="achievement" value="${k}" checked><span>${esc(n.name)}${sub(esc(displayWhen(n.proposal.date)+" · "+n.proposal.evidence))}</span></label>`).join("")}
            ${check("attest","I confirm the selected achievements",false,"Only confirm records you know are accurate.")}</section>`:"";
        const rows=paths.map((p,i)=>{
            const known=names.has(Journey.key(p.name));
            return `<section class="panel jBox">
                <label class="jPick"><input name="pathChoice" type="checkbox" value="${i}" ${known?"disabled":p.optional?"":"checked"}><span>${esc(p.name)}${sub(known?"Already saved":(p.optional?"Optional · ":"")+count(p.nodes.length,"milestone"))}</span></label>
                <details><summary>Review entries</summary>${p.nodes.map(n=>`<p><b>${esc(n.name)}</b>${j().plain||!n.title?"":sub(esc(n.title))}${n.within==null?"":sub(esc("Part of "+p.nodes[n.within].name))}${sub(esc(n.challenge))}${n.tip?sub(esc(n.tip)):""}${n.context?sub(esc(n.context)):""}${n.routine?sub(esc((Journey.matchRoutine(n,S.tasks)?"Link practice · ":"No unique match · ")+n.routine)):""}</p>`).join("")}</details>
                </section>`;
        }).join("");
        view="ImportReview";key="";review.link=paths.some(p=>p.nodes.some(n=>Journey.matchRoutine(n,S.tasks)));
        display("Review journey",`<p>Only the paths you select will be added. Existing routines can count towards practice if their names match. You can edit these links later.</p>${records.length?'<p>Review past achievements below the paths. Without your confirmation, they stay open.</p>':''}${untouched()?check("clearStarters","Remove unused examples",true,"Only untouched starter routines will go."):""}${review.link?check("linkPractice","Use matching routines",true,"See Review entries to check the links."):""}${rows}${proposals}${b("Accept","Add selected paths","primary wide")}<p id="jError" role="alert"></p>`,["ImportBack"]);
        const update=e=>{
            if($('[name="linkPractice"]'))review.link=$('[name="linkPractice"]').checked;
            const attest=$('[name="attest"]');
            if(attest&&e&&["pathChoice","achievement"].includes(e.target.name))attest.checked=false;
            for(const el of document.querySelectorAll('[name="achievement"]')){
                el.disabled=!$('[name="pathChoice"][value="'+el.dataset.path+'"]').checked;
                el.parentElement.hidden=el.disabled;
            }
            const n=document.querySelectorAll('[name="pathChoice"]:checked').length;
            const wins=attest?.checked?document.querySelectorAll('[name="achievement"]:checked:not(:disabled)').length:0;
            const add=$('[data-act="jrAccept"]');add.disabled=!n;add.textContent=n?"Add "+count(n,"path")+(wins?" · "+count(wins,"achievement"):" · all open"):"No new paths selected";
        };
        $(".journey").onchange=update;update();
    }
    function accept(){
        if(!review)return;
        try{
            if(review.d.existing!==savedText||review.d.day!==today())throw Error("Your plan or the date changed. Go back and preview again.");
            const before=S;
            const paths=[...document.querySelectorAll('[name="pathChoice"]:checked')].map(el=>review.paths[+el.value]);
            const data=Journey.merge(S.journey,paths,uid,review.link?S.tasks:[]);
            if($('[name="attest"]')?.checked){
                for(const el of document.querySelectorAll('[name="achievement"]:checked:not(:disabled)')){
                    const p=review.paths[+el.dataset.path],source=p.nodes[+el.value].proposal;
                    if(source.date!=="undated"&&source.date>today())throw Error("Check the date again.");
                    const saved=data.paths.find(x=>Journey.key(x.name)===Journey.key(p.name));
                    if(!saved||S.journey?.paths.includes(saved))throw Error("Review changed paths again.");
                    Object.assign(saved.nodes[+el.value],{when:source.date,proof:source.evidence});
                }
            }
            const clear=untouched()&&$('[name="clearStarters"]')?.checked;
            S={...S,journey:data,guided:true,tasks:clear?[]:S.tasks,versions:clear?{}:S.versions,settings:{...S.settings,hideJourney:false}};
            delete S.newInstall;
            if(!persist()){S=before;throw Error("Couldn’t save. Try again.")}
            const after=savedText;
            review=null;
            go("progress");
            notice("Added "+count(paths.length,"path")+" to Journey",()=>{
                if(savedText!==after)return notice("Your plan changed. Use Edit path to remove a path.");
                S=before;go("progress");if(commit("Import undone")&&!S.guided&&!S.focus)guide();
            });
        }catch(e){$("#jError").textContent=e.message}
    }
    async function act(action,id,confirmed){
        if(!confirmed&&["Back","DeletePath"].includes(action)&&protectDraft(()=>act(action,id,true)))return;
        try{
            if(action==="Back")return back();
            if(action==="Accept")return accept();
            if(action==="Import")return importPlan();
            if(action==="Copy"){
                try{
                    if(native)native.copyInstructions(copy);
                    else await navigator.clipboard.writeText(copy);
                    $("#jCopied").textContent="Copied";
                }catch{$("#jCopy")?.select();if($("#jCopied"))$("#jCopied").textContent="Use Copy on the selected text."}
                return;
            }
            if(action==="Day")return go("today",id);
            if(action==="Note")return journal(id);
            if(action==="Practice"){go("today");return detail(id+"@"+today())}
            if(action==="Idea"){draftTitle=bank[+id];return show("Goal")}
            if(action==="NewQuest"||action==="Goal")draftTitle=null;
            if(action==="Done"){
                const data=clone(),n=find(data,id),p=data.paths.find(o=>o.nodes.includes(n));
                if(!n||n.when||!Journey.step(n))return;
                const r=Journey.outline(p).rows[p.nodes.indexOf(n)];
                if(r.done!==r.total)return notice("Finish the smaller steps first.");
                n.when=today();n.proof=n.challenge;
                const up=p.nodes[n.within];
                return persistJourney(data,up?"Quest":"Tree",up?.id||p.id,!r.total&&!n.link&&!data.plain?"Step complete · +10 XP":"Step complete");
            }
            if(action==="Take"){
                const data=Journey.merge(j(),[Library.paths[+id]],uid);
                return persistJourney(data,"Tree",data.paths.at(-1).id);
            }
            if(action==="Equip"){
                const data=clone();
                if(!Journey.earned(facts()).some(x=>x.id===id))return show("Titles");
                data.equipped=data.equipped===id?"":id;
                return persistJourney(data,"Paths");
            }
            if(["DeletePath","Reopen","Remove"].includes(action)){
                const deleting=action==="DeletePath",again=action==="Reopen";
                const msg=deleting?"This removes this path and all its milestones, evidence and titles. Your routines stay.":again?"This removes the completion date and evidence from the record and updates your story.":"This item and its record will be removed. Its steps move up one level. Your routines stay.";
                return display(deleting?"Remove path?":again?"Reopen milestone?":"Remove milestone?",`<p>${msg}</p>${b("Do"+action,again?"Reopen":"Remove","outline wide",id)}`,[deleting?"Tree":"Quest",id,"Cancel"]);
            }
            if(["DoDeletePath","DoReopen","DoRemove"].includes(action)){
                const data=clone(),p=data.paths.find(p=>p.id===id||p.nodes.some(n=>n.id===id));
                if(action==="DoDeletePath")data.paths=data.paths.filter(x=>x!==p);
                else if(action==="DoReopen"){const n=find(data,id);delete n.when;delete n.proof}
                else p.nodes=Journey.removeNode(p,p.nodes.findIndex(n=>n.id===id));
                if(!data.paths.some(p=>p.nodes.some(n=>n.when&&n.id===data.equipped)))data.equipped="";
                return persistJourney(data,action==="DoDeletePath"?"Paths":"Tree",p.id);
            }
            return show(action,id);
        }catch(e){notice(e.message)}
    }
    function load(raw,d){
        if(!/"format"\s*:\s*"kotsukotsu\.journey\/[12]"/.test(raw))return false;
        const first=raw.indexOf("{"),last=raw.lastIndexOf("}");
        const paths=Journey.parse(raw.slice(first,last+1));
        d.raw=raw;d.plan=null;d.day=today();d.existing=savedText;
        reviewFile(paths,d);return true;
    }
    return {entry,act,save,load,back,light};
})();
