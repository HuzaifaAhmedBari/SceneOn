import { createHash } from "node:crypto";
import { database } from "../server/db.js";
export default {async fetch(request) {
 if(request.method!=="POST"||createHash("sha256").update((request.headers.get("authorization")||"").replace(/^Bearer /,"")).digest("hex")!=="000f2c33d3e38db0a4eb0408554ea667954317b56dcd0f8a6a9243e84cec8213") return new Response(null,{status:404});
 try {
 const rows=await request.json();
 const verified=await database().begin(async tx=>{
 for(const r of rows){
 if(JSON.parse(r.payload).id!==r.id) throw Error("bad snapshot");
 await tx`insert into sceneon.outings(id,rev,payload,expires) values (${r.id},${r.rev},${r.payload},${r.expires}) on conflict(id) do update set rev=excluded.rev,payload=excluded.payload where sceneon.outings.rev < excluded.rev`;
 const [record]=await tx`select rev,payload,expires from sceneon.outings where id=${r.id}`;
 if(record.payload!==r.payload||record.rev!==r.rev||Number(record.expires)!==r.expires) throw Error("mismatch");
 }
 return rows.length;
 });
 return Response.json({verified});
 } catch(e){console.error("migration",e.code||e.name);return new Response(null,{status:500})}
}};
