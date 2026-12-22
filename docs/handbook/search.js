const pages=Array.from(document.querySelectorAll(".page"));
const search=document.querySelector("input");
const select=document.querySelector("select");
const counter=document.getElementById("results");
select.add(new Option("Jump to a page…",""));
pages.forEach((p,i)=>select.add(new Option((i+1)+"  ·  "+p.dataset.title,p.id)));
function filter(){
  const term=search.value.trim().toLowerCase();
  let count=0;
  for(const p of pages){
    const matched=p.dataset.title.toLowerCase().includes(term)||p.querySelector(".kicker").textContent.toLowerCase().includes(term);
    const items=Array.from(p.querySelectorAll("article"));
    for(const a of items){
      a.hidden=!(matched||a.textContent.toLowerCase().includes(term));
      if(!a.hidden)count++;
    }
    p.hidden=items.length?!items.some(a=>!a.hidden):!matched&&!p.textContent.toLowerCase().includes(term);
  }
  const n=pages.filter(p=>!p.hidden).length;
  counter.textContent=n+" page"+(n===1?"":"s");
  select.value="";
}
search.addEventListener("input",()=>{filter();window.scrollTo(0,0)});
function jump(to){if(!to)return;search.value="";filter();document.getElementById(to)?.scrollIntoView();}
select.addEventListener("change",()=>jump(select.value));
document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(a)jump(a.hash.slice(1))});
filter();
