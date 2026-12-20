import {ValidationError} from "./estimate.js";
export function json(res,status,body) {
  res.statusCode = status;
  res.setHeader("Content-Type","application/json; charset=utf-8");
  res.setHeader("Cache-Control","no-store");
  res.end(JSON.stringify(body));
}
export async function readJSON(req) {
  if(req.body && typeof req.body==="object") {
    if(JSON.stringify(req.body).length>40000) throw new ValidationError("Request too large.");
    return req.body;
  }
  let raw=typeof req.body==="string"?req.body:"";
  if(!raw) for await(const chunk of req){raw+=chunk;if(raw.length>40000)throw new ValidationError("Request too large.");}
  if(raw.length>40000)throw new ValidationError("Request too large.");
  try{return JSON.parse(raw);}catch{throw new ValidationError("Invalid JSON body.");}
}
export function handleError(res,e){
  if(e instanceof ValidationError) return json(res,400,{error:e.message});
  console.error(e.message);
  return json(res,503,{error:"The service could not complete the request. Check the database setup and retry."});
}
export function only(req,res,methods){
  if(methods.includes(req.method))return true;
  res.setHeader("Allow",methods.join(", "));json(res,405,{error:"Method not allowed."});return false;
}
export const isUUID = value => typeof value==="string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
