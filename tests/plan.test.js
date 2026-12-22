"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const model=require("../app/assets/model"),io=require("../app/assets/plan");
const routine={title:"Learn the chorus",area:"Music",days:["Thu","Mon"],minutes:10,time:"18:00",steps:["Tune up"],mini:"Play one bar"};
const file=(...routines)=>JSON.stringify({format:io.format,routines});
const parse=(...items)=>io.parse(file(...items));
const select=(...items)=>new Set(items);
test("the instructions include working examples, accept code fences and keep alerts off",()=>{
    const example=io.prompt().split("examples:\n")[1].split("\n")[0];
    const p=io.parse("```json\n"+example+"\n```");
    assert.equal(p.rows.length,2);
    assert.ok(p.rows.every(r=>!r.value.remind));
    assert.equal(p.rows[1].value.repeat,"once");
    assert.equal(p.rows[0].value.repeat,"weekly");
});
test("the prompt reads the date on each copy",t=>{
    const clock=t.mock.method(model,"today",()=>"2027-01-02");
    assert.match(io.prompt(),/^Today is 2027-01-02/);
    clock.mock.mockImplementation(()=>"2027-01-03");
    assert.match(io.prompt(),/^Today is 2027-01-03/);
});
test("offer only new dates when continuing a class that ends soon",()=>{
    const s=model.initial(true),today=model.today(),end=model.add(today,14);
    const old=parse({...routine,until:end});
    let n=0;
    const existing=io.merge(s,old,select(0),false,()=>String(++n)).next;
    const more=parse(routine);
    const [row]=io.analyse(more,existing,false);
    assert.equal(row.disabled,false);
    assert.equal(row.renewAfter,end);
    assert.equal(row.value.start,model.add(end,1));
    assert.equal(more.rows[0].value.start,today);
    const {next}=io.merge(existing,more,select(0),false,()=>String(++n));
    for(let i=0;i<30;i++){
        const d=model.add(today,i);
        assert.equal(next.tasks.filter(t=>model.occurs(t,d)).length,Number(model.occurs(more.rows[0].value,d)));
    }
    assert.equal(io.analyse(more,next,false)[0].duplicate,true);
    assert.equal(io.analyse(old,existing,false)[0].duplicate,true);
    assert.ok(model.validBackup(next));
});
test("reject full backup, invalid dates, times, oversized plans, unknown fields and privilege-bearing rows",()=>{
    for(const bad of [{days:[]},{days:["Tue","Tue"]},{minutes:1.5},{title:" "},{time:"7:45"},{time:"12:65"},{date:"2028-02-29"},{days:undefined,date:"2027-02-29"},{steps:[false]},{steps:Array(31).fill("a")},{steps:Array(25).fill("a".repeat(159))},{id:"fake"},{area:{}},{remind:true},{settings:{}},{start:"2029-01-01",until:"2028-01-01"}]){
        assert.throws(()=>parse(routine,{...routine,...bad}),/Routine 2/);
    }
    assert.throws(()=>io.parse(JSON.stringify(model.initial())),/backup/);
    assert.throws(()=>io.parse("x".repeat(270000)),/256 KB/);
    assert.throws(()=>parse(...Array(101).fill(routine)),/100/);
    assert.throws(()=>io.parse(file(routine).replace('"title":','"__proto__":{},"title":')),/Unexpected/);
});
test("import is additive, case-insensitive and idempotent",()=>{
    const state=model.initial(true);
    const old=model.fromTemplate(2),d=model.today(),k=old.id+"@"+d;
    state.tasks.push(old);state.journal[d]={text:"Keep this",energy:"steady"};state.logs[k]={steps:[0]};
    state.focus={key:k,duration:5000,end:Date.now()+5000,left:0};state.settings.large=true;
    const original=structuredClone(state);
    const p=parse(routine,{...routine,days:["Mon","Thu"],title:" LEARN  THE CHORUS "},{...routine,title:"New",area:"music"},{...routine,title:"Study",area:"LEARNING"});
    const all=select(0,1,2,3);
    const {next,count}=io.merge(state,p,all,false,()=>"music");
    assert.deepEqual(state,original);
    assert.equal(count,3);assert.equal(next.areas.length,state.areas.length+1);
    assert.ok(model.validBackup(next));
    for(const key of ["settings","logs","journal","focus","versions"])assert.deepEqual(next[key],state[key]);
    assert.ok(io.analyse(p,next,false).every(r=>r.duplicate));
    assert.throws(()=>io.merge(state,p,all,true,()=>"override"),/examples/);
});
test("only untouched examples can go, optional choices and past dates are respected",()=>{
    const s=model.initial();
    const p=parse(routine,{...routine,title:"Later",source:"optional"},{...routine,days:undefined,date:model.add(model.today(),-1)});
    const {next,count}=io.merge(s,p,select(0,2),true,()=>"music");
    assert.equal(next.tasks.length,1);assert.equal(count,1);
    assert.ok(model.validBackup(next));assert.equal(p.rows[2].past,true);
    assert.equal(s.tasks.length,5);
});
test("warn on overlaps with saved and new routines, excluding adjacent times",()=>{
    const s=model.initial(true),t=model.fromTemplate(2);
    t.time="18:00";t.minutes=10;s.tasks.push(t);
    const p=parse({...routine,time:"18:05"},{...routine,time:"18:15"},{...routine,time:"18:16"});
    const hits=io.clashes(p.rows,s,select(0,1,2),false);
    assert.equal(hits.get(0),t.title);assert.ok(hits.has(2));
    assert.equal(io.clashes(p.rows,s,select(1),false).size,0);
    assert.equal(io.clashes(p.rows,s,select(1,0),false).size,1);
});
test("adjacent terms with the same slot, ended, archived and paused matches",()=>{
    const today=model.today(),tomorrow=model.add(today,1);
    const a={...routine,days:"daily",until:today},b={...routine,days:"daily",start:tomorrow};
    const p=parse(a,b,b),s=model.initial(true);
    assert.deepEqual(io.analyse(p,s,false).map(r=>r.duplicate),[false,false,true]);
    const old={...p.rows[0].value,area:"home",title:routine.title,start:model.add(today,-10),until:""};
    s.tasks.push(old);
    const next=parse({...b,area:"Home"});
    old.archived=true;assert.equal(io.analyse(next,s,false)[0].duplicate,false);
    old.archived=false;old.paused=true;assert.equal(io.analyse(next,s,false)[0].matchPaused,true);
    old.paused=false;old.until=model.add(today,-1);assert.equal(io.analyse(next,s,false)[0].duplicate,false);
});
test("prose outside a single plan is allowed, ambiguous plans are refused",()=>{
    const raw=file(routine),block="~~~json\n"+raw+"\n~~~";
    assert.equal(io.parse("Hello\n"+raw+"\nAny changes?").rows.length,1);
    const fenced=block.replaceAll("~~~",String.fromCharCode(96).repeat(3));
    assert.equal(io.parse("Hello\n"+fenced+"\nAny changes?").rows.length,1);
    assert.throws(()=>io.parse(fenced+"\n"+fenced));
});
test("removing an import keeps work in progress, edits and history",()=>{
    const p=parse(...["Focus","Finished","Edited","Unused"].map(title=>({...routine,title,days:"daily"})));
    const s=model.initial(true);let seq=0;
    const {next,batch}=io.merge(s,p,select(0,1,2,3),false,()=>"id"+(++seq));
    const [a,b,c]=next.tasks;
    next.focus={key:a.id+"@"+model.today(),end:Date.now()+10000,duration:10000,left:0};
    next.logs[b.id+"@"+model.today()]={title:b.title,area:b.area,status:"done"};
    model.revise(next,c,{...c,title:"Keep my edit"});
    const saved=io.removal(next,batch);
    assert.equal(saved.count,1);assert.equal(saved.kept,3);
    assert.deepEqual(saved.next.focus,next.focus);
    assert.deepEqual(saved.next.logs,next.logs);
    assert.equal(saved.next.tasks[2].title,"Keep my edit");
    assert.ok(model.validBackup(saved.next));
    assert.equal(next.tasks.length,4);
    const fresh=io.merge(s,p,select(0),false,()=>String(++seq));
    assert.deepEqual(io.removal(fresh.next,fresh.batch).next.areas,s.areas);
});
