# CloudWise — Cloud Service Model & Cost Advisor

## 1. Project overview
- **Project:** CloudWise
- **Student:** Fill in your name only when preparing your own documentation.
- **Roll number:** Set your roll number in `.env` and complete this field yourself.
- **Problem:** 2 — CloudWise, Fundamental Cloud Computing (25VA302).
- **Summary:** Compare cloud models, calculate monthly costs, and simulate elastic scaling for workloads.

This is an AI-assisted **learning implementation**. The project owner reports an updated deadline of midnight at the end of 23 December 2026 (00:00 IST on 24 December). Faculty confirmation is pending. The live application runs on Vercel with Supabase storage.

## 2. System parameters

All calculation parameters and the fictional rate card are in `lib/config.js`.

| Parameter | Value |
|---|---:|
| Target utilization | 70% |
| Minimum instances | 1 |
| Scale-up delay | 1 hour |
| Simulation duration | 24 hours |
| Month | 30 days / 720 hours |
| IaaS small (2 vCPU / 4 GB RAM) | ₹4/hour, 100 req/s |
| IaaS medium (4 vCPU / 8 GB RAM) | ₹8/hour, 200 req/s |
| IaaS large (8 vCPU / 16 GB RAM) | ₹16/hour, 400 req/s |
| Reserved IaaS | 40% discount, charged for all 720 hours |
| PaaS | ₹6/hour, 150 req/s |
| SaaS | ₹150/user/month, unlimited capacity |
| On-premise | ₹240,000 per 400 req/s server / 36 months + ₹3,000 monthly upkeep |
| Storage | ₹2/GB-month |
| Transfer out | ₹5/GB |

Required instances = max(1, ceil(requests per second / (instance capacity × 0.70))).

**Explicit implementation assumptions:** the input daily curve repeats for 30 days; hour 0 begins provisioned to its requirements; scale-down is immediate, while new capacity becomes available in the next hour. On-demand IaaS and PaaS are billed for active instance-hours, including during a breach. Lower cost may therefore come with an SLA trade-off. A breach is demand above active physical capacity, while demand above 70% but below physical capacity is a target miss. Reserved IaaS has enough capacity for the peak and is charged all month. All cloud options include the stated storage and data-out fees, because the rate card does not specify inclusions. On-premise has no separately stated storage/transfer rate, so those columns are zero rather than invented. On-premise fixed peak sizing uses the same 70% planning threshold. The break-even chart uses cash purchase plus upkeep (not amortization) and returns the first full month where on-premise is strictly cheaper than the lowest of the four standard cloud costs. It shows months 0–60 and reports a crossover beyond the visible range. The threshold, pricing and input validation are separate from the recommendation logic.

## 3. Technical architecture

![CloudWise architecture](docs/architecture.png)

| Layer | Technology | Cloud service and model | Why |
|---|---|---|---|
| UI | HTML, CSS, JavaScript, Canvas | Vercel static hosting / PaaS | Static assets distributed independently of backend |
| Backend | Node.js serverless REST handlers | Vercel functions / PaaS | Stateless on-demand compute; same-origin REST |
| Database | PostgreSQL, Supabase REST | Supabase managed DB / PaaS (DBaaS) | Durable scenarios; server-only service role |
| Object storage | Not needed | None | No uploaded files |
| Source | GitHub | SaaS | Version control and deployment integration |

A single config file supplies the cost engine. The frontend sends validated JSON to the API; the API calculates the recommendation, costs, and hourly simulated allocations. A separate scenario API reads/writes the durable cloud database. The guest workspace uses a random browser token, hashed on the server; it is not a full account or sign-in. The token grants list/save/delete access to that workspace only. Scenario UUID share links are intentionally viewable without a token, so use fictional, non-sensitive workload names and inputs. Clearing browser storage loses the saved list token, but the share URLs remain usable.

Local development uses `.data/scenarios.json` only so the program works offline without creating an account. The backend rejects missing database configuration in Vercel rather than silently relying on ephemeral disk. On cloud deployment no persistent state lives inside the compute instance.

## 4. Proof of zero cost

The project uses Vercel Hobby, Supabase Free and a public GitHub repository. The dashboard figures come from an invented rate card. Calculations provision zero real VMs. PDF generation happens locally in the browser.

The deployment owner must verify account billing and any no-card declaration personally. Do not include receipts containing personal details or credentials in this public repository.

## 5. Scaling to 800 users

Static files can be cached and distributed by the host. The backend performs an O(24) calculation for each plan and a finite search for the mixed plan; computation is small and stateless, so serverless instances can execute requests concurrently without sharing memory. Cold-start latency and free function limits are possible bottlenecks. Database requests for simultaneous saves/lists may hit connection, throughput, or rate limits before the simple estimate API exhausts compute. Supabase REST avoids creating one direct PostgreSQL connection per browser and has an index on owner and creation time. The server limits normal workspaces to 100 saved rows, but a public guest API still needs platform-level abuse controls and stricter multi-user authorization for a production launch. At larger scale use rate limiting, caching, pagination, database connection pooling, and monitored autoscaling; actual 800-user load has not been benchmarked.

## 6. Setup and API

### Run locally (Windows / macOS / Linux)

1. Extract the ZIP and open the `CloudWise` folder in VS Code.
2. Install Node.js 22+ (if already installed, no need to reinstall). Confirm with `node -v`.
3. In the VS Code terminal, run:

   ```bash
   npm start
   ```

   This project has **zero npm dependencies**. No mandatory `npm install` step.
4. Open **http://localhost:3000/**. Use the default workload, calculate, edit the form, save two scenarios, compare them, and export a report.
5. Open **http://localhost:3000/health** to check the API.
6. Run `npm test` for the automated suite. Press Ctrl+C in the running terminal to stop the app.
7. Optional: copy `.env.example` to `.env` (PowerShell: `Copy-Item .env.example .env`), set your real roll number, and restart. `.env` is ignored by Git.

If port 3000 is in use, set `PORT=3001` in `.env`, restart, then open http://localhost:3001/.

### Configure the approved cloud database (only if authorized to deploy)

1. Create or use a **free Supabase** project, with no card and no paid upgrade.
2. Open the SQL editor and execute the contents of `supabase/schema.sql`. This creates the scenarios table, an index and row-level security with no public client policies.
3. The backend needs the project URL and server-side service-role key. Set these in your local `.env` or the hosting provider's encrypted environment settings. **Do not paste keys into public source, the browser, or chat.**
4. Restart locally and verify a saved scenario still works after a server restart. The top status will indicate Cloud database.
5. If faculty permits a new submission or this is for portfolio learning, connect an authorized public GitHub repository to Vercel Hobby. Import the project root and use the included `vercel.json`. The static `public/` directory and `api/` handlers are prepared for this setup. Configure the three project environment variables below. Follow these steps for a separate deployment.
6. Verify the generated frontend URL, `/health`, `/api/estimate`, and a saved share link from a second browser. Check the official class announcement before submitting for assessment.

### Environment variables

| Name | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project base URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only database credential |
| `ROLL_NO` | Your actual university roll number, required for student health metadata |
| `PORT` | Local listen port, default 3000 |
| `COMMIT_SHA` | Optional real commit when deployed outside Vercel (never fabricate) |
| `VERCEL_GIT_COMMIT_SHA` | Supplied by Git-connected Vercel deployment, not set manually |
| `CLOUDWISE_LOCAL_DB` | Optional local test database path |

### REST API

All endpoints use JSON responses. Same-origin API requests keep secrets in the backend.

| Method | Route | Description |
|---|---|---|
| GET | /health | Roll number, problem, actual commit if available, database mode |
| GET | /api/config | Fictional rates and simulation parameters |
| POST | /api/estimate | Validated workload → recommendations, five itemized costs, two simulations, mixed plan, break-even |
| POST | /api/scenarios | Save workload and return its ID (requires workspace token) |
| GET | /api/scenarios | List current workspace's latest 100 scenarios (requires workspace token) |
| GET | /api/scenarios?id=UUID | Load a shareable scenario (public by link) |
| DELETE | /api/scenarios?id=UUID | Delete scenario if owned by workspace token |
| GET | /scenario/UUID | Open shareable scenario in frontend |

For list/save/delete use `X-Workspace-Token: <random UUID>`; the UI creates one securely and stores it in your browser. A saved scenario is a snapshot of input, not an editable shared record. Recalculate to save a new snapshot.

Sample POST /api/estimate body (all fields included):

```json
{
  "name": "College ERP",
  "users": 500,
  "traffic": [25,20,15,15,20,35,60,125,260,420,310,265,220,180,290,340,230,145,105,75,55,40,30,25],
  "storageGB": 50,
  "dataOutGB": 120,
  "vmSize": "small",
  "osControl": false,
  "campusData": false,
  "standardApp": false,
  "sharedInstitutions": false
}
```

Response includes `workload`, `recommendation`, `options` (each has compute, storage, transfer, total), `cheapest`, `simulations.iaas`, `simulations.paas`, `mixed`, `breakEven`, and `summary`. Each simulation includes hourly needed/active/fixed instances, capacity, SLA breach flags, instance-hours, fixed vs scaled costs, savings, waste, and breach hours. Invalid inputs return 400; missing guest token returns 401; wrong method 405; missing/not owned scenarios 404; workspace full 409; storage service problems 503.

Example PowerShell request (while app is running):

```powershell
$body = @{
  name = "Steady API test"
  users = 10
  traffic = @(70) * 24
  storageGB = 5
  dataOutGB = 20
  vmSize = "small"
  osControl = $false
  campusData = $false
} | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:3000/api/estimate" -Method Post -ContentType "application/json" -Body $body
```

### Repository structure

```text
CloudWise/
├── public/          # UI (index.html, styles.css, app.js)
├── api/             # Serverless handlers; reused by local server
├── lib/             # Config, estimate logic, validation and persistence
├── supabase/        # PostgreSQL schema
├── tests/           # Automated unit and API integration tests
├── docs/            # Architecture diagram, demo/viva guide
├── .env.example     # Environment names only
├── .gitignore
├── package.json
├── server.js        # Local Node HTTP server
├── vercel.json      # Cloud routing configuration
└── README.md
```

## 7. Important links

- [CloudWise production dashboard](https://cloud-computing-project-theta.vercel.app/)
- [Live health endpoint](https://cloud-computing-project-theta.vercel.app/health)
- [GitHub source](https://github.com/BipulPatel-123/Cloud-Computing-Project)
- [Architecture diagram](docs/architecture.png)
- Evaluators can use guest mode without a login. Save both workloads in the same browser to compare them.
- The portfolio branch contains post-deployment work. Production was verified at commit `fed13a6`.

### Demo and review materials

- [Narrated demo transcript with timestamps](docs/DEMO_TRANSCRIPT.md)
- [Worked viva questions](docs/VIVA.md)
- [Manual acceptance checks](docs/TEST_PLAN.md)
- [Deployment troubleshooting](docs/OPERATIONS.md)
- [Data handling](docs/PRIVACY.md)
- Sample API requests for [College ERP](docs/college-erp.json) and [Food delivery](docs/food-delivery.json)

## 8. Declaration

ChatGPT generated substantial parts of the application, tests, diagrams, documentation and demo. It also assisted with debugging, repository updates and deployment checks. The project owner configured Vercel and Supabase in their dashboards. The portfolio updates were prepared after the original 20 December deadline. This record makes no claim of independent authorship or submission eligibility.

## Verification and limitations

- Local engine and API test suite covers official rates, minimum instances, delayed scaling, SLA vs target misses, mixed plans, decision rules, validation, break-even and durable local scenario CRUD.
- Browser preview verified the dashboard, traffic templates, two saved scenarios, comparison, and scaling chart.
- Three bonus features implemented: break-even graph, exhaustive mixed plan optimization, and client-generated PDF report. Optional natural-language AI form fill was not added.
- Production checks at fed13a6 included a successful health response and create, read and delete of a temporary Supabase scenario. Quotas, large-scale security and 800 concurrent users remain untested.
