import { DurableObject } from "cloudflare:workers";
const MAX=8*1024*1024, CHUNK=128*1024;
const json=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export class PrivateSermonSync extends DurableObject {
  async fetch(request) {
    const store=this.ctx.storage;
    if(request.method==="GET"){
      const data=await store.transaction(async txn=>{
        const meta=await txn.get("meta");if(!meta)return {revision:0};
        const chunks=await txn.get(Array.from({length:meta.count},(_,i)=>"part:"+i));
        return {revision:meta.revision,updatedAt:meta.updatedAt,ciphertext:Array.from({length:meta.count},(_,i)=>chunks.get("part:"+i)).join("")};
      });return json(data);
    }
    if(request.method!=="PUT")return json({error:"method"},405);
    let body;try{body=await request.json();}catch{return json({error:"invalid body"},400);}
    if(!Number.isSafeInteger(body.revision)||body.revision<0||typeof body.ciphertext!=="string"||body.ciphertext.length>MAX||!/^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]+$/.test(body.ciphertext))return json({error:"invalid snapshot"},400);
    const result=await store.transaction(async txn=>{
      const prev=await txn.get("meta")||{revision:0,count:0};
      if(body.revision!==prev.revision)return {conflict:true,revision:prev.revision};
      const chunks=body.ciphertext.match(new RegExp(".{1,"+CHUNK+"}","g"));
      const data={};chunks.forEach((c,i)=>data["part:"+i]=c);
      const meta={revision:prev.revision+1,count:chunks.length,updatedAt:new Date().toISOString()};
      data.meta=meta;await txn.put(data);
      if(prev.count>meta.count)await txn.delete(Array.from({length:prev.count-meta.count},(_,i)=>"part:"+(meta.count+i)));
      return {revision:meta.revision,updatedAt:meta.updatedAt};
    });return json(result,result.conflict?409:200);
  }
}
export default {
  async fetch(request,env){
    const url=new URL(request.url);
    if(url.pathname==="/api/sync/health")return json({ok:true,protocol:1});
    if(url.pathname!=="/api/sync")return env.ASSETS.fetch(request);
    const origin=request.headers.get("Origin");if(origin&&origin!==url.origin)return json({error:"origin"},403);
    const auth=request.headers.get("Authorization")||"";
    if(!/^Bearer [a-f0-9]{64}$/.test(auth))return json({error:"connection code required"},401);
    if(!["GET","PUT"].includes(request.method))return json({error:"method"},405);
    if(request.method==="PUT"){
      if(!request.headers.get("Content-Type")?.startsWith("application/json"))return json({error:"type"},415);
      const size=Number(request.headers.get("Content-Length")||0);if(size>MAX+1024)return json({error:"snapshot too large"},413);
      // Bound reads even when Content-Length is absent.
      const reader=request.body?.getReader();if(!reader)return json({error:"body"},400);
      let total=0;const chunks=[];for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX+1024){await reader.cancel();return json({error:"snapshot too large"},413);}chunks.push(value);}
      const buf=new Uint8Array(total);let offset=0;for(const chunk of chunks){buf.set(chunk,offset);offset+=chunk.length;}
      request=new Request(request.url,{method:"PUT",headers:{"Content-Type":"application/json"},body:buf});
    }
    const token=auth.slice(7);return env.SERMON_SYNC.get(env.SERMON_SYNC.idFromName(token)).fetch(request);
  }
};