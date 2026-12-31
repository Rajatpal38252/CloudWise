# CloudWise — Cloud Service Model and Cost Advisor

> **Architect Smarter. Scale Better. Spend Wisely.**  
> Cloud Hackathon 2026 · Problem 2 · Fundamental Cloud Computing (`25VA302`) · Department: CSE 2

CloudWise is a full-stack cloud advisory platform built to demonstrate core cloud computing concepts through a transparent **IaaS / PaaS / SaaS recommendation engine**, **illustrative multi-cloud cost calculator**, **interactive architecture builder**, and **secure report generator** — using exclusively free-tier, no-credit-card cloud services and zero paid AI APIs.

---

## Key Features

- **Cloud DNA Profiler & Cloud Match Engine:** Multi-step interactive wizard evaluating 9 workload parameters using transparent deterministic rule-based scoring. Generates a 6-axis radar chart, animated circular match rings, pros/cons, and expandable point-by-point score breakdowns.
- **Real-Time What-If Cost Simulator & Budget Radar:** Adjust active users, vCPU, RAM, storage, database tier, bandwidth, budget, and growth rate to immediately see monthly/annual costs, budget utilization gauge, breakdown donut, **illustrative AWS vs Azure vs Google Cloud comparisons**, side-by-side scenario pinning, and a **12-Month Scale Predictor**.
- **Interactive Cloud Architecture Builder:** Drag, zoom, inspect, reset, and export PNG blueprints of the *proposed* user architecture using React Flow (clearly distinguished from CloudWise's own deployed stack).
- **IaaS vs PaaS vs SaaS Comparison Dashboard:** Radar/bar charts, shared responsibility breakdowns, use cases, and responsive comparison matrix served from `GET /api/service-models`.
- **CloudWise Smart Advisor:** Slide-over rule-based contextual assistant (zero paid AI APIs) plus **Ctrl+K Command Palette**.
- **Authentication, History & Reports:** Secure registration/login/logout, protected dashboard with real user metrics (zero fabricated stats), strict per-user data isolation (RLS in Supabase, `user_id` filtering in SQLite), and downloadable **HTML (Print to PDF)**, **Markdown**, and **JSON** reports.
- **Dark / Light Theme:** Deep space navy (`#070B14`) dashboard surfaces (`#101827`) with electric cyan (`#00D9FF`) and violet (`#8B5CF6`) accents, Space Grotesk + Inter typography, persistent preference, and `prefers-reduced-motion` support.

---

## Architecture Diagram

![CloudWise Deployed Architecture](docs/architecture.png)

- PDF Export: [`docs/architecture.pdf`](docs/architecture.pdf)
- Editable Mermaid source: [`docs/architecture.mmd`](docs/architecture.mmd)

## Live Deployment

- **Frontend (Vercel Hobby):** https://cloud-wise-mauve.vercel.app/
- **Backend REST API (Vercel Hobby Python / FastAPI):** https://cloudwise-api-one.vercel.app
- **Public Health Endpoint (`GET /health`):** https://cloudwise-api-one.vercel.app/health
- **Public GitHub Repository:** https://github.com/Rajatpal38252/CloudWise

---

## Technology Stack (All Free-Tier, No Credit Card Verified)

| Layer | Technology | Hosting / Service |
| --- | --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, React Flow, Lucide | **Vercel Hobby** (free, no card required) |
| Backend | Python 3.12, FastAPI, Pydantic v2, PyJWT, httpx | **Render Free Web Service** (free, no card required) |
| Database / Auth / Storage | PostgreSQL (RLS), JWT Auth, Private Storage Bucket (`cloudwise-reports`) | **Supabase Free Tier** (free, no card required) |
| Local Dev Mode | Automatic zero-config SQLite + PBKDF2-SHA256 + HS256 JWT fallback | Local machine |
| Version Control & CI/CD | GitHub Public Repository | GitHub |

---

## Repository Structure

```text
CloudWise/
├── frontend/               # React + TypeScript + Vite + Tailwind app
├── backend/                # FastAPI REST API, rule engine, cost calculator, pytest suite
├── database/               # Supabase PostgreSQL migration (001_initial_schema.sql) & RLS
├── docs/
│   ├── architecture.png    # Generated submission architecture diagram
│   ├── architecture.mmd    # Editable Mermaid diagram source
│   ├── deployment-guide.md # 10-step free-tier deployment guide
│   ├── demo-script.md      # 2m 45s timed demo video script
│   ├── viva-guide.md       # 25 viva Q&As + beginner-friendly code walkthrough
│   ├── pricing-assumptions.md
│   └── submission-package.md
├── .gitignore
├── .env.example
├── LICENSE
└── README.md
```

---

## Local Installation & Running

### 1. Backend (FastAPI — zero-config local SQLite mode)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
- API Docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

Run backend tests:
```bash
pytest -v
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
- App URL: `http://localhost:5173` (Vite automatically proxies `/api` and `/health` to `http://127.0.0.1:8000`.)

---

## REST API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Returns `{ status: "ok", roll_no, problem: 2, commit }` |
| `POST` | `/api/auth/register` | Public | Register a new user account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive Bearer JWT |
| `POST` | `/api/auth/logout` | Public | Sign out (client clears token) |
| `GET` | `/api/auth/me` | Required | Current authenticated user profile |
| `POST` | `/api/recommend` | Optional* | Cloud DNA & deterministic IaaS/PaaS/SaaS scoring (*saves if logged in) |
| `POST` | `/api/calculate-cost` | Optional* | Illustrative cost breakdown & 12-month forecast (*saves if logged in) |
| `GET` | `/api/service-models` | Public | Structured IaaS/PaaS/SaaS comparison metadata |
| `GET` | `/api/dashboard-summary` | Required | Real saved metrics for authenticated user |
| `GET` | `/api/history` | Required | Saved recommendations, cost estimates, and reports |
| `POST` | `/api/reports` | Required | Generate & persist HTML, Markdown, or JSON report |
| `GET` | `/api/reports/{id}/download` | Required | Download generated report (owner only) |

---

## Mandatory `/health` Response Format

```json
{
  "status": "ok",
  "roll_no": "ACTUAL_UNIVERSITY_ROLL_NUMBER",
  "problem": 2,
  "commit": "ACTUAL_GITHUB_COMMIT_SHA"
}
```
Set `STUDENT_ROLL_NO` in your Render environment variables. The `commit` value is read automatically from `RENDER_GIT_COMMIT` (or `GIT_COMMIT_SHA` / `GITHUB_SHA` / local `git rev-parse`). No fake hashes are ever returned.

---

## Recommendation Algorithm & Cost Formulas

- **Recommendation Engine (`backend/app/engine/recommender.py`):** Evaluates 9 explicit factors (application type, expertise, control, scalability, traffic pattern, security posture, expected users, budget, storage). Each factor adds fixed deterministic weights to `IaaS`, `PaaS`, and `SaaS`. Percentages are scaled against the theoretical max (`186.0`).
- **Cost Calculator (`backend/app/engine/cost_calculator.py`):** Uses documented **illustrative sample rates** (not live quotes). See [`docs/pricing-assumptions.md`](docs/pricing-assumptions.md) for the full table, multipliers, and Scale Predictor formula.

---

## Deployment & Known Free-Tier Limitations

See the full 10-step guide in [`docs/deployment-guide.md`](docs/deployment-guide.md).

- **Render Free Web Service:** Sleeps after 15 minutes of inactivity (~50–60s cold start).
- **Supabase Free Tier:** Pauses after 7 consecutive days of complete inactivity; 500 MB DB limit.
- **Vercel Hobby:** Non-commercial/personal use only; pauses if bandwidth cap is reached (never charges).

---

## Screenshots

| Landing Page | Dashboard |
| :---: | :---: |
| ![Landing Page](docs/screenshots/01-landing-page.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |

| Cloud DNA & Match Engine | Interactive Architecture Builder |
| :---: | :---: |
| ![Cloud DNA Results](docs/screenshots/03-cloud-dna-results.png) | ![Architecture Builder](docs/screenshots/04-architecture-builder.png) |

| What-If Cost Simulator | 12-Month Scale Predictor |
| :---: | :---: |
| ![Cost Simulator](docs/screenshots/05-cost-simulator.png) | ![Scale Predictor](docs/screenshots/06-scale-predictor.png) |

| Model Comparison | History & Reports |
| :---: | :---: |
| ![Model Comparison](docs/screenshots/07-model-comparison.png) | ![History & Reports](docs/screenshots/08-history-reports.png) |

| About & Live `/health` | Mobile View (`375px`) |
| :---: | :---: |
| ![About & Health](docs/screenshots/09-about-health.png) | ![Mobile Dashboard](docs/screenshots/10-mobile-dashboard.png) |

---

## AI Assistance Disclosure

AI coding assistance was used to help architect, implement, test, and document CloudWise. All external pricing numbers are labeled illustrative sample estimates, no live provider quotes are fabricated, and the deployed application uses **zero paid AI APIs**. Final deployment, account creation, and viva explanation remain the student's responsibility.

---

## License

MIT License — see [`LICENSE`](LICENSE).
