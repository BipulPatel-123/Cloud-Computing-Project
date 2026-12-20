import test from "node:test";
import assert from "node:assert/strict";
import {buildPDF} from "../public/report.js";
import {estimate} from "../lib/estimate.js";

test("report produces a two-page PDF with valid cross-reference offsets",()=>{
  const r=estimate({name:"PDF Test (ERP)",users:80,storageGB:50,dataOutGB:30,traffic:Array(24).fill(100),osControl:false,campusData:false,vmSize:"small"});
  const pdf=buildPDF(r);
  assert.ok(pdf.startsWith("%PDF-1.4"));
  assert.match(pdf,/\/Count 2/);
  const offset=Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(offset,offset+4),"xref");
  const entries=pdf.slice(offset).split("\n").slice(3,10);
  entries.forEach((entry,i)=>assert.ok(pdf.slice(Number(entry.slice(0,10))).startsWith((i+1)+" 0 obj")));
  assert.ok(pdf.includes("MONTHLY COST"));
  assert.ok(pdf.includes("HOURLY TRAFFIC"));
});
