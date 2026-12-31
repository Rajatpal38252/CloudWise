# CloudWise — Public Submission Summary

> **Privacy Notice:** Personal email addresses, college emails, and evaluator credentials are intentionally excluded from this public repository. Full private submission details are maintained locally in a gitignored file (`docs/submission-package.private.md`).

- **Project Name:** CloudWise — Cloud Service Model and Cost Advisor
- **Problem Chosen:** Problem 2 — CloudWise
- **Course:** Fundamental Cloud Computing (`25VA302`)
- **Department:** CSE 2
- **Submission Deadline:** 27 December 2026, 10:00 AM IST

## Links (Updated After Authorized Deployment)

| Item | Value |
| --- | --- |
| Public GitHub Repository | https://github.com/Rajatpal38252/CloudWise |
| Deployed Frontend URL (Vercel Hobby) | https://cloud-wise-mauve.vercel.app/ |
| Backend REST API (Vercel Hobby Python) | https://cloudwise-api-one.vercel.app |
| Backend `/health` URL | https://cloudwise-api-one.vercel.app/health |
| Architecture Diagram | [`docs/architecture.png`](architecture.png) · [`docs/architecture.pdf`](architecture.pdf) · [`docs/architecture.mmd`](architecture.mmd) |
| Demo Video (2m 45s) | Pending manual recording and upload |

## Cloud Architecture (Free-Tier Stack, No Credit Card)

| Layer | Service | Plan |
| --- | --- | --- |
| Frontend Hosting | Vercel | Hobby (Free, no card required) |
| Backend REST API | Render | Free Web Service (no card required) |
| Database / Auth / Storage | Supabase | Free Tier PostgreSQL + Auth + Storage (no card required) |
| Version Control & CI/CD | GitHub | Public Repository |

## Verified Local Quality Results

- **Backend `pytest` suite:** 14 passed, 0 failed (`backend/tests/test_api.py`).
- **Frontend TypeScript (`tsc --noEmit`):** 0 errors.
- **Vite production build (`npm run build`):** Passed.
- **Browser QA (all 8 pages + 375/768/1024/1440px):** 0 console errors, 0 failed network requests, 0 horizontal overflow after fixing 5 UI/chart/a11y defects.
- **Screenshots:** 11 verified captures stored in [`docs/screenshots/`](screenshots/).
- **Secret scan:** 0 exposed keys, tokens, or DB credentials detected.

## Dedicated Evaluator Access

A dedicated, limited-access evaluator account (no personal passwords) will be created in Supabase Auth after deployment and shared solely through the authorized hackathon submission channel.

## AI Assistance Disclosure

- **ChatGPT** was used for project planning and prompt preparation.
- **Antigravity** was used for AI-assisted implementation, debugging, testing, UI development, security auditing, and documentation.
- The **running CloudWise application uses zero paid AI APIs** and labels all cloud cost numbers as illustrative sample estimates.
