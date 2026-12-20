import test from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {mkdtemp,rm} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {randomUUID} from "node:crypto";

test("local API creates, shares, lists and protects persisted scenarios across restart",async()=>{
  const temp=await mkdtemp(path.join(os.tmpdir(),"cloudwise-test-"));
  let child;const port=31771,origin="http://127.0.0.1:"+port;
  const env={...process.env,PORT:String(port),CLOUDWISE_LOCAL_DB:path.join(temp,"test.json"),SUPABASE_URL:"",SUPABASE_SERVICE_ROLE_KEY:"",VERCEL:"",ROLL_NO:"TEST",COMMIT_SHA:"test-sha"};
  const token=randomUUID(),other=randomUUID();
  const w={name:"API case",users:3,storageGB:2,dataOutGB:4,traffic:Array(24).fill(20),osControl:false,campusData:false,vmSize:"small"};
  const call=async(p,method="GET",body,owner=token)=>{const res=await fetch(origin+p,{method,headers:{"Content-Type":"application/json","X-Workspace-Token":owner},body:body===undefined?undefined:JSON.stringify(body)});return {status:res.status,body:await res.json()};};
  const stop=async()=>{if(child&&!child.killed){const done=new Promise(resolve=>child.once("exit",resolve));child.kill();await done;}};
  const start=async()=>{
    child=spawn(process.execPath,["server.js"],{env,stdio:"ignore"});
    for(let i=0;i<50;i++){try{await fetch(origin+"/health");return;}catch{await new Promise(r=>setTimeout(r,100));}}
    throw Error("Server did not start");
  };
  try{
    await start();
    const health=await call("/health");assert.equal(health.status,200);assert.equal(health.body.problem,2);assert.equal(health.body.commit,"test-sha");
    const estimate=await call("/api/estimate","POST",w);assert.equal(estimate.status,200);assert.equal(estimate.body.options.length,5);
    assert.equal((await call("/api/estimate","POST",{...w,users:-1})).status,400);
    const created=await call("/api/scenarios","POST",w);assert.equal(created.status,201);
    const id=created.body.id;assert.equal((await call("/api/scenarios")).body.length,1);
    assert.equal((await call("/api/scenarios","GET",undefined,other)).body.length,0);
    assert.equal((await call("/api/scenarios?id="+id,"GET",undefined,other)).body.name,w.name);
    assert.equal((await call("/api/scenarios?id="+id,"DELETE",undefined,other)).status,404);
    await stop();await start();
    assert.equal((await call("/api/scenarios?id="+id)).status,200);
    assert.equal((await call("/api/scenarios?id="+id,"DELETE")).status,200);
    assert.equal((await call("/api/scenarios?id="+id)).status,404);
  }finally{await stop();await rm(temp,{recursive:true,force:true});}
});
