import {validate} from "../lib/estimate.js";
import {saveScenario,listScenarios,getScenario,deleteScenario} from "../lib/store.js";
import {json,readJSON,handleError,only,isUUID} from "../lib/http.js";
export default async function handler(req,res){
  if(!only(req,res,["GET","POST","DELETE"]))return;
  const id=new URL(req.url,"http://localhost").searchParams.get("id");
  const token=req.headers["x-workspace-token"];
  try{
    if(id!==null&&!isUUID(id))return json(res,400,{error:"Invalid scenario ID."});
    if(req.method==="GET"&&id){
      const row=await getScenario(id);return json(res,row?200:404,row||{error:"Scenario not found."});
    }
    if(!isUUID(token))return json(res,401,{error:"A valid workspace token is required."});
    if(req.method==="GET")return json(res,200,await listScenarios(token));
    if(req.method==="POST"){
      const workload=validate(await readJSON(req));
      if((await listScenarios(token)).length>=100)return json(res,409,{error:"Workspace limit reached. Delete a scenario before saving another."});
      return json(res,201,await saveScenario(token,workload));
    }
    if(!id)return json(res,400,{error:"Scenario ID is required."});
    const deleted=await deleteScenario(token,id);return json(res,deleted?200:404,deleted?{deleted:true}:{error:"Scenario not found in this workspace."});
  }catch(e){handleError(res,e);}
}
