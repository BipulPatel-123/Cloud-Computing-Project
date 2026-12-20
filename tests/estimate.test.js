import test from "node:test";
import assert from "node:assert/strict";
import {estimate,simulate,validate,recommend,ValidationError} from "../lib/estimate.js";

const base={name:"Test",users:10,storageGB:5,dataOutGB:20,traffic:Array(24).fill(70),osControl:false,campusData:false,vmSize:"small"};

test("all five monthly options match the official rate card",()=>{
  const r=estimate(base),costs=Object.fromEntries(r.options.map(x=>[x.id,x]));
  assert.equal(costs["on-demand"].compute,2880);
  assert.equal(costs.reserved.compute,1728);
  assert.equal(costs.paas.compute,4320);
  assert.equal(costs.saas.compute,1500);
  assert.equal(costs["on-prem"].compute,9666.67);
  assert.equal(costs["on-demand"].storage,10);
  assert.equal(costs["on-demand"].transfer,100);
  assert.equal(costs["on-demand"].total,2990);
  assert.equal(costs.reserved.total,1838);
  assert.equal(costs.saas.total,1610);
});
test("zero traffic still uses one instance at every hour",()=>{
  const r=estimate({...base,traffic:Array(24).fill(0)});
  assert.ok(r.simulations.iaas.rows.every(x=>x.needed===1&&x.allocated===1));
  assert.equal(r.simulations.iaas.fixedWastePercent,100);
  assert.equal(r.simulations.iaas.breachHours.length,0);
});
test("one-hour scale-up delay causes a real-capacity SLA breach",()=>{
  const traffic=Array(24).fill(70);traffic[1]=250;traffic[2]=250;
  const r=simulate(traffic,100,4);
  assert.equal(r.rows[1].needed,4);assert.equal(r.rows[1].allocated,1);assert.equal(r.rows[2].allocated,4);
  assert.equal(r.rows[3].allocated,1);assert.deepEqual(r.breachHours,[1]);assert.ok(r.savings>0);
});
test("target utilization miss is distinct from a true SLA breach",()=>{
  const traffic=Array(24).fill(70);traffic[1]=90;
  const r=simulate(traffic,100,4);assert.equal(r.rows[1].targetMiss,true);assert.equal(r.rows[1].breach,false);
});
test("hour 0 is initialized to its required capacity",()=>{
  const traffic=Array(24).fill(0);traffic[0]=210;const r=simulate(traffic,100,4);
  assert.equal(r.rows[0].allocated,3);assert.equal(r.rows[0].breach,false);
});
test("mixed plan is never more expensive than pure reserved or on-demand",()=>{
  const traffic=[...Array(12).fill(350),...Array(12).fill(70)];const r=estimate({...base,traffic});
  assert.ok(r.mixed.total<=r.options[0].total);assert.ok(r.mixed.total<=r.options[1].total);
});
test("recommendations respect OS and campus requirements",()=>{
  assert.equal(recommend({...base,osControl:true}).service,"IaaS");
  assert.equal(recommend({...base,standardApp:true}).service,"SaaS");
  assert.equal(recommend(base).service,"PaaS");
  assert.equal(recommend({...base,campusData:true}).deployment,"Hybrid");
  assert.equal(recommend({...base,campusData:true,osControl:true}).deployment,"Private");
  assert.equal(recommend({...base,sharedInstitutions:true}).deployment,"Community");
  assert.equal(recommend(base).deployment,"Public");
});
test("strict input validation rejects malformed, negative and extra hours",()=>{
  for(const bad of [{...base,users:-1},{...base,users:"10"},{...base,traffic:Array(23).fill(1)},{...base,traffic:[...Array(23).fill(1),Infinity]},{...base,vmSize:"__proto__"},{...base,osControl:"false"},{...base,storageGB:1e9}])assert.throws(()=>validate(bad),ValidationError);
});
test("break-even reports null when monthly cloud cost cannot cover upkeep",()=>{
  const r=estimate({...base,users:0,storageGB:0,dataOutGB:0});assert.equal(r.breakEven.month,null);
});
