# CloudWise narrated demo

Local recording of the application at fed13a6. AI-generated narration.

## 00:00  CloudWise  /  College ERP

CloudWise compares five ways to host a college application. This local demonstration uses the fictional rates from the A B E S cloud assignment.

## 00:10  Traffic across the day

The college portal receives most requests during class hours. Each of these twenty four inputs represents average requests per second for one hour.

## 00:20  What does this workload need?

This scenario has five hundred users, fifty gigabytes of storage, and a hundred and twenty gigabytes of outbound traffic per month.

## 00:30  Service and deployment

A custom application without operating system control can use a managed platform. With no campus data restriction, the advisor suggests public cloud.

## 00:40  Five monthly estimates

On demand infrastructure costs seven thousand and sixty rupees. Storage adds one hundred rupees, and outgoing traffic adds six hundred to the compute bill.

## 00:50  Reserved base load

The mixed plan reserves one machine and buys additional capacity during peaks. This brings the monthly estimate down to five thousand nine hundred and eight rupees.

## 01:00  Elasticity and demand

The purple line shows required machines. Green shows active machines. Keeping six machines running all day would waste capacity during quiet hours.

## 01:10  Why a breach occurs

At eight in the morning, demand jumps to two hundred and sixty requests per second. Two active machines can serve two hundred. Extra machines arrive an hour later.

## 01:20  Break-even over time

The chart compares cumulative cloud payments with buying servers and paying for upkeep. The initial hardware purchase makes a big difference in the early months.

## 01:30  A second workload

Switching to food delivery produces a different pattern. Evening demand peaks at six hundred and fifty requests per second, so the projected compute bill increases.

## 01:40  Saved workloads

Both workloads are saved in this test workspace. Each has a unique share link. On the deployed application, the backend stores these snapshots in Supabase.

## 01:50  Compare scenarios

With equal storage and user counts, food delivery costs eighteen hundred rupees more each month for on demand infrastructure. The traffic curve explains the difference.

## 02:00  Explain the decision

The rules page explains how operating system access, ready made software, campus data restrictions, and shared governance determine the recommended cloud model.

## 02:10  Export a report

The exported report records monthly costs and hourly capacity. CloudWise runs on Vercel with a stateless Node backend. Chat G P T assisted with development and this demonstration.
