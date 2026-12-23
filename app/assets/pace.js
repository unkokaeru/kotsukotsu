"use strict";
const dayPaces={
    auto:["Follow energy","Use your usual layout. When you log low energy, bring small versions forward."],
    rest:["Recovery","One item at a time. Put the small version first and keep fixed commitments in view."],
    light:["Light","Show the list with the smaller versions of flexible tasks."],
    normal:["Usual","Use the usual steps and layout, regardless of today’s energy entry."],
    focus:["Focus","Show one full routine at a time with its next step."]
};
const pace=()=>S.pace?.date===today()?S.pace.mode:"auto";
const oneAtATime=()=>S.settings.single||["rest","focus"].includes(pace());
function lightToday(t,mode=pace()){
    if(t?.planSource==="fixed")return false;
    return mode==="rest"||mode==="light"||mode==="auto"&&S.journal[today()]?.energy==="low";
}
function choosePace(){
    const current=pace(),d=today();
    const body=Object.entries(dayPaces).map(([k,[label,info]])=>`<label class="paceChoice"><input type="radio" name="pace" value="${k}" ${current===k?"checked":""}><span>${label}${sub(info)}</span></label>`).join("");
    modalView("pace","Shape today",form("paceForm",`<p>Choose what you want to see until midnight. Your times, alerts and check-ins stay as they are.</p>${body}<div id="pacePreview" aria-live="polite"></div>`,"Use for today"),"setup");
    function preview(){
        const mode=$('input[name="pace"]:checked').value;
        const open=schedule(S,d).filter(t=>!closed(t.log)&&!t.log.held);
        const next=choose(open,S.focus,d);
        const fixed=open.filter(t=>t.planSource==="fixed").length;
        const small=open.filter(t=>lightToday(t,mode)&&t.mini).length;
        $("#pacePreview").innerHTML=`<section class="panel jBox"><h3>Preview</h3>${sub(open.length+" open · "+fixed+" fixed · "+small+" smaller options")}${next?`<p><b>${esc(next.title)}</b>${sub(esc(lightToday(next,mode)&&next.mini?next.mini:next.steps.find((_,i)=>!next.log.steps?.includes(i))||next.cue||clock(next.time)))}</p>`:""}</section>`;
    }
    $("#paceForm").onchange=preview;$("#paceForm").dataset.day=d;preview();
}
function savePace(form){
    if(form.dataset.day!==today())return choosePace();
    const mode=form.elements.pace.value;
    if(mode==="auto")delete S.pace;else S.pace={date:today(),mode};
    if(!persist())return formError("Couldn’t save this choice. Try again.");
    go("today");
}
function fixedToday(items,chosen){
    const fixed=items.filter(t=>t!==chosen&&t.planSource==="fixed"&&!closed(t.log)&&!t.log.held);
    return fixed.length?`<h3 class="section">Fixed today</h3><div class="list">${fixed.map(itemRow).join("")}</div>`:"";
}
