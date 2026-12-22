"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const model=require("../app/assets/model"),io=require("../app/assets/plan");
const routine={title:"Learn the chorus",area:"Music",days:["Thu","Mon"],minutes:10,time:"18:00",steps:["Tune up"],mini:"Play one bar"};
const file=(...routines)=>JSON.stringify({format:io.format,routines});
const parse=(...items)=>io.parse(file(...items));
const select=(...items)=>new Set(items);
test("the instructions include working examples, accept code fences and keep alerts off",()=>{
    const example=io.prompt.split("examples:\n")[1].split("\n")[0];
    const p=io.parse("```json\n"+example+"\n```");
    assert.equal(p.rows.length,2);
    assert.ok(p.rows.every(r=>!r.value.remind));
    assert.equal(p.rows[1].value.repeat,"once");
    assert.equal(p.rows[0].value.repeat,"weekly");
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
