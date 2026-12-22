// Fictional plan for QA and store screenshots. Restore only on an isolated emulator.
const {initial,today,fromTemplate,add,schedule}=require("../app/assets/model.js");
const fs=require("node:fs");
const d=today(),start=add(d,-12);
const s=initial(true);
s.guided=true;
s.settings.clock24=true;
s.areas[2].name="Driving theory";
s.areas[4].name="Café shifts";
s.areas[2].goal=4;
s.areas[0].goal=6;
s.areas.push({name:"Guitar",why:"Play with my sister on Sunday",id:"guitar",icon:"star",goal:3});
s.tasks=[0,5,3,6,4,7].map(n=>fromTemplate(n,start));
Object.assign(s.tasks[1],{title:"Open the café",time:"09:00",steps:["Put the chairs out","Check the till","Write up the specials"],repeat:"weekly",days:[1,2,4,6]});
Object.assign(s.tasks[2],{title:"Walk by the river",time:"17:30"});
Object.assign(s.tasks[3],{title:"Practise road signs",time:"20:30",cue:"After I put the kettle on",mini:"Look up one sign",steps:["Open my workbook","Cover the answers","Try five signs","Mark one for tomorrow"]});
Object.assign(s.tasks[4],{title:"Ring Gran",time:"21:00",cue:"After dinner",mini:"Send a photo",repeat:"weekly",days:[2,5]});
s.tasks.push({...fromTemplate(1,start),title:"Put a wash on",time:"",steps:["Empty pockets","Sort the colours","Load the machine"],cue:"After dinner",mini:"Put clothes in the basket",repeat:"weekly",days:[2,6]});
s.tasks.push({...fromTemplate(2,start),area:"guitar",title:"Practise the chorus",time:"18:30",steps:["Tune up","Play along slowly"],mini:"Play the first bar",repeat:"weekly",days:[1,3,6]});
for(let i=12;i>=0;i--){
    const day=add(d,-i),entries=schedule(s,day);
    const num=i?[0,3,2,4,1,0,4,3,4,2,3,1,4][i]:3;
    for(let t of entries.slice(0,num))s.logs[t.key]={status:(i===2||i===6)&&t===entries[0]?"mini":"done",title:t.title,area:t.area,when:new Date(day+"T"+(t.time||"12:00")+":00").getTime()};
}
s.journal[add(d,-2)]={text:"Put the book by the kettle again. That worked.",energy:"steady"};
if(!require("../app/assets/model.js").validBackup(s))throw Error("Invalid fixture");
fs.writeFileSync(".tools/demo-plan.json",JSON.stringify(s));
