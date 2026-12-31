# CloudWise — Viva Preparation Guide (25 Questions + Code Walkthrough)

## Part A: 25 Likely Viva Questions & Simple Answers

### Cloud Service Models (IaaS, PaaS, SaaS)
1. **What is the difference between IaaS, PaaS, and SaaS?**
   - *IaaS* rents virtual hardware (VMs, storage, networks) — you manage the OS, runtime, and code (e.g., AWS EC2).
   - *PaaS* manages the servers and OS patching so you just deploy code (e.g., Render, Cloud Run).
   - *SaaS* delivers ready-to-use software in a browser (e.g., Google Workspace).
2. **Which service model does CloudWise itself use?**
   - CloudWise is built primarily on **PaaS / BaaS**: Vercel (frontend PaaS), Render (backend PaaS), and Supabase (managed PostgreSQL DBaaS + Auth + Storage).
3. **What is the Shared Responsibility Model?**
   - The cloud provider secures physical data centers, hardware, and networking ("security *of* the cloud"). Depending on IaaS/PaaS/SaaS, the customer handles OS patching, app code, secrets, and data access ("security *in* the cloud").
4. **When would you recommend IaaS over PaaS?**
   - When an app needs custom OS kernels, GPUs for AI/ML, legacy VM migrations, Kubernetes control, or strict network-level compliance.
5. **What is vendor lock-in and where is it highest?**
   - Vendor lock-in is the difficulty of migrating off a provider. It is highest in **SaaS**, moderate in **PaaS**, and lowest in **IaaS** (especially with Docker containers).

### Cloud Architecture & Deployment
6. **Why separate the frontend (Vercel) from the backend (Render)?**
   - Separation of concerns: static React assets serve instantaneously from a global CDN, while the Python FastAPI server handles business logic, validation, auth, and database access independently.
7. **What happens during a Render free-tier cold start?**
   - Render pauses free web services after 15 minutes of inactivity to save resources. The first request after sleep takes ~50–60 seconds to wake the container back up.
8. **Why does Supabase pause free projects after 7 days?**
   - Supabase reclaims compute on inactive free projects after 7 days without API/DB traffic. Data is preserved and can be resumed from the dashboard.
9. **What is CI/CD and how does CloudWise use it?**
   - Continuous Integration / Continuous Deployment automatically rebuilds and deploys the app whenever code is pushed to GitHub. Render also injects `RENDER_GIT_COMMIT` so `/health` always matches the live commit.
10. **What is the difference between horizontal and vertical scaling?**
    - *Vertical scaling* adds more CPU/RAM to one machine. *Horizontal scaling* adds more instances/replicas behind a load balancer.

### REST APIs & Backend (FastAPI)
11. **Why did you choose FastAPI instead of Flask?**
    - FastAPI offers automatic OpenAPI docs (`/docs`), strict Pydantic v2 input validation (returning clean HTTP `422` errors on bad inputs), and high performance with Python type hints.
12. **What is the purpose of `GET /health`?**
    - Monitoring tools and hackathon evaluators call `/health` to verify the server is running (HTTP 200) and inspect which problem number, roll number, and Git commit SHA are deployed.
13. **What is CORS and why is it needed?**
    - Cross-Origin Resource Sharing restricts browsers from letting one domain call another domain's API unless allowed. Our backend sets `CORS_ORIGINS` to explicitly permit our Vercel frontend URL.
14. **How do you prevent SQL injection?**
    - In local SQLite mode we use parameterized queries (`WHERE id = ?`). In Supabase mode we use PostgREST filters with strict typed Pydantic inputs — never string-concatenated SQL.
15. **What HTTP status codes does CloudWise return?**
    - `200` OK, `201` Created (register/report), `400` Bad Request, `401` Unauthorized (missing/invalid JWT), `404` Not Found (also returned when trying to access another user's record), `409` Conflict (duplicate email), and `422` Validation Error.

### Database & Security
16. **What tables are in the CloudWise database?**
    - `profiles`, `recommendations`, `cost_estimates`, and `reports`, linked by foreign keys (`user_id` referencing `profiles.id` with `ON DELETE CASCADE`).
17. **What is Row Level Security (RLS)?**
    - A PostgreSQL feature enabled on all our tables where policies like `auth.uid() = user_id` guarantee users can only select, insert, or delete their own rows.
18. **How are passwords protected?**
    - In Supabase mode, Supabase Auth hashes passwords safely. In local mode, we use salted `PBKDF2-SHA256` (200,000 iterations) with constant-time `hmac.compare_digest` checks.
19. **Why must `SUPABASE_SERVICE_ROLE_KEY` never be placed in the frontend?**
    - Browser code is publicly readable. The service role key bypasses RLS, so it lives strictly on the backend server environment variables, while the frontend only sees the safe `VITE_SUPABASE_ANON_KEY`.
20. **How does the dedicated evaluator account improve security?**
    - Instead of sharing a personal password or weakening authentication, we create a separate, limited-access test account solely for evaluators.

### Algorithms, Cost Estimation & Project Details
21. **Why use a rule-based recommendation engine instead of a paid LLM API?**
    - It costs $0, requires no API key, guarantees deterministic/repeatable results, runs in milliseconds, and lets us explain the exact point breakdown for every recommendation.
22. **Are your AWS, Azure, and GCP prices live provider quotes?**
    - No. They are clearly labeled *illustrative sample estimates* using documented unit rates (e.g., `$21.50/vCPU-mo`, `$0.08/GB storage-mo`, `$0.09/GB egress` after 10 GB free).
23. **How does the 12-month Scale Predictor work?**
    - User count compounds monthly by `(1 + r)^(m-1)`. Cost scales sub-linearly with an elasticity exponent of `0.65` to reflect realistic resource bin-packing efficiency.
24. **How do you keep the What-If Simulator fast when dragging sliders?**
    - The frontend mirrors the exact backend formula (`src/lib/cloudEngine.ts`) for instant 60fps UI updates, then calls `POST /api/calculate-cost` on the FastAPI backend when saving to the database.
25. **What is the difference between `ArchitectureCanvas` and `docs/architecture.png`?**
    - `docs/architecture.png` shows **CloudWise's own deployed architecture** (Vercel + Render + Supabase + GitHub). `ArchitectureCanvas` renders a **proposed architecture blueprint for the user's workload** based on whether IaaS, PaaS, or SaaS was recommended.

---

## Part B: Beginner-Friendly Code Walkthrough

- `backend/app/main.py`: Creates the FastAPI app, enables CORS, registers routes, and seeds the local evaluator account in local mode.
- `backend/app/config.py`: Loads environment variables via `.env` and implements `detect_commit_sha()` to read the real Git commit from Render/GitHub/local git.
- `backend/app/engine/recommender.py`: Adds explicit point weights for each of the 9 user inputs, calculates normalized match percentages, builds the 6-axis Cloud DNA profile, and returns full explanations.
- `backend/app/engine/cost_calculator.py`: Computes compute, storage, database, bandwidth, and traffic costs plus AWS/Azure/GCP multipliers, 12-month growth projections, and optimization tips.
- `backend/app/db/store.py`: Provides a unified interface supporting both **Supabase PostgreSQL/Storage** (cloud production) and **SQLite** (local offline dev/testing) while always isolating rows by `user_id`. Automatically detects both legacy Supabase JWT `service_role` keys (`Authorization: Bearer`) and newer `sb_secret_...` keys (`apikey` header only), and refuses to silently fall back to SQLite in production.
- `backend/app/routes/reports.py`: Generates downloadable HTML (with strict CSP `default-src 'none'; style-src 'unsafe-inline'` and HTML-escaped dynamic content), Markdown, and JSON reports owned exclusively by the authenticated user.
- `frontend/src/App.tsx`: Defines the 8 routes and wraps the app in `MotionConfig`, `ThemeProvider`, `AuthProvider`, and `ToastProvider`.
- `frontend/src/components/AppShell.tsx`: Provides the collapsible sidebar, Ctrl+K Command Palette, theme switcher, Smart Advisor slide-over, and live `/health` status dot.
- `database/migrations/001_initial_schema.sql`: Complete PostgreSQL schema, foreign keys, `updated_at` triggers, RLS policies (`profiles`: 2 policies, `recommendations`/`cost_estimates`/`reports`: 3 policies each), and private `cloudwise-reports` Storage bucket rules (`public = false`).

---

## Part C: Official Compliance & Known Limitations Checklist

- **Free-Tier Only:** Vercel Hobby + Render Free Web Service + Supabase Free (`ap-south-1` Mumbai), verified zero payment card required.
- **Cold Starts & Inactivity:** Render free web services sleep after 15 minutes of idle time (~50–60s cold start). Supabase pauses after 7 consecutive days with no DB activity.
- **Illustrative Pricing:** All AWS/Azure/GCP prices are sample educational estimates, not live API quotes.
- **Zero Paid AI APIs:** Cloud Match and Smart Advisor are 100% deterministic rule-based code.
- **Official Problem Handout:** Review the detailed course handout before checking any individual-work or 48-hour authorship declarations.
- **AI Assistance Disclosure:** ChatGPT was used for planning/prompt preparation; Antigravity was used for AI-assisted implementation, debugging, testing, UI development, security auditing, and documentation.
