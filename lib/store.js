import fs from "node:fs";
import path from "node:path";
import {createHash,randomUUID} from "node:crypto";

const dbURL = process.env.SUPABASE_URL?.replace(/\/$/,"");
const dbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const file = process.env.CLOUDWISE_LOCAL_DB || path.join(process.cwd(),".data","scenarios.json");
export const dbMode = dbURL && dbKey ? "supabase" : "local-development";
function assertConfig() {
  if ((dbURL && !dbKey) || (!dbURL && dbKey)) throw Error("Both Supabase environment variables are required.");
  if (process.env.VERCEL && dbMode !== "supabase") throw Error("Set Supabase credentials for durable cloud storage.");
}
const ownerHash = token => createHash("sha256").update(token).digest("hex");
function readLocal() {
  try { return JSON.parse(fs.readFileSync(file,"utf8")); }
  catch(e) { if(e.code==="ENOENT") return []; throw e; }
}
function writeLocal(rows) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const temp=file+"."+randomUUID()+".tmp";
  fs.writeFileSync(temp,JSON.stringify(rows,null,2),{mode:0o600});
  fs.renameSync(temp,file);
}
async function request(query, {method="GET",body}={}) {
  const res=await fetch(dbURL+"/rest/v1/scenarios"+query,{method,headers:{
    apikey:dbKey,Authorization:"Bearer "+dbKey,"Content-Type":"application/json",Prefer:"return=representation"
  },body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
  if(!res.ok) throw Error("Cloud database request failed ("+res.status+"). Verify configuration and schema.");
  return res.status===204?[]:res.json();
}
function publicRow({id,name,workload,created_at}) { return {id,name,workload,created_at}; }
export async function saveScenario(token,workload){
  assertConfig();
  const row={id:randomUUID(),owner_hash:ownerHash(token),name:workload.name,workload,created_at:new Date().toISOString()};
  if(dbMode==="supabase") await request("",{method:"POST",body:row});
  else {const rows=readLocal(); rows.push(row);writeLocal(rows);}
  return publicRow(row);
}
export async function listScenarios(token){
  assertConfig();const hash=ownerHash(token);
  const rows=dbMode==="supabase"?await request("?owner_hash=eq."+hash+"&select=id,name,workload,created_at&order=created_at.desc&limit=100"):
    readLocal().filter(r=>r.owner_hash===hash).reverse().slice(0,100);
  return rows.map(publicRow);
}
export async function getScenario(id){
  assertConfig();
  const rows=dbMode==="supabase"?await request("?id=eq."+id+"&select=id,name,workload,created_at&limit=1"):readLocal().filter(r=>r.id===id);
  return rows[0]?publicRow(rows[0]):null;
}
export async function deleteScenario(token,id){
  assertConfig();const hash=ownerHash(token);
  if(dbMode==="supabase") return (await request("?id=eq."+id+"&owner_hash=eq."+hash,{method:"DELETE"})).length>0;
  const rows=readLocal(), next=rows.filter(r=>!(r.id===id&&r.owner_hash===hash)); if(next.length===rows.length)return false;
  writeLocal(next);return true;
}
