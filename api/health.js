import {execFileSync} from "node:child_process";
import {dbMode} from "../lib/store.js";
import {json,only} from "../lib/http.js";
export default function handler(req,res){
  if(!only(req,res,["GET"]))return;
  let sha=process.env.VERCEL_GIT_COMMIT_SHA||process.env.COMMIT_SHA;
  if(!sha&&!process.env.VERCEL){try{sha=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8",stdio:["ignore","pipe","ignore"]}).trim();}catch{}}
  json(res,200,{roll_no:process.env.ROLL_NO||"NOT_CONFIGURED",problem:2,commit:sha||"local-uncommitted",database:dbMode});
}
