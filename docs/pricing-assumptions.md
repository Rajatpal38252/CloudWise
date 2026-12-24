# CloudWise — Pricing Assumptions & Sources

> **Mandatory Honesty Notice:** All dollar amounts in CloudWise are **illustrative sample estimates** (USD, single standard region, on-demand shape). They are **NOT live API quotes** from AWS, Microsoft Azure, or Google Cloud. Always verify production quotes in each provider's official calculator before committing budget.

## 1. Documented Sample Unit Rates

| Resource | Illustrative Rate | Basis / Assumption |
| --- | ---: | --- |
| Compute vCPU | **$21.50 / vCPU-month** | ~$0.0295 / vCPU-hr × 730 hrs/month (general-purpose on-demand range) |
| Compute Memory (RAM) | **$3.20 / GB-month** | ~$0.0044 / GB-hr × 730 hrs/month |
| Block / Object Storage | **$0.08 / GB-month** | Blended SSD block (~$0.08–$0.10) & standard object (~$0.02–$0.023) |
| Managed DB Storage | **$0.14 / GB-month** | Relational managed SSD storage + backup allowance |
| Database Tier Base | **$0 / $12 / $35 / $95** | `none` / `shared` / `standard` / `ha` (High Availability) |
| Outbound Bandwidth (Egress) | **$0.09 / GB** | First **10 GB/month** deducted as modest free allowance |
| Traffic & Observability | **$1.15 / 1,000 MAU** | Illustrative load balancing, request routing, and log overhead |

## 2. Service Model Factors

- **IaaS (`1.00×` compute):** Direct VM allocation baseline.
- **PaaS (`1.18×` compute):** Small managed platform convenience premium (trades minor compute cost for major DevOps time savings).
- **SaaS (licensing curve):** Uses `min(MAU, 250_000)^0.72 × 1.45 + 0.25 × raw_compute` to model typical tiered per-seat/MAU SaaS subscriptions. Base DB is assumed bundled with `$0.05/GB` extra archival.

## 3. Illustrative Multi-Cloud Provider Indices

| Provider | Multiplier | Sample Equivalent Services |
| --- | ---: | --- |
| **AWS** | `1.00×` | EC2, App Runner, RDS, S3 |
| **Microsoft Azure** | `1.04×` | Azure VMs, App Service, Azure SQL, Blob Storage |
| **Google Cloud** | `0.96×` | Compute Engine, Cloud Run, Cloud SQL, Cloud Storage |

## 4. 12-Month Scale Predictor Formula

For month `m` from 1 to 12 with monthly growth rate `r = monthly_growth_pct / 100`:

- `projected_users(m) = round(initial_MAU × (1 + r)^(m - 1))`
- `projected_cost(m) = round(baseline_monthly_cost × (1 + r)^((m - 1) × 0.65), 2)`

The `0.65` elasticity exponent models typical infrastructure bin-packing efficiency (infrastructure cost generally grows slightly slower than raw active users until a major tier jump occurs).

## 5. Official Calculators to Verify Live Pricing

- AWS Pricing Calculator: https://calculator.aws/
- Microsoft Azure Pricing Calculator: https://azure.microsoft.com/en-us/pricing/calculator/
- Google Cloud Pricing Calculator: https://cloud.google.com/products/calculator
