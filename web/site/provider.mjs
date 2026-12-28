/** @typedef {{line:string,occurrence:number,offset:number}} Point */
/** @typedef {{tablet:string,path:string,sha256:string,annotationCount:number}} CatalogEntry */
/** Static implementation of the corpus data boundary. No server API required. */
export class StaticCorpusProvider {
  constructor(base = new URL("./data/", import.meta.url), fetcher = fetch) {
    this.base = new URL(base);
    this.fetcher = fetcher;
    this.cache = new Map();
    this.capabilities = Object.freeze({reader:true, alternatives:true, lexicon:false, search:false});
  }
  async load(path, digest) {
    const url = new URL(path, this.base);
    if (url.origin !== this.base.origin || !url.pathname.startsWith(this.base.pathname))
      throw new Error("Invalid corpus asset path");
    const response = await this.fetcher(url);
    if (!response.ok) throw new Error("Corpus asset unavailable: " + response.status);
    const bytes = await response.arrayBuffer();
    if (digest) {
      const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)), x=>x.toString(16).padStart(2,"0")).join("");
      if (hash !== digest) throw new Error("Corpus shard integrity check failed");
    }
    return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  }
  async manifest() {
    if (!this.catalogPromise) {
      this.catalogPromise = this.load("manifest.json").then(m=>{
        if(m.schemaVersion!==1 || m.tfVersion!=="0.5.0" || !Array.isArray(m.tablets))
          throw new Error("Unsupported corpus manifest");
        if(new Set(m.tablets.map(t=>t.tablet)).size!==m.tablets.length) throw new Error("Duplicate tablet");
        return m;
      }).catch(e=>{this.catalogPromise=null;throw e;});
    }
    return this.catalogPromise;
  }
  async tablet(id) {
    const m=await this.manifest();
    const entry=m.tablets.find(t=>t.tablet===id);
    if(!entry) throw new Error("Unknown tablet: "+id);
    if(!/^tablets\/[a-f0-9]{64}\.json$/.test(entry.path) || !/^[a-f0-9]{64}$/.test(entry.sha256))
      throw new Error("Invalid shard manifest");
    const key=m.tfVersion+":"+entry.sha256;
    if(!this.cache.has(key)) {
      this.cache.set(key,this.load(entry.path,entry.sha256).then(t=>{
        if(t.tablet!==id || t.corpus.tfVersion!==m.tfVersion) throw new Error("Tablet identity mismatch");
        return t;
      }).catch(e=>{this.cache.delete(key);throw e;}));
    }
    return this.cache.get(key);
  }
}
