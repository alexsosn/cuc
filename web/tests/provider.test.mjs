import test from "node:test";
import assert from "node:assert/strict";
import {createHash,webcrypto} from "node:crypto";
import {StaticCorpusProvider} from "../site/provider.mjs";
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const body=JSON.stringify({tablet:"KTU 1.1",corpus:{tfVersion:"0.5.0"},lines:[],annotations:[]});
const digest=createHash("sha256").update(body).digest("hex");
const path="tablets/"+"a".repeat(64)+".json";
function setup({hash=digest,shard=body,entryPath=path}={}){
 let calls=[];
 const manifest={schemaVersion:1,tfVersion:"0.5.0",tablets:[{tablet:"KTU 1.1",path:entryPath,sha256:hash,annotationCount:0}]};
 const p=new StaticCorpusProvider(new URL("https://example.test/cuc/data/"),async url=>{
   calls.push(url.pathname);
   return new Response(url.pathname.endsWith("/manifest.json")?JSON.stringify(manifest):shard);
 });
 return {p,calls};
}
test("subpath, lazy loading, concurrent cache",async()=>{
 const {p,calls}=setup();
 await p.manifest();assert.equal(calls.length,1);
 const [a,b]=await Promise.all([p.tablet("KTU 1.1"),p.tablet("KTU 1.1")]);
 assert.equal(a,b);assert.deepEqual(calls,["/cuc/data/manifest.json","/cuc/data/"+path]);
});
test("reject modified data and retry rather than cache failure",async()=>{
 const {p,calls}=setup({hash:"0".repeat(64)});
 await assert.rejects(p.tablet("KTU 1.1"),/integrity/);
 await assert.rejects(p.tablet("KTU 1.1"),/integrity/);
 assert.equal(calls.length,3);
});
test("reject escaped path",async()=>{
 const {p,calls}=setup({entryPath:"../private.json"});
 await assert.rejects(p.tablet("KTU 1.1"),/manifest/);assert.equal(calls.length,1);
});
test("reject wrong tablet identity",async()=>{
 const wrong=body.replace("KTU 1.1","KTU 1.2");
 const {p}=setup({shard:wrong,hash:createHash("sha256").update(wrong).digest("hex")});
 await assert.rejects(p.tablet("KTU 1.1"),/identity/);
});
