import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import estimate from "./api/estimate.js";
import scenarios from "./api/scenarios.js";
import health from "./api/health.js";
import config from "./api/config.js";

const root=path.join(path.dirname(fileURLToPath(import.meta.url)),"public");
const endpoints={"/api/estimate":estimate,"/api/scenarios":scenarios,"/health":health,"/api/health":health,"/api/config":config};
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".png":"image/png",".ico":"image/x-icon"};
const server=http.createServer(async(req,res)=>{
  try {
    const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
    if(endpoints[pathname])return await endpoints[pathname](req,res);
    if(!["GET","HEAD"].includes(req.method)){res.writeHead(405);return res.end();}
    const relative=pathname==="/"||/^\/scenario\/[^/]+$/.test(pathname)?"index.html":pathname.replace(/^\//,"");
    const target=path.resolve(root,relative);
    if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);return res.end("Not found");}
    res.setHeader("Content-Type",mime[path.extname(target)]||"application/octet-stream");
    res.setHeader("X-Content-Type-Options","nosniff");
    if(req.method==="HEAD")return res.end();
    fs.createReadStream(target).pipe(res);
  }catch(e){console.error(e.message);if(!res.headersSent)res.writeHead(500);res.end("Internal error");}
});
const port=Number(process.env.PORT||3000);
server.listen(port,"0.0.0.0",()=>console.log("CloudWise running at http://localhost:"+port));
