# CloudWise — Demo and Viva Guide

This is a suggested practice script, not a recorded video or a declaration of authorship.

## Demo (2 to 3 minutes)

- **0:00–0:20:** Explain the problem: startup workloads need a suitable cloud model, predictable cost and elasticity. ABES Cloud prices are simulated; nothing is billed.
- **0:20–0:50:** Open the dashboard. Choose College ERP. Enter users, storage and data transfer. Show the traffic editor or switch to Food delivery. Click Calculate estimate.
- **0:50–1:15:** Explain the recommendation and separate compute/storage/transfer columns. Show all five options.
- **1:15–1:40:** Open Auto-scaling. Point out 70% target utilization, required and delayed active instances, fixed peak line, wasted capacity, savings and highlighted SLA breach hours.
- **1:40–2:05:** Save two workloads and open Compare scenarios. Show share URL and side-by-side differences.
- **2:05–2:30:** Show mixed plan, break-even chart and PDF export. Open /health and show the actual configuration and commit metadata.
- **2:30–2:45:** Explain the architecture: browser → stateless Vercel API → Supabase PostgreSQL (once configured). Mention AI assistance accurately.

## Viva practice questions

1. **What is IaaS?** Infrastructure such as VMs; users manage OS and application configuration.
2. **What is PaaS?** A managed application platform where the provider manages runtime and infrastructure.
3. **What is SaaS?** A ready-to-use application delivered as a service.
4. **What is elasticity?** Increasing and decreasing allocated resources as demand changes.
5. **Why 70% utilization?** It reserves headroom, so the model provisions more capacity than average demand.
6. **For 180 req/s on a 100 req/s VM, how many instances?** ceil(180 / (100 × 0.7)) = 3.
7. **Why are some hours SLA breaches?** Scale-up capacity arrives one hour after requested; traffic can exceed actual capacity.
8. **Why are reserved VMs charged even when idle?** Reservations commit capacity for all 720 monthly hours at a 40% discount.
9. **Why is the backend stateless?** Inputs enter requests, calculations return responses, and scenarios persist in the database, not the server instance.
10. **Why does a cloud deployment use Supabase?** It persists scenario data independently of server restarts; API access uses server-only credentials and guest ownership tokens.
11. **What happens at 800 concurrent users?** Static assets cache; functions scale out; database/API quotas and cold starts may limit performance. This package was not load-tested at 800 users.
12. **How can you change the utilization target?** Edit `lib/config.js`, change targetUtilization and rerun tests (only modify and deploy if permitted). Explain changed expected values rather than submitting fabricated historical commits.
13. **How does mixed pricing work?** Iterate every eligible number of reserved VMs and add on-demand for active load above that base; pick the minimum monthly cost.
14. **Why no separate on-premise data-out and storage fees?** The fictional rate card gives no on-premise price for those components; they are set to zero with a visible assumption.
15. **What is the difference between a recommendation and the least expensive model?** Recommendations use requirements and security rules; cheapest estimates are financial only.
16. **What is a shared scenario?** A stored workload snapshot with an opaque ID, accessible by link. The guest token is needed to list or delete one's own scenarios.

## Before sharing or submitting
- Verify faculty authorization if the deadline has passed.
- Use a real roll number and actual Git commit SHA; never alter dates or invent commit history.
- Record your own video demonstrating the app you understand.
- Fill any missing live links and cloud account information with verified details.
- Disclose AI tools accurately.
