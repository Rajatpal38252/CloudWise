# CloudWise — Demo Video Script (2m 45s)

> **Recording Tips:** Use 1080p screen capture (e.g., OBS Studio), dark mode enabled, browser zoom at 100%, close unrelated browser tabs, never show `.env` files, API keys, or evaluator passwords on screen, and warm up the Render backend once before recording so there is no cold-start wait during the video.

### Safe Sample Inputs for Live Recording
- **Project Name:** `Campus Event Portal`
- **Application Type:** Web Application
- **Expected Users:** `5,000` | **Monthly Budget:** `$150` | **Storage:** `80 GB`
- **Traffic:** Bursty Spikes | **Expertise:** Intermediate | **Scalability/Control/Security:** Medium
- **Cost Simulator Test:** Adjust vCPU from `2` → `4`, toggle `Monthly`/`Annual`, pin Scenario A (`PaaS`), switch to `IaaS`, pin Scenario B.

### Pre-Recording Checklist
- [ ] Live Vercel frontend & Render `/health` already warmed up (no 60s spinner)
- [ ] Logged into evaluator account *before* pressing record (do not type password on camera)
- [ ] Microphone level tested; personal narration ready (2m 30s – 2m 50s target)
- [ ] No private emails, Supabase dashboard keys, or `submission-package.private.md` visible

---

### **0:00 – 0:20 | Project Introduction**
- **Show:** CloudWise Landing Page (animated cloud network background, interactive preview tabs).
- **Say:** *"Hi, I'm [INSERT NAME], roll number [INSERT ROLL NUMBER]. This is CloudWise — my submission for Problem 2 of Cloud Hackathon 2026 in Fundamental Cloud Computing. CloudWise is a full-stack cloud service model and cost advisor that helps teams choose between IaaS, PaaS, and SaaS, estimate multi-cloud costs, and visualize cloud architectures — built entirely on free-tier cloud services with zero paid AI APIs."*

### **0:20 – 0:40 | Login & Dashboard**
- **Show:** Click **Sign In**, log in using the dedicated evaluator test account, arrive at the **Dashboard**.
- **Say:** *"Users securely register and log in using JWT authentication backed by Supabase Auth and PostgreSQL Row Level Security. On the dashboard, every metric — saved recommendations, average estimated cost, scenario count, and model distribution — comes directly from the authenticated user's database records, with zero fabricated stats."*

### **0:40 – 1:15 | Cloud Recommendation Demonstration (Cloud DNA Profiler)**
- **Show:** Open **Cloud DNA Profiler**, enter a workload (e.g., *Campus Event Portal*, Web App, 5,000 users, $150 budget, bursty traffic, intermediate expertise), click **Generate Cloud DNA & Match**. Show the radar chart, animated match rings, rule score breakdown, and drag a node in the **Proposed User Architecture** canvas.
- **Say:** *"Our Cloud DNA Profiler runs a transparent, deterministic rule engine across nine parameters. It outputs a six-axis Cloud DNA radar chart and ranks IaaS, PaaS, and SaaS with animated match rings. Clicking 'Rule Score Breakdown' shows the exact points awarded for each factor. Below, React Flow generates an interactive proposed architecture blueprint that users can drag, inspect, and export as a PNG."*

### **1:15 – 1:45 | Cost Calculator & What-If Simulator**
- **Show:** Open **Cost Simulator**, adjust vCPU, users, bandwidth, and budget sliders. Toggle **Monthly / Annual**, point to the **Budget Radar** gauge, AWS/Azure/GCP chart, and **12-Month Scale Predictor**. Click **Save Scenario**.
- **Say:** *"In the real-time What-If Simulator, dragging any slider updates monthly and annual cost breakdowns, budget utilization, and our 12-month Scale Predictor instantly. Every rate is clearly labeled as illustrative sample pricing — never claimed as live provider quotes. Users can pin two scenarios side-by-side and receive automated cost-optimization suggestions."*

### **1:45 – 2:05 | Cloud Service Comparison & Reports**
- **Show:** Open **Model Comparison**, toggle **Radar / Bar View**, scroll over Shared Responsibility cards and the comparison table. Briefly open **History & Reports** and click **Generate & Download** (HTML or Markdown).
- **Say:** *"The comparison dashboard visualizes IaaS, PaaS, and SaaS trade-offs including the shared responsibility model. In History & Reports, users can export a complete advisory report in HTML, Markdown, or JSON format, with strict user-level access control."*

### **2:05 – 2:25 | Architecture & Cloud Services**
- **Show:** Open **About CloudWise** (and optionally `docs/architecture.png`).
- **Say:** *"CloudWise itself demonstrates fundamental cloud architecture: React and TypeScript hosted on Vercel, a Python FastAPI REST API on Render, and Supabase providing PostgreSQL with RLS, authentication, and private report storage — all deployed from a public GitHub repository using free plans without any credit card."*

### **2:25 – 2:45 | Health Endpoint & Conclusion**
- **Show:** Open the live `/health` JSON panel (or raw `/health` URL tab) displaying `status: "ok"`, `roll_no`, `problem: 2`, and real `commit` SHA.
- **Say:** *"Finally, our public `/health` endpoint returns HTTP 200 with my university roll number, problem number 2, and the actual GitHub commit SHA deployed on Render. Thank you for watching CloudWise — Architect Smarter, Scale Better, Spend Wisely!"*
