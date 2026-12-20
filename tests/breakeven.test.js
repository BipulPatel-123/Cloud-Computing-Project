import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimate,ValidationError} from "../lib/estimate.js";

const erp = JSON.parse(readFileSync(new URL("../docs/college-erp.json", import.meta.url)));

test("on-premise must be strictly cheaper after a full month",()=>{
  const r=estimate({...erp,traffic:Array(24).fill(1),storageGB:3636,dataOutGB:0});
  const b=r.breakEven;
  assert.equal(b.cloudMonthly,9000);
  assert.equal(b.month,41);
  assert.equal(b.points[40].cloud,b.points[40].onPrem);
  assert.ok(b.points[41].cloud>b.points[41].onPrem);
});
test("a future crossover can fall beyond the plotted sixty months",()=>{
  const b=estimate(erp).breakEven;
  assert.ok(b.month>60);
  assert.equal(b.points.length,61);
  assert.ok(b.points.every(x=>x.onPrem>x.cloud));
});
