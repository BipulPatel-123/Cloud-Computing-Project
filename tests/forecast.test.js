import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimate,ValidationError} from "../lib/estimate.js";

const erp = JSON.parse(readFileSync(new URL("../docs/college-erp.json", import.meta.url)));

test("a uniform workload peaks every hour",()=>{
  const r=estimate({...erp,traffic:Array(24).fill(70)});
  assert.equal(r.summary.dailyRequests,6048000);
  assert.deepEqual(r.summary.peakHours,Array.from({length:24},(_,i)=>i));
});
test("capacity thresholds hold at and immediately above the target",()=>{
  for(const [vmSize,target] of [["small",70],["medium",140],["large",280]]){
    for(const [load,count] of [[target,1],[target+0.01,2]]){
      const r=estimate({...erp,vmSize,traffic:Array(24).fill(load)});
      assert.equal(r.simulations.iaas.peak,count);
    }
  }
});
