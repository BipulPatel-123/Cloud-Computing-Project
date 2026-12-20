import { CONFIG as C } from "./config.js";

export class ValidationError extends Error {}
const money = n => Math.round((n + Number.EPSILON) * 100) / 100;
const sum = arr => arr.reduce((a,b) => a+b,0);
function number(v, name, max, integer = false) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max || (integer && !Number.isInteger(v)))
    throw new ValidationError(name + " must be " + (integer ? "a whole number" : "a number") + " from 0 to " + max + ".");
  return v;
}
function boolean(v, name) {
  if (typeof v !== "boolean") throw new ValidationError(name + " must be true or false.");
  return v;
}
export function validate(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ValidationError("Send a workload object.");
  if (!Array.isArray(input.traffic) || input.traffic.length !== C.hoursPerDay)
    throw new ValidationError("Traffic must contain exactly 24 hourly values.");
  if (input.name !== undefined && typeof input.name !== "string")
    throw new ValidationError("Scenario name must be text.");
  const name = (input.name ?? "Untitled scenario").trim();
  if (/[\x00-\x1f\x7f]/.test(name)) throw new ValidationError("Use one line for the scenario name.");
  if (!name || name.length > 80) throw new ValidationError("Scenario name must contain 1–80 characters.");
  const vmSize = input.vmSize ?? "small";
  if (typeof vmSize !== "string" || !Object.hasOwn(C.vms, vmSize)) throw new ValidationError("Invalid VM size.");
  return {name, users:number(input.users,"Users",1000000,true),
    traffic:Array.from(input.traffic).map((n,i)=>number(n,"Traffic hour "+i,100000)),
    storageGB:number(input.storageGB,"Storage GB",1000000),
    dataOutGB:number(input.dataOutGB,"Data-out GB",1000000),
    osControl:boolean(input.osControl,"OS control"), campusData:boolean(input.campusData,"Campus data"),
    standardApp:boolean(input.standardApp ?? false,"Standard app"),
    sharedInstitutions:boolean(input.sharedInstitutions ?? false,"Shared institutions"), vmSize};
}
export function simulate(traffic, capacity, rate) {
  const needed = traffic.map(r=>Math.max(C.minInstances, Math.ceil(r * 100 / (capacity * Math.round(C.targetUtilization * 100)))));
  const peak = Math.max(...needed);
  const allocated = needed.map((n,i)=> i < C.scaleUpDelayHours ? needed[0] : Math.min(n, needed[i-C.scaleUpDelayHours]));
  const rows = traffic.map((r,i)=>({hour:i, rps:r, needed:needed[i], allocated:allocated[i], fixed:peak,
    capacity:allocated[i]*capacity,
    unservedRps:Math.max(0,r-allocated[i]*capacity),
    breach:r > allocated[i]*capacity,
    targetMiss:r > allocated[i]*capacity*C.targetUtilization}));
  const instanceHours = sum(allocated), fixedHours = peak*traffic.length, demand = sum(traffic);
  const idealInstanceHours = sum(needed);
  const scaledCost = money(instanceHours*rate*C.daysPerMonth);
  const fixedCost = money(fixedHours*rate*C.daysPerMonth);
  const unservedRequests = Math.round(sum(rows.map(r=>r.unservedRps))*3600);
  const spareInstanceHours = fixedHours - idealInstanceHours;
  return { rows, unservedRequests, spareInstanceHours, peak, instanceHours, idealInstanceHours, fixedHours, scaledCost, fixedCost,
    idealCost:money(idealInstanceHours*rate*C.daysPerMonth),
    savings:money(fixedCost-scaledCost), savingsPercent:fixedCost ? money((fixedCost-scaledCost)/fixedCost*100):0,
    fixedWastePercent:money((1-demand/(fixedHours*capacity))*100),
    // Lost demand is capped at available capacity; waste cannot be negative.
    scaledWastePercent:money(100*(1-sum(rows.map(r=>Math.min(r.rps,r.capacity)))/(instanceHours*capacity))),
    breachHours:rows.filter(r=>r.breach).map(r=>r.hour),
    targetMissHours:rows.filter(r=>r.targetMiss).map(r=>r.hour) };
}
function cost(id,label,compute,storage,transfer,detail) {
  return {id,label,compute:money(compute),storage:money(storage),transfer:money(transfer),
    total:money(compute+storage+transfer),detail};
}
export function recommend(w) {
  let service, serviceReason;
  if (w.osControl) { service="IaaS"; serviceReason="OS-level control requires a virtual machine that your team can configure."; }
  else if (w.standardApp) { service="SaaS"; serviceReason="A ready-made application fits your workload and avoids managing servers or runtime."; }
  else { service="PaaS"; serviceReason="A custom application without OS control can use a managed runtime and scale by instance."; }
  let deployment, deploymentReason;
  if (w.campusData && w.sharedInstitutions) { deployment="Private"; deploymentReason="Campus-only data takes precedence over cross-institution sharing."; }
  else if (w.campusData && w.osControl) { deployment="Private"; deploymentReason="Campus-only data and OS control favor dedicated campus-controlled infrastructure."; }
  else if (w.campusData) { deployment="Hybrid"; deploymentReason="Keep restricted data on campus and use cloud resources only for non-sensitive work."; }
  else if (w.sharedInstitutions) { deployment="Community"; deploymentReason="Institutions with shared requirements can operate a common cloud."; }
  else { deployment="Public"; deploymentReason="Without a data-residency or shared-governance requirement, pooled public resources offer elasticity."; }
  return {service,serviceReason,deployment,deploymentReason};
}
export function estimate(input) {
  const w=validate(input), vm=C.vms[w.vmSize], iaas=simulate(w.traffic,vm.capacity,vm.rate);
  const paas=simulate(w.traffic,C.paas.capacity,C.paas.rate);
  const storage=w.storageGB*C.storagePerGB, transfer=w.dataOutGB*C.transferPerGB;
  const hours=C.daysPerMonth*C.hoursPerDay;
  const onPremServers=Math.max(C.minInstances,Math.ceil(Math.max(...w.traffic)/(C.onPrem.capacity*C.targetUtilization)));
  const options=[
    cost("on-demand","On-demand IaaS",iaas.scaledCost,storage,transfer,vm.name+" VM · "+iaas.instanceHours+" instance-hours/day"),
    cost("reserved","Reserved IaaS",iaas.peak*hours*vm.rate*(1-C.reservedDiscount),storage,transfer,iaas.peak+" "+vm.name+" VMs × 720 hours"),
    cost("paas","PaaS",paas.scaledCost,storage,transfer,paas.instanceHours+" app instance-hours/day"),
    cost("saas","SaaS",w.users*C.saasPerUser,storage,transfer,w.users+" users × ₹150/month"),
    cost("on-prem","On-premise",onPremServers*(C.onPrem.purchase/C.onPrem.months+C.onPrem.upkeep),0,0,onPremServers+" servers · 36-month amortization")
  ];
  let mixed = null;
  for(let reserved=0;reserved<=iaas.peak;reserved++){
    const demandHours=sum(iaas.rows.map(r=>Math.max(0,r.allocated-reserved)))*C.daysPerMonth;
    const reservedCost=reserved*hours*vm.rate*(1-C.reservedDiscount);
    const demandCost=demandHours*vm.rate;
    const total=money(reservedCost+demandCost+storage+transfer);
    if(!mixed || total<mixed.total) mixed={reserved,onDemandPeak:Math.max(...iaas.rows.map(row=>Math.max(0,row.allocated-reserved))),reservedCost:money(reservedCost),onDemandCost:money(demandCost),storage:money(storage),transfer:money(transfer),total};
  }
  mixed.savingsVsOnDemand=money(options[0].total-mixed.total);
  const cheapest=options.reduce((a,b)=>a.total<=b.total?a:b);
  const recommendedOption=options.find(x=>x.id===({IaaS:"on-demand",PaaS:"paas",SaaS:"saas"})[recommend(w).service]);
  const cheapestCloud=options.filter(x=>x.id!=="on-prem").reduce((a,b)=>a.total<=b.total?a:b);
  const upfront=onPremServers*C.onPrem.purchase, upkeep=onPremServers*C.onPrem.upkeep;
  const breakEvenMonth=cheapestCloud.total>upkeep?Math.floor(upfront/(cheapestCloud.total-upkeep))+1:null;
  const breakEven={cloudLabel:cheapestCloud.label,cloudMonthly:cheapestCloud.total,upfront,upkeep,month:breakEvenMonth,
    points:Array.from({length:61},(_,month)=>({month, cloud:money(cheapestCloud.total*month), onPrem:money(upfront+upkeep*month)}))};
  return {workload:w,recommendation:{...recommend(w),referencePlan:recommendedOption.id,monthlyCost:recommendedOption.total},options,cheapest,simulations:{iaas,paas},mixed,breakEven,
    summary:{dailyRequests:Math.round(sum(w.traffic)*3600),peakHours:w.traffic.flatMap((v,i)=>v===Math.max(...w.traffic)?[i]:[]),peakRps:Math.max(...w.traffic),avgRps:money(sum(w.traffic)/w.traffic.length),onPremServers}};
}
