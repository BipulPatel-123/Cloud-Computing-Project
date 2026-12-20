import {estimate} from "../lib/estimate.js";
import {json,readJSON,handleError,only} from "../lib/http.js";
export default async function handler(req,res){
  if(!only(req,res,["POST"]))return;
  try {json(res,200,estimate(await readJSON(req)));}catch(e){handleError(res,e);}
}
