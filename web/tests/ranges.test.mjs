import test from "node:test";
import assert from "node:assert/strict";
import {partitionTablet} from "../site/ranges.mjs";
const p=(line,occurrence,offset)=>({line,occurrence,offset});
test("code points, repeated labels and cross-line range",()=>{
 const t={lines:[{label:"x",occurrence:1,text:"𐎀ab"},{label:"x",occurrence:2,text:"cd"}],annotations:[{id:"a",target:{start:p("x",1,1),end:p("x",2,1),exact:"ab\nc"}}]};
 assert.deepEqual(partitionTablet(t).map(l=>l.segments),[[{text:"𐎀"},{text:"ab",id:"a"}],[{text:"c",id:"a"},{text:"d"}]]);
});
test("reject mismatch",()=>{
 assert.throws(()=>partitionTablet({lines:[{label:"x",occurrence:1,text:"abc"}],annotations:[{id:"a",target:{start:p("x",1,0),end:p("x",1,1),exact:"b"}}]}),/mismatch/);
});
test("no annotations preserves text",()=>{
 assert.deepEqual(partitionTablet({lines:[{label:"x",occurrence:1,text:"a b"}],annotations:[]})[0].segments,[{text:"a b"}]);
});
