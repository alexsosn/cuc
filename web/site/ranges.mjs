// Annotation offsets count Unicode code points, not JS UTF-16 code units.
const key = p => JSON.stringify([p.line ?? p.label,p.occurrence]);
export function partitionTablet(tablet) {
  const lines=tablet.lines.map(l=>({...l, chars:Array.from(l.text), spans:[]}));
  const index=new Map(lines.map((l,i)=>[key(l),i]));
  if(index.size!==lines.length) throw new Error("Duplicate line identity");
  for(const a of tablet.annotations) {
    const {start,end,exact}=a.target;
    const first=index.get(key(start)),last=index.get(key(end));
    if(first===undefined || last===undefined || first>last) throw new Error("Invalid annotation line");
    if(!Number.isInteger(start.offset)||!Number.isInteger(end.offset)||start.offset<0||end.offset<0||
       start.offset>lines[first].chars.length||end.offset>lines[last].chars.length)
       throw new Error("Invalid annotation offset");
    const fragments=[];
    for(let i=first;i<=last;i++){
      const lo=i===first?start.offset:0, hi=i===last?end.offset:lines[i].chars.length;
      if(lo>hi) throw new Error("Reversed range");
      fragments.push(lines[i].chars.slice(lo,hi).join(""));
      if(hi>lo) lines[i].spans.push({lo,hi,id:a.id});
    }
    if(fragments.join("\n")!==exact || !exact) throw new Error("Annotation text mismatch");
  }
  return lines.map(l=>{
    let at=0; const segments=[];
    for(const s of l.spans.sort((a,b)=>a.lo-b.lo)){
      if(s.lo<at) throw new Error("Overlapping annotations");
      if(s.lo>at) segments.push({text:l.chars.slice(at,s.lo).join("")});
      segments.push({text:l.chars.slice(s.lo,s.hi).join(""),id:s.id});
      at=s.hi;
    }
    if(at<l.chars.length) segments.push({text:l.chars.slice(at).join("")});
    return {label:l.label,occurrence:l.occurrence,segments};
  });
}
