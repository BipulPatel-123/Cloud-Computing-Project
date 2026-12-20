import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimate,ValidationError} from "../lib/estimate.js";

const erp = JSON.parse(readFileSync(new URL("../docs/college-erp.json", import.meta.url)));

test("two saved demo workloads produce reproducible totals",()=>{
  const food=JSON.parse(readFileSync(new URL("../docs/food-delivery.json",import.meta.url)));
  const a=estimate(erp), b=estimate(food);
  assert.deepEqual(a.options.map(x=>x.total),[7060,11068,7900,75700,19333.33]);
  assert.equal(b.options[0].total-a.options[0].total,1800);
  assert.equal(b.recommendation.deployment,"Private");
  assert.equal(b.recommendation.monthlyCost,8860);
  assert.equal(a.recommendation.monthlyCost,7900);
  assert.equal(a.mixed.total,5908);
});
test("standard application pricing follows the SaaS user count",()=>{
  const r=estimate({...erp,standardApp:true});
  assert.equal(r.recommendation.referencePlan,"saas");
  assert.equal(r.recommendation.monthlyCost,75700);
});
