import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {estimate,ValidationError} from "../lib/estimate.js";

const erp = JSON.parse(readFileSync(new URL("../docs/college-erp.json", import.meta.url)));

test("malformed names cannot become database records",()=>{
  for(const name of [[],{},123,"  ","a".repeat(81),"line\nbreak","nul\0byte"])
    assert.throws(()=>estimate({...erp,name}),ValidationError);
  assert.equal(estimate({...erp,name:" A "}).workload.name,"A");
});
test("reject sparse traffic arrays and non-string VM selections",()=>{
  const traffic=erp.traffic.slice();
  delete traffic[7];
  assert.throws(()=>estimate({...erp,traffic}),ValidationError);
  assert.throws(()=>estimate({...erp,vmSize:["small"]}),ValidationError);
});
