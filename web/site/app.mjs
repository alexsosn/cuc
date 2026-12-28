import {StaticCorpusProvider} from "./provider.mjs";
import {partitionTablet} from "./ranges.mjs";
const $=id=>document.getElementById(id);
const provider=new StaticCorpusProvider();
let catalog=[], current=null, generation=0, active=null;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
function locationState(){const p=new URLSearchParams(location.search);return {tablet:p.get("tablet"),annotation:p.get("annotation")};}
function navigate(tablet,annotation=null){
  const u=new URL(location.href);u.searchParams.set("tablet",tablet);
  if(annotation)u.searchParams.set("annotation",annotation);else u.searchParams.delete("annotation");
  if(u.href!==location.href)history.pushState(null,"",u);
  void restore();
}
function catalogOptions(selected){
  const q=$("filter").value.trim().toLowerCase();
  $("catalog").replaceChildren();
  for(const entry of catalog.filter(t=>t.tablet===selected||t.tablet.toLowerCase().includes(q))){
    const o=el("option",entry.tablet.replaceAll("_","/")+" ("+entry.annotationCount+")");
    o.value=entry.tablet;$("catalog").append(o);
  }
  if(selected)$("catalog").value=selected;
}
function fields(container, row){
  const dl=el("dl");
  for(const [k,v] of [["Reading",row.reading],["Analysis",row.analysis],["POS",row.pos],["Gloss",row.gloss],["Language",row.language],["Writing system",row.writingSystem]]){
    if(v){dl.append(el("dt",k),el("dd",v));}
  }
  if(row.lexemes?.length){dl.append(el("dt","Lexeme references"),el("dd",row.lexemes.map(x=>[x.id,x.sense,x.unresolved].filter(Boolean).join(" · ")).join(", ")));}
  container.append(dl);
}
function inspect(id){
  active=id;
  const panel=$("inspector");panel.replaceChildren();
  const a=current?.annotations.find(x=>x.id===id);
  for(const b of document.querySelectorAll(".span"))b.setAttribute("aria-pressed",String(b.dataset.annotation===id));
  if(!a){panel.append(el("p",id?"Annotation not found in this snapshot.":"Select a marked range."));return;}
  panel.append(el("p",a.target.exact,"text"),el("p",a.attribution?.reviewer?"Recorded attribution: "+a.attribution.reviewer+" (review status not inferred)":"Review status not established"));
  a.alternatives.forEach((alt,i)=>{
    const card=el("article");card.append(el("h3","Alternative "+(i+1)));fields(card,alt);
    alt.parts?.forEach((part,j)=>{card.append(el("h4","Part "+(j+1)));fields(card,part);});panel.append(card);
  });
}
function render(t){
  const lines=partitionTablet(t);
  $("lines").replaceChildren();
  $("tablet-title").textContent=t.tablet.replaceAll("_","/");
  for(const l of lines){
    const row=el("div",undefined,"line"), text=el("div",undefined,"text");
    row.append(el("div",l.label+(l.occurrence>1?" ["+l.occurrence+"]":""),"ref"),text);
    for(const s of l.segments){
      if(!s.id){text.append(document.createTextNode(s.text));continue;}
      const b=el("button",s.text,"span");b.type="button";b.dataset.annotation=s.id;
      b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>navigate(t.tablet,s.id));text.append(b);
    }
    $("lines").append(row);
  }
}
async function restore(){
  const mine=++generation, state=locationState(), id=state.tablet??catalog[0]?.tablet;
  if(!id)return;
  catalogOptions(id);
  try{
    if(current?.tablet!==id){
      $("status").textContent="Loading tablet…";$("lines").replaceChildren();$("inspector").replaceChildren();
      const t=await provider.tablet(id);if(mine!==generation)return;
      render(t);current=t;
    }
    $("status").textContent=current.annotations.length+" annotation ranges";inspect(state.annotation);
  }catch(e){if(mine!==generation)return;current=null;$("lines").replaceChildren();$("inspector").replaceChildren();$("status").textContent=e.message;}
}
$("filter").addEventListener("input",()=>catalogOptions(locationState().tablet??current?.tablet));
$("catalog").addEventListener("change",()=>{if($("catalog").value)navigate($("catalog").value);});
addEventListener("popstate",()=>void restore());
try{
  const m=await provider.manifest();catalog=m.tablets.slice().sort((a,b)=>a.tablet.localeCompare(b.tablet,"en",{numeric:true}));
  $("snapshot").textContent="CUC "+m.tfVersion+" · "+m.publication+" · "+m.coverage;
  await restore();
}catch(e){$("status").textContent=e.message;}
