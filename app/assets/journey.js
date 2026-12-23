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
            ${roles.length?sub(esc(roles.join(" · "))):sub("Pick a path or start with something you’ve already done.")}
            ${data.gear||data.party?`<details><summary>${label("Equipment & party","Tools & support")}</summary>${sub(esc([data.gear,data.party].filter(Boolean).join("\n")))}</details>`:""}
        </section>`;
    }
    function paths(){
        const data=j(),f=facts();
        let items=data.paths.map(p=>{
            const done=p.nodes.filter(n=>n.when).length;
            const next=p.nodes.find(n=>!n.when&&(n.after==null||p.nodes[n.after].when));
            return b("Tree",`<div class="grow">${line(`<b>${esc(p.name)}</b>`,`<small>${done} / ${p.nodes.length}</small>`)}
                ${bar(done,p.nodes.length)}${sub(esc(next?"Next · "+next.name:p.nodes.length?"All milestones recorded":"Add your first milestone"))}</div>`+icon("right",18),"panel jPath",p.id);
        }).join("");
        const practice=S.areas.filter(a=>f.areas.has(a.id)).map(a=>{
            const n=f.areas.get(a.id);
            return `<div class="jRow">${sprite(a.icon,25)}<div class="grow">${line(`<b>${esc(a.name)}</b>`,`<small>${label("Lv "+(1+Math.floor(n/5)),count(n,"check-in"))}</small>`)}
                ${!data.plain?bar(n%5,5)+sub(count(n,"check-in")+" · "+(5-n%5)+" to the next level"):""}</div></div>`;
        }).join("");
        display("Journey",profile(f)+
            line(title(label("Skill trees","Paths")),b("NewPath",icon("plus",15)+" New","text"),"section")+
            (items||sub("A path is a set of milestones you can adapt. Start one without changing your schedule."))+
            b("Presets","Browse 8 starter paths",items?"soft wide":"primary wide")+
            b("Import","Import a journey","outline wide")+b("Prompt","Get a prompt for a chat app","text wide")+
            (practice?`<h3 class="section">${label("Practice levels","Practice by area")}</h3>${sub(label("Five check-ins per level. Small versions count. Skills and qualifications need their own evidence.","Every check-in counts, including small versions."))}${group(practice)}`:""));
    }
    function branchMap(p){
        if(S.settings.plain||p.nodes.length<3||p.nodes.length>12||!p.nodes.some(n=>n.after!=null))return "";
        const depth=[],columns=[];
        p.nodes.forEach((n,i)=>{
            const d=n.after==null?0:depth[n.after]+1;
            depth.push(d);(columns[d]??=[]).push(i);
        });
        const max=Math.max(...columns.map(c=>c.length));
        if(max>4||columns.length>5)return "";
        const pos=p.nodes.map((n,i)=>{
            const col=columns[depth[i]];
            return [(depth[i]+.5)*100/columns.length,(col.indexOf(i)+.5)*100/col.length];
        });
        const edges=p.nodes.map((n,i)=>{
            if(n.after==null)return "";
            const [x,y]=pos[n.after],[a,b]=pos[i],mid=(a+x)/2;
            return `<path vector-effect="non-scaling-stroke" d="M${x} ${y} C${mid} ${y} ${mid} ${b} ${a} ${b}"/>`;
        }).join("");
        const pins=p.nodes.map((n,i)=>btn("jrQuest",String(i+1),"jPin"+(n.when?" achieved":""),n.id,(i+1)+". "+n.name+(n.when?", recorded":""),`style="left:${pos[i][0]}%;top:${pos[i][1]}%"`)).join("");
        return `<div class="panel jMap" style="height:${max*56+14}px"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${pins}</div>`;
    }
    function tree(p){
        const f=facts();
        const done=p.nodes.filter(n=>n.when).length;
        const body=p.nodes.map((n,i)=>{
            const parent=n.after==null?null:p.nodes[n.after];
            const num=f.counts.get(n.link)||0;
            const info=n.when?"Recorded · "+displayWhen(n.when):parent&&!parent.when?"Suggested first · "+parent.name:n.link&&original(n.link)?num+" / "+(n.target||1)+" check-ins"+(num>=(n.target||1)?" · Review":""):"Ready to try";
            const branch=parent?`<small class="jBranch">${icon("arrow",13)} From ${n.after+1}</small>`:"";
            return b("Quest",`<span class="jNode">${n.when?icon("check",19):i+1}</span><div class="grow">${branch}<b>${esc(n.name)}</b>${sub(esc(info))}${n.when&&!j().plain?`<small>${esc(n.title)}</small>`:""}</div>`+icon("right",15),"jQuest"+(n.when?" won":"")+(parent?" branch":""),n.id);
        }).join("");
        display(p.name,`${line(`<b>${done} of ${p.nodes.length} recorded</b>`,b("EditPath","Edit path","text",p.id))}${bar(done,p.nodes.length)}
            ${sub(esc([p.role,"Follow a branch or record prior experience."].filter(Boolean).join(" · ")))}
            ${branchMap(p)}<div class="jTree">${body}</div>${b("NewQuest",label("Add quest","Add milestone"),"primary wide",p.id)}
            ${p.nodes.length?b("Share","Share this path","outline wide",p.id):""}`,["Paths","","All paths"]);
    }
    function quest(n){
        const p=parent(n.id),pre=p.nodes[n.after],data=j(),f=facts(),t=original(n.link),total=f.counts.get(n.link)||0;
        display(label("Quest","Milestone"),`<div class="panel jBox">${!data.plain?`<div class="eyebrow">${n.when?"Earned":"Title"} · ${esc(n.title)}</div>`:""}${title(n.name)}
            <p>${esc(n.challenge)}</p>${n.tip?sub(esc(n.tip)):""}
            ${n.context?`<p class="inset">${esc(n.context)}</p>`:""}</div>
            ${pre?row("Quest",pre.id,pre.name,"Suggested first · "+(pre.when?"Recorded":"Optional"),"leaf"):""}
            ${t?`<div class="panel jBox"><b>${esc(t.title)}</b>${bar(total,n.target||1)}${sub("All-time practice · "+total+" of "+(n.target||1)+" check-ins. You decide when you’ve met the milestone.")}${t.paused||t.archived?sub("Routine paused or archived."):schedule(S,today()).some(i=>i.id===t.id)?b("Practice","Open today’s routine","soft wide",t.id):""}</div>`:n.link?sub("This routine is gone. You can link another in Edit."):""}
            ${n.when?`<h3>Recorded · ${esc(displayWhen(n.when))}</h3>${sub(esc(n.proof))}${data.plain?"":equipButton(n.id)}${b("Record","Edit record","soft wide",n.id)}${b("Portfolio","Preview a portfolio note","outline wide",n.id)}`:
                b("Record","Record what I did","primary wide",n.id)}
            ${b("EditQuest",label("Edit quest & link routine","Edit milestone & link routine"),"soft wide",n.id)}
            ${n.when?b("Reopen","Reopen milestone","text wide",n.id):""}
            ${b("Remove","Remove from path","text wide",n.id)}`,["Tree",p.id,p.name]);
    }
    function equipButton(id){return b("Equip",j().equipped===id?"Take off title":"Wear this title","primary wide",id)}
    function titles(){
        const f=facts(),wins=Journey.earned(f),data=j(),badges=Journey.badges(f);
        const rewards=data.plain?f.wins:wins;
        const list=rewards.slice().reverse().map(n=>row(n.id.startsWith("badge-")?"Badge":"Quest",n.id,label(n.title,n.name),(!data.plain&&data.equipped===n.id?"Wearing · ":"")+label(n.name,n.when||"Recorded"))).join("");
        display(label("Titles","Records"),`${line(title(count(rewards.length,label("title","record"))),b("NewQuest","Add your own","text"),"section")}
            ${sub(label("Titles are yours to name. Log the real achievement and choose one title for your profile.","Write what you did and when. A check-in alone never records a qualification."))}
            ${b("Shelf",label("Browse title ideas","Browse milestones"),"primary wide")}
            ${list?group(list):""}
            ${data.plain?"":`<h3 class="section">From your check-ins</h3>${sub("These follow the saved record. An undo can change them.")}${group(badges.filter(n=>!n.earned).map(n=>row("Badge",n.id,n.title,n.name,"leaf")).join(""))}`}`);
    }
    const bank=[...Library.titles,...Library.paths.flatMap(p=>p.nodes.map(n=>({...n,group:p.name})))];
    function shelf(){
        display(label("Title ideas","Milestone ideas"),`<p>${bank.length} examples. Adapt any requirement before you save it. Adding an idea creates an open milestone.</p>
            <label class="field">Search<input id="jSearch" type="search" placeholder="Try degree, cooking or Python"></label>
            ${selectField("Category","jGroup",opts([["","All categories"],...[...new Set(bank.map(n=>n.group))].map(s=>[s,s])],""))}
            <div id="jMatches" aria-live="polite"></div>`,["Titles"]);
        const filter=()=>{
            const term=Journey.key($("#jSearch").value),g=$('[name="jGroup"]').value;
            const matches=bank.flatMap((n,i)=>(!g||g===n.group)&&Journey.key([j().plain?"":n.title,n.name,n.challenge,n.group].join(" ")).includes(term)?
                [row("Idea",String(i),label(n.title,n.name),label(n.name,n.group))]:[]);
            $("#jMatches").innerHTML=matches.length?group(matches.join("")):sub("No matching ideas.")+b("NewQuest","Write your own","soft wide");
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
            panel(p?"Edit path":"New path",input("Path name","name",p?.name,80,true)+input("Role · optional","role",p?.role,60)+sub("For example, a path called Piano with the role Musician."),"Save path",p?["Tree",p.id]:["Paths"]);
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
        const editing=type==="EditQuest",n=editing?node(id):draftTitle||{};
        const p=editing?parent(id):path(id),options=p?p.nodes.slice(0,editing?p.nodes.indexOf(n):p.nodes.length):[];
        const routines=S.tasks.filter(t=>!t.archived||t.id===n.link);
        panel(label(editing?"Edit quest":"New quest",editing?"Edit milestone":"New milestone"),
            (p?sub(esc(p.name)):selectField("Path","path",opts([["","Personal milestones"],...data.paths.filter(p=>Journey.key(p.name)!=="personal milestones").map(p=>[p.id,p.name])],"")))+
            input("Real milestone","name",n.name,100,true)+
            (data.plain?"":input("Title to unlock","title",n.title,80)+sub("Leave blank to use the milestone name."))+
            note("What will count as complete?","challenge",n.challenge)+note("First step or resource · optional","tip",n.tip,240,2)+
            (options.length?selectField("Suggested first","after",opts([["","No prerequisite"],...options.map((x,i)=>[String(i),x.name])],n.after==null?"":String(n.after))):"")+
            selectField("Practice routine · optional","link",opts([["","None"],...routines.map(t=>[t.id,t.title+" · "+area(t.area).name+" · "+clock(t.time)])],n.link||""))+
            field("Review after this many check-ins","target",n.target||1,"number",'required min="1" max="9999"',"All recorded dates count. Reaching this number never marks the milestone complete.")+
            (n.context?note("Private context","context",n.context,280):"")+
            (n.when?sub("Edits change the existing achievement too. Reopen it first if the requirement is new."):""),
            "Save milestone",editing?["Quest",id]:draftTitle?["Shelf"]:p?["Tree",p.id]:["Titles"]);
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
                'Help me build a kotsukotsu journey. Ask me what I want to learn, what I have already achieved, and what evidence I could use. Separate a qualification from studying for it. Ask about dates and uncertainty. Avoid inventing achievements, names, dates or personal details. Return only valid JSON in this shape, replacing the examples. {"format":"kotsukotsu.journey/1","paths":[{"name":"Bread baking","role":"Baker","nodes":[{"name":"Bake a loaf","title":"Oven Keeper","challenge":"Bake a loaf and record what worked.","tip":"Start with a recipe you trust."},{"name":"Adapt a recipe","title":"Keeper of the Crumb","challenge":"Change one ingredient and compare the result.","after":0}]}]}. Use 1 to 40 uniquely named paths. Each has a name up to 80 characters, optional role up to 60, and 1 to 100 nodes. Each node needs name (100), title (80) and challenge (320). Optional tip (240), context (280, private uncertainties only), target (1 to 9999 practice sessions) and after (zero-based index of an earlier node). No results, IDs or other fields. Keep under 256 KB. I will confirm achievements inside the app.',["Paths"]);
            case "Badge":{
                const n=Journey.badges(f).find(n=>n.id===id);
                return display(label(n.title,n.name),`<div class="jBox panel">${sprite(n.earned?"star":"leaf",40)}${title(n.name)}<p>${n.earned?"Recorded in your history.":"This title follows your check-ins. You don’t need to claim it."}</p></div>${n.earned?equipButton(n.id):""}`,["Titles"]);
            }
            case "Presets":return display("Choose a path",sub("Each path has seven milestones. Preview it and change anything after adding.")+group(Library.paths.map((p,i)=>row("Preset",String(i),p.name,p.role,["case","star","book","leaf","house","heart","cup","sun"][i])).join(""))+b("NewPath","Make a custom path","outline wide"),["Paths"]);
            case "Preset":{
                const p=Library.paths[+id],existing=data.paths.find(x=>Journey.key(x.name)===Journey.key(p.name));
                return display(p.name,sub("Start anywhere. The branches are suggestions.")+group(p.nodes.map((n,i)=>`<div class="jRow"><div class="grow"><b>${i+1}. ${esc(n.name)}</b>${sub(esc(n.challenge))}${n.after==null?"":sub("From "+(n.after+1))}</div></div>`).join(""))+
                (existing?b("Tree","Open saved path","primary wide",existing.id):b("Take","Add this path","primary wide",id)),["Presets"]);
            }
            case "Share":{
                const p=path(id);
                return preview("Share a path","Check the wording for personal details. Copies names, role, instructions and practice targets. Leaves out results, private context and routine links. Paste into Import a plan.",Journey.share(p),["Tree",id]);
            }
            case "Portfolio":{
                const n=node(id);
                return preview("Portfolio note","Only the text below goes to your clipboard. Check names and details before sharing.",[n.name,displayWhen(n.when),n.proof].join("\n"),["Quest",id]);
            }
            case "CopyStory":return preview("Copy chapter","Check the text, including your personal memories. No separate journal entries are copied.",[periodName(period),...Journey.prose(S,period,today())].join("\n\n"),["Book"]);
            case "NewPath":case "EditPath":case "Profile":case "Record":case "Memory":case "NewQuest":case "EditQuest":return editor(type,id);
        }
    }
    function persistJourney(data,next,id="",message=""){
        if(!Journey.valid(data))return notice("Check the fields. Each path holds up to 100 milestones.");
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
                Object.assign(item,{name:v.name,role:v.role});
                return persistJourney(data,"Tree",item.id);
            }
            case "Record":
                if(!v.proof||!v.confirm)return formError("Describe the result and confirm you met the requirement.");
                if(v.when&&(!Journey.recordDate(v.when)||v.when>today()))return formError("Use a real year, month or date through today.");
                n.proof=v.proof;n.when=v.when||"undated";
                return persistJourney(data,"Quest",key);
            case "NewQuest":case "EditQuest":{
                if(!v.name||!v.challenge)return formError("Enter a milestone and what will count as complete.");
                let owner=n?data.paths.find(x=>x.nodes.includes(n)):p||data.paths.find(x=>v.path?x.id===v.path:Journey.key(x.name)==="personal milestones");
                if(!owner){owner={id:uid(),name:"Personal milestones",role:"",nodes:[]};data.paths.push(owner)}
                const item=n||{id:uid()};
                if(!n)owner.nodes.push(item);
                if(owner.nodes.length>100)return formError("Make a new path for further milestones.");
                Object.assign(item,{name:v.name,title:v.title||(data.plain&&n?.title)||v.name.slice(0,80),challenge:v.challenge,tip:v.tip,after:v.after?+v.after:null,link:v.link,target:+v.target,context:v.context||""});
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
                <details><summary>Review entries</summary>${p.nodes.map(n=>`<p><b>${esc(n.name)}</b>${j().plain?"":sub(esc(n.title))}${sub(esc(n.challenge))}${n.tip?sub(esc(n.tip)):""}${n.context?sub(esc(n.context)):""}${n.routine?sub(esc((Journey.matchRoutine(n,S.tasks)?"Link practice · ":"No unique match · ")+n.routine)):""}</p>`).join("")}</details>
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
            if(action==="Idea"){draftTitle=bank[+id];return show("NewQuest")}
            if(action==="NewQuest")draftTitle=null;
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
                const msg=deleting?"This removes this path and all its milestones, evidence and titles. Your routines stay.":again?"This removes the completion date and evidence from the record and updates your story.":"The milestone and its record will be removed. Later branches stay. Your routines stay.";
                return display(deleting?"Remove path?":again?"Reopen milestone?":"Remove milestone?",`<p>${msg}</p>${b("Do"+action,again?"Reopen":"Remove","outline wide",id)}`,[deleting?"Tree":"Quest",id,"Cancel"]);
            }
            if(["DoDeletePath","DoReopen","DoRemove"].includes(action)){
                const data=clone(),p=data.paths.find(p=>p.id===id||p.nodes.some(n=>n.id===id));
                if(action==="DoDeletePath")data.paths=data.paths.filter(x=>x!==p);
                else if(action==="DoReopen"){const n=find(data,id);delete n.when;delete n.proof}
                else p.nodes=Journey.removeNode(p,p.nodes.findIndex(n=>n.id===id));
                if(![...data.paths.flatMap(p=>p.nodes)].some(n=>n.when&&n.id===data.equipped)&&!data.equipped.startsWith("badge-"))data.equipped="";
                return persistJourney(data,action==="DoDeletePath"?"Paths":"Tree",p.id);
            }
            return show(action,id);
        }catch(e){notice(e.message)}
    }
    function load(raw,d){
        if(!/"format"\s*:\s*"kotsukotsu\.journey\/1"/.test(raw))return false;
        const first=raw.indexOf("{"),last=raw.lastIndexOf("}");
        const paths=Journey.parse(raw.slice(first,last+1));
        d.raw=raw;d.plan=null;d.day=today();d.existing=savedText;
        reviewFile(paths,d);return true;
    }
    return {entry,act,save,load,back,light};
})();
