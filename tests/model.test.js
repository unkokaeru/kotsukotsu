const assert=require("node:assert/strict");
const test=require("node:test");
const {initial,task,occurs,schedule,choose,revise,results,validBackup,add,dist,monday,today}=require("../app/assets/model.js");
test("Monday spans Sunday, leap year and DST",()=>{
    assert.equal(monday("2026-12-27"),"2026-12-21");
    assert.equal(add("2024-03-01",-1),"2024-02-29");
    assert.equal(dist("2026-03-06","2026-03-10"),4);
    assert.equal(dist("2026-10-30","2026-11-03"),4);
    assert.equal(add("2026-12-31",1),"2027-01-01");
});
test("interval and inclusive limits across DST",()=>{
    let t={...task("home","2026-03-06"),repeat:"interval",every:2,until:"2026-03-10"};
    assert.deepEqual(["04","06","07","08","09","10","12"].map(x=>occurs(t,"2026-03-"+x)),[false,true,false,true,false,true,false]);
});
test("monthly uses last available day without drift",()=>{
    let t={...task("home","2024-01-31"),repeat:"monthly"};
    assert.ok(occurs(t,"2024-02-29"));
    assert.ok(occurs(t,"2025-02-28"));
    assert.equal(occurs(t,"2025-03-28"),false);
    assert.ok(occurs(t,"2025-03-31"));
    assert.equal(occurs({...t,paused:true},"2025-03-31"),false);
    assert.equal(occurs({...t,archived:true},"2025-03-31"),false);
});
test("choose ongoing or upcoming before old items and respect explicit focus",()=>{
    const d=today(),s=initial(),items=schedule(s,d);
    const pick=time=>choose(items,null,d,new Date(d+"T"+time)).title;
    assert.equal(pick("08:05"),"Morning reset");
    assert.equal(pick("09:15"),"Reset the kitchen");
    assert.equal(pick("13:30"),"Study session");
    assert.equal(pick("17:01"),"Take a walk");
    assert.equal(pick("22:00"),"Check in with someone");
});
test("one-off and weekly",()=>{
    let t={...task("home","2026-12-21"),repeat:"weekly",days:[2,0]};
    assert.ok(occurs(t,"2026-12-22")&&occurs(t,"2026-12-27"));
    assert.ok(!occurs(t,"2026-12-23"));
    t.repeat="once";
    assert.ok(occurs(t,t.start)&&!occurs(t,"2026-12-22"));
});
test("area check-ins, small wins, skips, active focus and overrides",()=>{
    const s=initial(),d=today(),items=schedule(s,d);
    assert.equal(items.length,5);
    s.logs[items[0].key]={status:"skip"};
    s.logs[items[1].key]={status:"mini",title:items[1].title,area:items[1].area};
    s.logs[items[3].key]={time:"00:02"};
    assert.equal(schedule(s,d)[0].key,items[3].key);
    assert.equal(choose(schedule(s,d),{key:items[4].key},d).key,items[4].key);
    assert.equal(results(s,d,d).done,1);
    assert.equal(results(s,d,d,items[1].area).small,1);
    assert.equal(results(s,d,d,"work").done,0);
    assert.equal(schedule(s,add(d,1))[0].title,items[0].title);
    assert.ok(validBackup(s));
});
test("versioned edits protect earlier schedules and completed identities",()=>{
    let s=initial(true),d=today(),y=add(d,-1);
    let t={...task("home",y),title:"Dishes"};
    s.tasks.push(t);
    s.logs[t.id+"@"+d]={status:"done",title:"Dishes",area:"home"};
    revise(s,t,{...t,title:"Other",area:"people"});
    revise(s,s.tasks[0],{...s.tasks[0],archived:true});
    assert.equal(schedule(s,y)[0].title,"Dishes");
    assert.equal(schedule(s,d)[0].area,"home");
    assert.equal(schedule(s,add(d,1)).length,0);
    assert.ok(validBackup(s));
});
test("reject invalid imports without changing state",()=>{
    let s=initial();assert.ok(validBackup(JSON.parse(JSON.stringify(s))));
    for(let mutate of [x=>x.tasks[0].id="__proto__",x=>x.tasks[0].start="2025-02-29",x=>x.tasks[1].time="25:01",x=>x.areas.push(x.areas[0]),x=>x.tasks[0].area="?",x=>x.settings.from="noon",x=>x.logs={bad:{}}]){
        let copy=structuredClone(s);mutate(copy);assert.equal(validBackup(copy),false);
    }
    assert.equal(validBackup(null),false);
});
