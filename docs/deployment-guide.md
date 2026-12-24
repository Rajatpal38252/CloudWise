# CloudWise — Free-Tier Deployment Guide (No Credit Card Required)

## Verified Free-Tier Platforms (2026)

| Layer | Platform | Card Required? | Important Free-Tier Limitations |
| --- | --- | --- | --- |
| Frontend | **Vercel (Hobby)** | **No** | Personal/non-commercial use only; 100 GB Fast Data Transfer/mo; auto-pauses instead of charging. |
| Backend | **Render (Free Web Service)** | **No** | Spins down after **15 minutes of inactivity** (~50–60s cold start on first request). |
| Database, Auth & Storage | **Supabase (Free Tier)** | **No** | 500 MB DB, 50,000 MAU, 5 GB egress; auto-pauses after **7 consecutive days of complete inactivity**. |
| Source & CI/CD | **GitHub (Public Repo)** | **No** | Free public hosting, auto-deploy webhooks, and real commit SHA tracking. |

> **Hackathon 7-Day Availability Tip:** Since evaluators will check your deployment for at least 7 days after submission (27 Dec 2026), visit your deployed frontend and `/health` URL once every 2–3 days during grading week so Supabase does not pause due to 7 days of inactivity!

---

## Step-by-Step Deployment Instructions

### 1. Create the Public GitHub Repository
1. Go to https://github.com/new and create a **Public** repository named `CloudWise` (do **not** commit `.env` or any secrets).
2. Locally inside the `CloudWise/` folder:
   ```bash
   git init
   git add .
   git commit -m "Initial CloudWise full-stack implementation"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/CloudWise.git
   git push -u origin main
   ```

### 2. Configure Supabase
1. Sign up at https://supabase.com (no credit card required).
2. Create a new project (choose a nearby region such as Mumbai `ap-south-1` or Singapore `ap-southeast-1`).
3. Wait ~2 minutes for provisioning, then open **Project Settings → API** and record:
   - `Project URL` (`SUPABASE_URL`)
   - `anon public` key (`SUPABASE_ANON_KEY`)
   - `service_role` key (`SUPABASE_SERVICE_ROLE_KEY`) — **backend ONLY, never put in frontend!**
4. Under **Project Settings → JWT Settings** (or API keys), copy the `JWT Secret` (`SUPABASE_JWT_SECRET`).

### 3. Create Database Tables, RLS Policies & Storage Bucket
1. In Supabase Dashboard, open **SQL Editor → New Query**.
2. Paste the entire contents of `database/migrations/001_initial_schema.sql`.
3. Click **Run**. This creates:
   - `profiles`, `recommendations`, `cost_estimates`, `reports` tables
   - Foreign keys, indexes, and automatic `updated_at` triggers
   - Auto-profile creation trigger on `auth.users` signup
   - Strict **Row Level Security (RLS)** policies (`auth.uid() = user_id`)
   - Private `cloudwise-reports` Storage bucket with per-user folder policies.

### 4. Deploy the FastAPI Backend on Render
1. Sign up at https://render.com using your GitHub account (no credit card required).
2. Click **New → Web Service** and connect your public `CloudWise` repository.
3. Configure:
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** `Free`
   - **Health Check Path:** `/health`

### 5. Configure Backend Environment Variables on Render
Add these exact keys under **Environment**:
- `DATABASE_MODE` = `supabase`
- `PROBLEM_NUMBER` = `2`
- `STUDENT_ROLL_NO` = `<YOUR ACTUAL UNIVERSITY ROLL NUMBER>`
- `STUDENT_NAME` = `<YOUR ACTUAL NAME>`
- `JWT_SECRET` = *(generate with `python -c "import secrets; print(secrets.token_urlsafe(32))"`)`
- `CORS_ORIGINS` = `https://<YOUR-VERCEL-APP>.vercel.app,http://localhost:5173` *(update in Step 7 once Vercel gives your URL)*
- `SUPABASE_URL` = `<from Step 2>`
- `SUPABASE_ANON_KEY` = `<from Step 2>`
- `SUPABASE_SERVICE_ROLE_KEY` = `<from Step 2>`
- `SUPABASE_JWT_SECRET` = `<from Step 2>`
- `SUPABASE_STORAGE_BUCKET` = `cloudwise-reports`

*(Do NOT manually hardcode `GIT_COMMIT_SHA` — Render automatically injects `RENDER_GIT_COMMIT`, which CloudWise reads dynamically in `/health`!)*

Click **Create Web Service** and note your backend URL: `https://<your-service>.onrender.com`.

### 6. Deploy the React Frontend on Vercel
1. Sign up at https://vercel.com using GitHub (no credit card required).
2. Click **Add New → Project** and import your `CloudWise` repo.
3. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add Environment Variables:
   - `VITE_API_BASE_URL` = `https://<your-service>.onrender.com` *(no trailing slash)*
   - `VITE_USE_SUPABASE_AUTH` = `true`
   - `VITE_SUPABASE_URL` = `<from Step 2>`
   - `VITE_SUPABASE_ANON_KEY` = `<from Step 2>`
5. Click **Deploy** and note your frontend URL: `https://<your-app>.vercel.app`.

### 7. Connect Frontend & Backend (CORS)
1. Return to Render → your backend service → **Environment**.
2. Set `CORS_ORIGINS` to `https://<your-app>.vercel.app,http://localhost:5173`.
3. Render will automatically restart with the updated CORS allowlist.

### 8. Create the Dedicated Evaluator Test Account
1. In Supabase Dashboard → **Authentication → Users → Add user → Create new user**.
2. Enter a dedicated non-personal email (e.g., `evaluator@cloudwise.demo`) and a unique strong password.
3. Check **Auto Confirm User** so the evaluator can sign in immediately without email verification.
4. *(Optional)* Run in SQL Editor:
   ```sql
   update public.profiles set role = 'evaluator', full_name = 'Hackathon Evaluator'
   where email = 'evaluator@cloudwise.demo';
   ```
5. Record the evaluator credentials ONLY in your private submission form (never commit real passwords to a public repo).

### 9. Verify the Deployed `/health` Endpoint
Open `https://<your-service>.onrender.com/health` in a browser or run:
```bash
curl https://<your-service>.onrender.com/health
```
Confirm HTTP `200` and valid JSON matching:
```json
{
  "status": "ok",
  "roll_no": "YOUR_ACTUAL_ROLL_NUMBER",
  "problem": 2,
  "commit": "<REAL_RENDER_GIT_COMMIT_SHA>"
}
```
Match the `commit` prefix against your latest commit SHA on GitHub!

### 10. Verify on Another Device
Open your Vercel URL on a **mobile phone or incognito browser window**:
1. Check Landing page and theme toggle.
2. Open **About CloudWise** and confirm live `/health` JSON shows `status: "ok"`.
3. Sign in with the evaluator account.
4. Run a Cloud DNA recommendation, save a Cost Simulator scenario, and download an HTML/Markdown report.
5. Refresh the page and confirm the saved records persist from Supabase PostgreSQL!

---

## 7-Day Post-Submission Availability Checklist (Compliant, Free-Tier Only)

- [ ] **No pushes or redeploys** after **27 December 2026, 10:00 AM IST**.
- [ ] Visit the deployed frontend & log in once every **2–3 days** during grading week (normal human check-ins keep Supabase within its 7-day active database window without using abusive artificial keep-alive traffic).
- [ ] Verify Supabase Dashboard shows the project as **Active (Healthy)** (not paused).
- [ ] Expect Render Free Web Service cold starts (~50–60s) on the first request after 15 minutes of idle time — noted transparently for evaluators.
- [ ] Keep Vercel Hobby within non-commercial/personal usage and 100 GB monthly bandwidth.

