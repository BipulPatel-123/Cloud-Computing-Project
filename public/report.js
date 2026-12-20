// Small, dependency-free ASCII PDF with text content and two pages.
export function buildPDF(r){
  const num=n=>new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(n);
  const hour=n=>String(n).padStart(2,"0")+":00";
  const cash=n=>"INR "+num(n);
  const clean=s=>String(s).normalize("NFKD").replace(/[^\x20-\x7e]/g," ").replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");
  const page=(title,lines)=>{
    let out="0.10 0.14 0.25 rg\nBT /F1 25 Tf 45 790 Td ("+clean(title)+") Tj ET\n";
    let y=755;
    for(const [size,line] of lines){
      const words=String(line).split(" ");let part="";
      for(const word of words){if((part+" "+word).length>Math.floor(1040/size)&&part){out+="BT /F1 "+size+" Tf 45 "+y+" Td ("+clean(part)+") Tj ET\n";y-=size+6;part=word;}else part+=(part?" ":"")+word;}
      out+="BT /F1 "+size+" Tf 45 "+y+" Td ("+clean(part)+") Tj ET\n";y-=size+8;
    }return out;
  };
  const w=r.workload,s=r.simulations.iaas;
  const p1=page("CloudWise | Scenario report",[
    [14,w.name],[10,"Generated "+new Date().toLocaleString()+" | Fictional ABES Cloud pricing"],[12,"WORKLOAD"],[11,w.users+" users | "+w.storageGB+" GB storage | "+w.dataOutGB+" GB data-out | "+w.vmSize+" VM"],[11,"Peak: "+r.summary.peakRps+" req/s | Average: "+r.summary.avgRps+" req/s"],[12,"RECOMMENDATION"],[13,r.recommendation.service+" / "+r.recommendation.deployment+" cloud"],[11,r.recommendation.serviceReason],[11,r.recommendation.deploymentReason],[12,"MONTHLY COST (30 DAYS)"],
    ...r.options.map(o=>[10,o.label+": "+cash(o.total)+" | compute "+cash(o.compute)+" | storage "+cash(o.storage)+" | transfer "+cash(o.transfer)]),
    [11,"Lowest estimate: "+r.cheapest.label+" - "+cash(r.cheapest.total)],[12,"MIXED PLAN"],[11,r.mixed.reserved+" reserved, "+r.mixed.onDemandPeak+" peak on-demand | "+cash(r.mixed.total)],[10,"Estimates are simulations, not real cloud charges."]]);
  const p2=page("CloudWise | Elasticity analysis",[
    [12,"IaaS monthly fixed compute: "+cash(s.fixedCost)],[12,"IaaS monthly active compute: "+cash(s.scaledCost)],[12,"Savings: "+cash(s.savings)+" ("+s.savingsPercent+"%)"],[11,"Fixed waste: "+s.fixedWastePercent+"% | Scaled waste: "+s.scaledWastePercent+"%"],[11,"SLA breach hours: "+(s.breachHours.map(hour).join(", ")||"None")],[12,"HOURLY TRAFFIC / REQUIRED / ACTIVE / FIXED"],
    ...s.rows.map(x=>[9,hour(x.hour)+"     "+x.rps+" req/s     "+x.needed+"     "+x.allocated+"     "+x.fixed+(x.breach?"     SLA breach":"")]),
    [11,"Break-even: "+(r.breakEven.month===null?"None at current rates":"Month "+r.breakEven.month)+" versus "+r.breakEven.cloudLabel],[10,"70% target; scale-up takes one hour. Storage and transfer apply to cloud options."]]);
  const objects=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R 5 0 R] /Count 2 >>","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 7 0 R >> >> /Contents 4 0 R >>","<< /Length "+p1.length+" >>\nstream\n"+p1+"endstream","<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 7 0 R >> >> /Contents 6 0 R >>","<< /Length "+p2.length+" >>\nstream\n"+p2+"endstream","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let pdf="%PDF-1.4\n";const offsets=[0];objects.forEach((o,i)=>{offsets.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+o+"\nendobj\n";});const xref=pdf.length;pdf+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(x=>String(x).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
  return pdf;
}
