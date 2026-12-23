"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const J=require("../app/assets/journey-model"),L=require("../app/assets/library"),M=require("../app/assets/model");
const {format}=J;
let seq=0;
const uid=()=>"q"+(++seq),get=()=>J.merge(undefined,L.paths,uid);
test("all starter trees are valid and every library idea has a unique criterion and title",()=>{
    const j=get();
    assert.equal(j.paths.length,8);
    const rows=[...L.paths.flatMap(p=>p.nodes),...L.titles];
    assert.equal(rows.length,128);
    assert.equal(new Set(rows.map(x=>x.title)).size,128);
    assert.ok(rows.every(n=>n.name&&n.challenge&&n.title));
    assert.ok(J.valid(j));
    assert.throws(()=>J.merge(j,L.paths,uid),/already/);
});
test("sharing is a projection that cannot carry private evidence or status",()=>{
    const j=get(),p=j.paths[1],n=p.nodes[2];
    Object.assign(n,{context:"PRIVATE",proof:"PRIVATE",when:"2024-03-01",link:"PRIVATE",target:7});
    const out=J.share(p);
    for(const k of ["PRIVATE","2024-03-01",n.id])assert.ok(!out.includes('"'+k+'"'));
    const imported=J.merge(undefined,J.parse(out),uid);
    assert.equal(imported.paths[0].nodes[2].target,7);
    assert.equal(imported.paths[0].nodes[2].when,undefined);
    assert.notEqual(imported.paths[0].id,p.id);
    assert.throws(()=>J.parse(JSON.stringify({format,paths:[p]})),/Results/);
});
test("invalid journeys, cycles and results are rejected, including malformed backups",()=>{
    const p=L.paths[0];
    for(const patch of [{after:1},{after:-1},{when:"2021-01-01"},{proof:"invalid"},{id:"__proto__"},{target:0},{name:""},{link:"id"},{title:"x".repeat(81)}]){
        assert.throws(()=>J.parse(JSON.stringify({format,paths:[{...p,nodes:[{...p.nodes[0],...patch}]}]})));
    }
    const s=M.initial(true);assert.ok(M.validBackup(s));
    s.journey=get();assert.ok(M.validBackup(s));
    s.journey.paths[0].nodes[2].id=s.journey.paths[0].id;
    assert.equal(M.validBackup(s),false);
    s.journey=get();s.journey.paths[0].nodes[0].when="2022-02-29";
    assert.equal(M.validBackup(s),false);
    s.journey=get();s.journey.paths[0].nodes[0].when="2022-02-28";
    assert.equal(M.validBackup(s),false);
    s.journey.paths[0].nodes[0].proof="Recorded result";
    assert.ok(M.validBackup(JSON.parse(JSON.stringify(s))));
});
test("removing a branch keeps the remaining parents correctly indexed",()=>{
    const p=get().paths[0];
    const nodes=J.removeNode(p,1);
    assert.equal(nodes[2].after,null);
    assert.equal(nodes[3].after,1);
    assert.equal(nodes[4].after,2);
    assert.ok(J.valid({...J.blank(),paths:[{...p,nodes}]}));
});
test("biography is bounded by the period and updates after undo, without journal leakage",()=>{
    const s=M.initial(true);
    s.journey=get();
    const n=s.journey.paths[0].nodes[0];
    Object.assign(n,{when:"2026-01-08",proof:"Private URL",link:"t1"});
    s.journal["2026-01-03"]={text:"Private journal",energy:"low"};
    s.journey.chapters["2026"]="My own words.";
    for(const d of ["2025-12-31","2026-01-01","2026-01-12","2026-02-01","2027-05-01"])
        s.logs["t1@"+d]={title:"Study",status:"mini",area:"study"};
    const f=J.facts(s,"2026-12-12","2026");
    assert.equal(f.counts.get("t1"),3);assert.equal(f.small,3);assert.equal(f.wins.length,1);
    assert.equal(f.comeBack,"2026-01-12");
    const story=J.prose(s,"2026","2026-12-12").join(" ");
    assert.match(story,/My own words/);assert.doesNotMatch(story,/Private/);
    assert.ok(story.includes(n.name));
    assert.equal(J.facts(s,"2026-12-12","2026-01").days.length,2);
    delete s.logs["t1@2026-01-12"];delete n.when;
    assert.equal(J.facts(s,"2026-12-12","2026-01").days.length,1);
    assert.equal(J.facts(s,"2026-12-12","2026").wins.length,0);
    assert.equal(J.prose(s,"2026-01","2026-12-12").join("").includes(n.name),false);
});
test("practice alone never grants a credential or projects an earned record",()=>{
    const s=M.initial(true);
    s.journey=get();
    for(let i=0;i<110;i++)s.logs["x@"+M.add("2023-01-01",i)]={title:"Study",status:"done",area:"study"};
    const f=J.facts(s,"2026-12-12");
    assert.equal(f.wins.length,0);assert.ok(J.earned(f).length>0);
    assert.ok(J.earned(f).every(b=>b.id.startsWith("badge-")));
});
test("proposals and matching hints are private and cannot award items without review",()=>{
    const p={name:"Languages",optional:true,nodes:[{name:"Play",title:"Friend",challenge:"Play",proposal:{date:"2019-08",evidence:"A private note"},routine:"Piano"}]};
    const t={title:"piano",id:"xx"};
    const j=J.merge(null,[p],uid,[t]);
    assert.equal(j.paths[0].nodes[0].when,undefined);
    assert.equal(j.paths[0].nodes[0].link,"xx");
    assert.equal(J.merge(null,[p],uid,[t,t]).paths[0].nodes[0].link,"");
    assert.doesNotMatch(J.share(j.paths[0]),/Piano|private note|proposal/);
    assert.ok(["2026","2026-04","2024-02-29","undated"].every(J.recordDate));
    assert.ok(["2026-02-29","2026-13","NaN","201"].every(x=>!J.recordDate(x)));
    p.nodes[0].proposal.date="2024-13";
    assert.throws(()=>J.merge(null,[p],uid));
});
test("held sessions are validated and do not take over the next slot",()=>{
    const s=M.initial(),t=s.tasks[0],k=t.id+"@"+M.today(),l=s.logs[k]={held:{duration:5000,left:1250}};
    assert.ok(M.validBackup(s));
    assert.notEqual(M.choose(M.schedule(s,M.today()),null,M.today()).key,k);
    l.held.left=6000;assert.equal(M.validBackup(s),false);
    l.held.left=1200;l.status="done";l.title=t.title;l.area=t.area;
    assert.equal(M.validBackup(s),false);
});
