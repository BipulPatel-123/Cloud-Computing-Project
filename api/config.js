import {CONFIG} from "../lib/config.js";
import {json,only} from "../lib/http.js";
export default function handler(req,res){if(only(req,res,["GET"]))json(res,200,CONFIG);}
