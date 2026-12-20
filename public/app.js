import { buildPDF } from "./report.js";
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2,minimumFractionDigits:0});
const rupee=n=>fmt.format(n);
const num=n=>new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(n);
const hour=n=>String(n).padStart(2,"0")+":00";
const templates={
  erp:[25,20,15,15,20,35,60,125,260,420,310,265,220,180,290,340,230,145,105,75,55,40,30,25],
  food:[20,12,8,5,5,12,25,50,90,135,210,380,470,410,160,125,210,330,490,650,530,340,155,75],
  startup:[30,25,20,20,25,35,50,75,105,150,190,225,270,300,330,400,480,560,630,710,540,320,180,70],
  steady:Array(24).fill(120)
};
let traffic=[...templates.erp], current=null, saved=[], activeView="overview", toastTimer, busy=false;
let token=localStorage.getItem("cloudwise.workspace");
if(!token || !/^[0-9a-f-]{36}$/i.test(token)){token=crypto.randomUUID();localStorage.setItem("cloudwise.workspace",token);}
function notify(message){clearTimeout(toastTimer);$("notice").textContent=message;$("notice").hidden=false;toastTimer=setTimeout(()=>$("notice").hidden=true,4200);}
function setText(id,value){$(id).textContent=value;}
function el(tag,content,className){const e=document.createElement(tag);if(content!==undefined)e.textContent=content;if(className)e.className=className;return e;}
function button(label,handler,style="secondary"){const b=el("button",label,"button "+style);b.type="button";b.addEventListener("click",handler);return b;}
function showError(id,error){const node=$(id);node.hidden=!error;node.textContent=error||"";}
async function api(path,options={}){
  const res=await fetch(path,{...options,headers:{"Content-Type":"application/json","X-Workspace-Token":token,...options.headers}});
  let data;try{data=await res.json();}catch{throw Error("Unexpected API response. Start the backend and retry.");}
  if(!res.ok)throw Error(data.error||"Request failed.");return data;
}
function navigate(view){
  if(!$("view-"+view))return;
  activeView=view;
  document.querySelectorAll(".view").forEach(v=>v.hidden=v.id!=="view-"+view);
  document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
  setText("breadcrumb",({overview:"Overview",scaling:"Auto-scaling",scenarios:"Saved scenarios",compare:"Compare scenarios",rules:"How we decide"})[view]);
  document.querySelectorAll(".nav-item[data-view]").forEach(b=>{
    if(b.dataset.view===view)b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  });
  $("sidebar").classList.remove("open");
  window.scrollTo({top:0,behavior:"instant"});
  if(view==="scaling")renderScaling();
  if(view==="overview")drawMini();
  if(view==="scenarios"||view==="compare")refreshSaved();
}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
$("mobile-menu").addEventListener("click",()=>{$("sidebar").classList.toggle("open");});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape" && $("sidebar").classList.contains("open")){
    $("sidebar").classList.remove("open");
    $("mobile-menu").focus();
  }
});
function hourEditor(){
  const grid=$("hour-grid");grid.replaceChildren();
  traffic.forEach((value,i)=>{
    const label=el("label",hour(i));const input=el("input");input.type="number";input.min=0;input.max=100000;input.step="any";input.required=true;input.value=value;input.setAttribute("aria-label","Requests per second at "+hour(i));
    input.addEventListener("input",()=>{traffic[i]=input.value===""?NaN:Number(input.value);$("template").value="custom";drawMini();});label.append(input);grid.append(label);
  });
}
$("toggle-traffic").addEventListener("click",()=>{const node=$("hour-editor");node.hidden=!node.hidden;setText("toggle-traffic",node.hidden?"Edit hourly traffic":"Hide hourly traffic");});
$("template").addEventListener("change",()=>{
  const t=$("template").value;
  if(t!=="custom"){traffic=[...templates[t]];if(["College ERP","Food delivery","Growing startup","Steady traffic","Untitled scenario"].includes($("name").value))$("name").value=$("template").selectedOptions[0].textContent;hourEditor();drawMini();}
  else {$("hour-editor").hidden=false;setText("toggle-traffic","Hide hourly traffic");}
});
function getWorkload(){
  return {name:$("name").value,users:Number($("users").value),storageGB:Number($("storageGB").value),dataOutGB:Number($("dataOutGB").value),
    traffic:[...traffic],vmSize:$("vmSize").value,osControl:$("osControl").checked,campusData:$("campusData").checked,standardApp:$("standardApp").checked,sharedInstitutions:$("sharedInstitutions").checked};
}
function setForm(w){
  for(const k of ["name","users","storageGB","dataOutGB","vmSize"])$(k).value=w[k];
  for(const k of ["osControl","campusData","standardApp","sharedInstitutions"])$(k).checked=!!w[k];
  traffic=[...w.traffic];$("template").value=Object.keys(templates).find(k=>templates[k].every((x,i)=>x===traffic[i]))||"custom";hourEditor();drawMini();
}
$("hour-grid").addEventListener("invalid",()=>{
  $("hour-editor").hidden=false;
  setText("toggle-traffic","Hide hourly traffic");
},true);
async function calculate(){
  if(busy)return;
  if($("hour-grid").querySelector("input:invalid")){
    $("hour-editor").hidden=false;
    setText("toggle-traffic","Hide hourly traffic");
  }
  if(!$("workload-form").reportValidity())return;
  if(traffic.some(x=>!Number.isFinite(x)||x<0||x>100000)){showError("form-error","Enter a valid non-negative value for every traffic hour (maximum 100,000).");return;}
  showError("form-error","");busy=true;$("estimate-btn").disabled=true;setText("estimate-btn","Calculating…");
  try{current=await api("/api/estimate",{method:"POST",body:JSON.stringify(getWorkload())});renderEstimate(current);}
  catch(e){showError("form-error",e.message);}
  finally{busy=false;$("estimate-btn").disabled=false;setText("estimate-btn","Calculate estimate");}
}
$("workload-form").addEventListener("submit",e=>{e.preventDefault();calculate();});
function renderEstimate(r){
  setText("metric-cost",rupee(r.cheapest.total));setText("metric-cost-detail",r.cheapest.label);
  setText("metric-service",r.recommendation.service);setText("metric-deployment",r.recommendation.deployment+" cloud deployment");
  setText("metric-peak",num(r.summary.peakRps));
  $("metric-peak").nextElementSibling.textContent="req/s at "+hour(r.summary.peakHours[0])+
    (r.summary.peakHours.length>1?" and "+(r.summary.peakHours.length-1)+" more hours":"");setText("metric-savings",rupee(r.simulations.iaas.savings));setText("metric-savings-detail",r.simulations.iaas.savingsPercent+"% less than fixed compute");
  setText("rec-service",r.recommendation.service);setText("rec-service-reason",r.recommendation.serviceReason+" Estimated cost: "+rupee(r.recommendation.monthlyCost)+"/month.");
  setText("rec-deployment",r.recommendation.deployment);setText("rec-deployment-reason",r.recommendation.deploymentReason);
  const max=Math.max(...r.options.map(x=>x.total),1),bars=$("cost-bars"),table=$("cost-table");bars.replaceChildren();table.replaceChildren();
  for(const op of r.options){
    const row=el("div",undefined,"bar-row"),label=el("span",op.label,"bar-label"),track=el("div",undefined,"bar-track"),fill=el("div",undefined,"bar-fill"+(op.id===r.cheapest.id?" winner":""));fill.style.width=(op.total/max*100)+"%";track.append(fill);row.append(label,track,el("span",rupee(op.total),"bar-value"));bars.append(row);
    const tr=el("tr",undefined,op.id===r.cheapest.id?"best":"");tr.title=op.detail;[op.label,rupee(op.compute),rupee(op.storage),rupee(op.transfer),rupee(op.total)].forEach(x=>tr.append(el("td",x)));table.append(tr);
  }
  setText("mixed-reserved",r.mixed.reserved);setText("mixed-demand",r.mixed.onDemandPeak);setText("mixed-total",rupee(r.mixed.total));setText("mixed-note","Save "+rupee(r.mixed.savingsVsOnDemand)+" per month vs on-demand. Reserved compute "+rupee(r.mixed.reservedCost)+" · on-demand compute "+rupee(r.mixed.onDemandCost)+" · storage and transfer included in total.");
  $("save-scenario").disabled=false;$("export-pdf").disabled=false;
  if(activeView==="scaling")renderScaling();
}
function setupCanvas(canvas,height){
  const width=canvas.clientWidth;if(width<10)return null;
  const dpr=window.devicePixelRatio||1;canvas.width=Math.floor(width*dpr);canvas.height=Math.floor(height*dpr);canvas.style.height=height+"px";
  const c=canvas.getContext("2d");c.scale(dpr,dpr);return {c,w:width,h:height};
}
function drawMini(){
  const canvas=$("traffic-mini");
  canvas.setAttribute("aria-label","Hourly requests per second: "+traffic.map((v,i)=>hour(i)+" "+(Number.isFinite(v)?v:"missing")).join(", "));
  const setup=setupCanvas(canvas,67);if(!setup)return;
  const {c,w,h}=setup;const max=Math.max(...traffic.filter(Number.isFinite),1),bw=w/24,gap=3;
  traffic.forEach((v,i)=>{const height=Math.max(2,Number.isFinite(v)?v/max*(h-9):0);c.fillStyle=i>=8&&i<=17?"#7768f1":"#b4aaf9";c.beginPath();c.roundRect(i*bw+gap/2,h-height,bw-gap,height,3);c.fill();});
}
function plot(canvas,series,{height=300,yMax,xLabels,formatY=v=>num(v),breaches=[]}={}){
  const setup=setupCanvas(canvas,height);if(!setup)return;
  const {c,w,h}=setup;
  const left=w<400?52:69,right=25,top=13,bottom=35,pw=w-left-right,ph=h-top-bottom,n=series[0].values.length;
  const max=yMax||Math.max(...series.flatMap(s=>s.values),1);
  const step=max<=6?1:Math.pow(10,Math.floor(Math.log10(max)))/2;
  const ceiling=Math.ceil(max/step)*step;
  const x=i=>left+i/(n-1)*pw,y=v=>top+ph-(v/ceiling)*ph;
  c.font="11px system-ui";c.lineWidth=1;
  for(let i=0;i<=4;i++){const value=ceiling*i/4,yy=y(value);c.beginPath();c.strokeStyle="#e8eaf2";c.moveTo(left,yy);c.lineTo(w-right,yy);c.stroke();c.fillStyle="#78859a";c.textAlign="right";c.fillText(formatY(value),left-8,yy+4);}
  for(const i of breaches){c.fillStyle="#f59e0b24";c.fillRect(Math.max(left,x(i)-pw/(n-1)/2),top,Math.min(pw/(n-1),w-right-x(i)+pw/(n-1)/2),ph);}
  for(const s of series){
    c.strokeStyle=s.color;c.lineWidth=2.5;c.setLineDash(s.dash?[6,5]:[]);c.lineJoin="round";c.beginPath();s.values.forEach((v,i)=>i?c.lineTo(x(i),y(v)):c.moveTo(x(i),y(v)));c.stroke();c.setLineDash([]);
    if(s.points&&n<=24){c.fillStyle=s.color;s.values.forEach((v,i)=>{c.beginPath();c.arc(x(i),y(v),2.4,0,Math.PI*2);c.fill();});}
  }
  c.fillStyle="#78859a";c.textAlign="center";const tickCount=w<450?4:7;
  for(let j=0;j<tickCount;j++){const i=Math.round(j*(n-1)/(tickCount-1));c.fillText(xLabels(i),x(i),h-10);}
}
function renderScaling(){
  if(!current)return;const r=current,mode=$("sim-type").value,s=r.simulations[mode];
  setText("sim-peak",s.peak);setText("sim-saving",rupee(s.savings));setText("sim-saving-percent",s.savingsPercent+"% below fixed compute");
  setText("sim-waste",s.fixedWastePercent+"%");setText("sim-scaled-waste","Scaled waste: "+s.scaledWastePercent+"%");
  setText("sim-breaches",s.breachHours.length+" / 24");
  setText("sim-subtitle",mode==="iaas"?r.workload.vmSize[0].toUpperCase()+r.workload.vmSize.slice(1)+" IaaS VM · "+s.instanceHours+" active instance-hours/day":"PaaS app instance · "+s.instanceHours+" active instance-hours/day");
  $("sim-subtitle").append(" · "+num(s.unservedRequests)+" requests above capacity per day (estimated)");
  plot($("scale-chart"),[
    {values:s.rows.map(x=>x.fixed),color:"#94a3b8",dash:true},
    {values:s.rows.map(x=>x.needed),color:"#6555ed",points:true},
    {values:s.rows.map(x=>x.allocated),color:"#0da984",points:true}
  ],{xLabels:i=>hour(i),breaches:s.breachHours});
  const t=$("hour-table");t.replaceChildren();
  for(const row of s.rows){const tr=el("tr");[hour(row.hour),num(row.rps),row.needed,row.allocated,row.fixed,num(row.capacity)].forEach(v=>tr.append(el("td",v)));const td=el("td");td.append(el("span",row.breach?"SLA breach":row.targetMiss?"Above target":"Healthy","tag "+(row.breach?"red":row.targetMiss?"warning":"green")));tr.append(td);t.append(tr);}
  const b=r.breakEven;
  setText("break-subtitle","Compared with "+b.cloudLabel+" at "+rupee(b.cloudMonthly)+"/month.");
  $("break-subtitle").append(" Upfront hardware: "+rupee(b.upfront)+". Monthly upkeep: "+rupee(b.upkeep)+".");
  setText("break-label",b.month===null?"No break-even":b.month>60?"Break-even month "+b.month+" (outside chart)":"Break-even month "+b.month);
  plot($("break-chart"),[{values:b.points.map(p=>p.cloud),color:"#6555ed"},{values:b.points.map(p=>p.onPrem),color:"#0da984"}],{height:270,xLabels:i=>"M"+i,formatY:v=>v>=100000?num(v/100000)+"L":num(v/1000)+"k"});
}
$("sim-type").addEventListener("change",renderScaling);
let resizeTimer;window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(activeView==="overview")drawMini();if(activeView==="scaling")renderScaling();},100);});
async function refreshSaved(){
  try{saved=await api("/api/scenarios");setText("scenario-count",saved.length);renderSaved();fillCompare();}
  catch(e){$("saved-list").replaceChildren(el("p",e.message,"error-text"));setText("scenario-count","!");}
}
function share(id){const url=new URL("/scenario/"+id,location.origin).href;if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(url).then(()=>notify("Share link copied.")).catch(()=>prompt("Copy this share link:",url));}else prompt("Copy this share link:",url);}
async function openScenario(row){
  history.replaceState(null,"","/scenario/"+row.id);setForm(row.workload);navigate("overview");await calculate();notify("Opened "+row.name);
}
function renderSaved(){
  const list=$("saved-list");list.replaceChildren();const q=$("scenario-search").value.toLowerCase();
  const rows=saved.filter(s=>s.name.toLowerCase().includes(q));
  if(!rows.length){const empty=el("div",undefined,"empty-state");empty.append(el("strong",q?"No matching scenarios":"No saved scenarios yet"),el("p",q?"Try a different search.":"Calculate an estimate and save it from the overview."));list.append(empty);return;}
  for(const row of rows){
    const item=el("div",undefined,"saved-item"),info=el("div"),actions=el("div",undefined,"saved-actions");
    info.append(el("h3",row.name),el("p",num(row.workload.users)+" users · "+num(Math.max(...row.workload.traffic))+" peak req/s · "+new Date(row.created_at).toLocaleDateString()));
    actions.append(button("Open",()=>openScenario(row),"primary"),button("Share link",()=>share(row.id)),button("Delete",async()=>{
      if(!confirm('Delete "'+row.name+'"? Its share link will stop working.'))return;
      try{await api("/api/scenarios?id="+row.id,{method:"DELETE"});notify("Scenario deleted.");await refreshSaved();}catch(e){notify(e.message);}
    },"danger"));item.append(info,actions);list.append(item);
  }
}
$("scenario-search").addEventListener("input",renderSaved);
$("save-scenario").addEventListener("click",async()=>{
  if(!current)return;
  if(JSON.stringify(getWorkload())!==JSON.stringify(current.workload)){
    // The server normalizes property order; compare the values explicitly.
    const w=getWorkload(),equal=Object.keys(w).every(k=>JSON.stringify(w[k])===JSON.stringify(current.workload[k]));
    if(!equal){notify("Workload changed. Calculate a fresh estimate before saving.");return;}
  }
  $("save-scenario").disabled=true;
  try{const row=await api("/api/scenarios",{method:"POST",body:JSON.stringify(current.workload)});history.replaceState(null,"","/scenario/"+row.id);notify("Scenario saved. Find the share link in Saved scenarios.");await refreshSaved();}
  catch(e){notify(e.message);}finally{$("save-scenario").disabled=false;}
});
function fillCompare(){
  for(const id of ["compare-a","compare-b"]){const select=$(id),previous=select.value;select.replaceChildren(new Option("Select a scenario",""));saved.forEach(row=>select.append(new Option(saved.some(other=>other.id!==row.id && other.name===row.name)?row.name+" · "+row.id.slice(0,8):row.name,row.id)));if(saved.some(r=>r.id===previous))select.value=previous;}
  if(!$("compare-a").value&&saved[0])$("compare-a").value=saved[0].id;
  if((!$("compare-b").value||$("compare-b").value===$("compare-a").value)&&saved.length>1)$("compare-b").value=saved.find(row=>row.id!==$("compare-a").value).id;
}
$("compare-btn").addEventListener("click",async()=>{
  const a=$("compare-a").value,b=$("compare-b").value;
  $("compare-result").replaceChildren();
  if(!a||!b||a===b){showError("compare-error","Choose two different saved scenarios.");return;}
  showError("compare-error","");$("compare-btn").disabled=true;
  try{
    const scenarios=await Promise.all([a,b].map(id=>api("/api/scenarios?id="+id)));
    const result=await Promise.all(scenarios.map(row=>api("/api/estimate",{method:"POST",body:JSON.stringify(row.workload)})));
    renderCompare(result[0],result[1]);
  }catch(e){showError("compare-error",e.message);}finally{$("compare-btn").disabled=false;}
});
function renderCompare(a,b){
  const root=$("compare-result");root.replaceChildren();
  const card=el("article",undefined,"card"),summary=el("div",undefined,"compare-summary");
  for(const r of [a,b]){const col=el("div",undefined,"compare-card");col.append(el("h3",r.workload.name),el("strong",rupee(r.cheapest.total)),el("p","Lowest standard plan · "+r.cheapest.label),el("p",r.recommendation.service+" · "+r.recommendation.deployment+" cloud"),el("p",num(r.summary.peakRps)+" peak req/s · "+num(r.workload.users)+" users"));summary.append(col);}
  card.append(summary);
  const table=el("table"),thead=el("thead"),tr=el("tr");["Metric",a.workload.name,b.workload.name,"Difference (B − A)"].forEach(x=>tr.append(el("th",x)));thead.append(tr);table.append(thead);
  const tbody=el("tbody");
  const metrics=[...a.options.map((o,i)=>[o.label+" / month",o.total,b.options[i].total,rupee]),["Mixed plan / month",a.mixed.total,b.mixed.total,rupee],["Daily requests",a.summary.dailyRequests,b.summary.dailyRequests,num],["Peak requests/sec",a.summary.peakRps,b.summary.peakRps,num],["IaaS savings / month",a.simulations.iaas.savings,b.simulations.iaas.savings,rupee],["Unserved requests per day (IaaS)",a.simulations.iaas.unservedRequests,b.simulations.iaas.unservedRequests,num],["IaaS SLA breaches",a.simulations.iaas.breachHours.length,b.simulations.iaas.breachHours.length,num]];
  for(const [name,x,y,format] of metrics){const row=el("tr");[name,format(x),format(y),(y-x>0?"+":"")+format(y-x)].forEach(v=>row.append(el("td",v)));tbody.append(row);}table.append(tbody);const scroll=el("div",undefined,"table-scroll");scroll.append(table);card.append(scroll);root.append(card);
}
async function newScenario(){
  history.replaceState(null,"","/");setForm({name:"Untitled scenario",users:500,storageGB:50,dataOutGB:120,vmSize:"small",traffic:templates.erp,osControl:false,campusData:false,standardApp:false,sharedInstitutions:false});navigate("overview");await calculate();$("name").focus();
}
$("new-scenario").addEventListener("click",newScenario);document.querySelectorAll('[data-action="new"]').forEach(b=>b.addEventListener("click",newScenario));
async function showRateCard(){
  try{const c=await api("/api/config"),rows=Object.values(c.vms).map(vm=>["IaaS "+vm.name,rupee(vm.rate)+"/hour",vm.capacity+" req/s · "+vm.vcpu+" vCPU · "+vm.ram+" GB RAM"]);
  rows.push(["Reserved IaaS","40% off · all 720 hours","Same as selected VM"],["PaaS",rupee(c.paas.rate)+"/hour",c.paas.capacity+" req/s"],["SaaS",rupee(c.saasPerUser)+"/user/month","Unlimited"],["On-premise",rupee(c.onPrem.purchase)+" / 36 months + "+rupee(c.onPrem.upkeep)+"/month",c.onPrem.capacity+" req/s"],["Storage",rupee(c.storagePerGB)+"/GB-month","—"],["Data transfer out",rupee(c.transferPerGB)+"/GB","—"]);
  for(const row of rows){const tr=el("tr");row.forEach(x=>tr.append(el("td",x)));$("rate-table").append(tr);}
  }catch(e){notify("Rate card unavailable: "+e.message);}
}
async function checkHealth(){
  try{const h=await api("/health");setText("api-status",h.database==="supabase"?"Cloud database":"Local API online");document.querySelector(".status").classList.add("live");}
  catch{setText("api-status","API offline");document.querySelector(".status").classList.add("failed");}
}
function downloadPDF(r){
  const url=URL.createObjectURL(new Blob([buildPDF(r)],{type:"application/pdf"}));
  const a=el("a");a.href=url;a.download="CloudWise-"+r.workload.name.replace(/[^a-zA-Z0-9]+/g,"-")+".pdf";
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$("export-pdf").addEventListener("click",()=>{if(!current)return;
  const form=getWorkload();
  if(Object.keys(form).some(k=>JSON.stringify(form[k])!==JSON.stringify(current.workload[k]))){
    notify("Calculate the edited workload before exporting.");
    return;
  }
  downloadPDF(current);});
async function init(){
  hourEditor();drawMini();checkHealth();showRateCard();refreshSaved();
  const match=location.pathname.match(/^\/scenario\/([a-f0-9-]+)$/i);
  if(match){try{const row=await api("/api/scenarios?id="+match[1]);setForm(row.workload);notify("Loaded shared scenario: "+row.name);}catch(e){notify(e.message);}}
  await calculate();
}
init();
