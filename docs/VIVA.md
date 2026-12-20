# CloudWise viva practice

**Why does College ERP recommend PaaS when on-demand IaaS is cheaper?**

The custom application needs no OS access. A managed runtime reduces operating work. The standard pricing table independently lists IaaS at ₹7,060 and PaaS at ₹7,900. The decision is whether that managed runtime is worth ₹840 per month.

**What happens at 08:00?**

Traffic rises from 125 to 260 requests per second. At a target of 70 per small VM, four are needed. Two are serving during the delay, so raw capacity is 200. Demand exceeds capacity by 60 requests per second.

**How can you explain one file in a minute?**

Open lib/estimate.js. Trace the input through validate, simulate, recommend and estimate. Then use the hourly table to point to the difference between a utilization target miss and a physical capacity breach.

**What if all 800 students open the page?**

Static files can be cached. Each estimate can run on a separate function. Loading saved lists creates database traffic. Measure response times, errors and database throughput before promising any concurrency limit.

**What is a small change you can demonstrate locally?**

Change the utilization target from 0.70 to 0.80 in a disposable copy. Restart the server. At 150 requests per second, a small VM pool now needs two instances instead of three. Restore the original value before running the official tests.
