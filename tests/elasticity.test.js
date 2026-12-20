import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimate,ValidationError} from "../lib/estimate.js";

const erp = JSON.parse(readFileSync(new URL("../docs/college-erp.json", import.meta.url)));

test("ERP demand above capacity is counted as a daily volume",()=>{
  const s=estimate(erp).simulations.iaas;
  assert.equal(s.rows[8].unservedRps,60);
  assert.equal(s.unservedRequests,(25+60+20)*3600);
  assert.ok(s.idealCost>=s.scaledCost);
  assert.equal(s.spareInstanceHours+s.idealInstanceHours,s.fixedHours);
});
test("a single-hour spike never creates an active peak after traffic drops",()=>{
  const traffic=Array(24).fill(1);
  traffic[10]=700;
  const r=estimate({...erp,traffic});
  assert.equal(r.simulations.iaas.peak,10);
  assert.equal(r.mixed.onDemandPeak,0);
  assert.equal(r.mixed.reserved,1);
  assert.equal(r.mixed.savingsVsOnDemand,1152);
});
