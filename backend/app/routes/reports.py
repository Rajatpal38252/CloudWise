"""POST /api/reports — Generate and download structured advisory reports."""
from __future__ import annotations

import html
import json
from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response

from app.auth.security import get_current_user
from app.db.store import SupabaseRestStore, store
from app.engine.cost_calculator import PRICING_NOTICE
from app.schemas import ReportCreateRequest

router = APIRouter(prefix="/api", tags=["Reports"])


def _render_markdown(payload: Dict[str, Any]) -> str:
    rec = payload.get("recommendation") or {}
    cost = payload.get("cost_estimate") or {}
    lines = [
        f"# {payload.get('title', 'CloudWise Advisory Report')}",
        "",
        f"- **Generated:** {payload.get('generated_at', '')}",
        f"- **Platform:** CloudWise (Course 25VA302, Problem 2)",
        f"- **Pricing Notice:** {PRICING_NOTICE}",
        "",
    ]
    if rec:
        lines += [
            "## Recommended Cloud Service Model",
            f"- **Project:** {rec.get('project_name', 'N/A')}",
            f"- **Recommended Model:** {rec.get('recommended_model', 'N/A')}",
            f"- **Match Score:** {rec.get('confidence_score', 'N/A')}%",
            f"- **Estimated Monthly Cost:** ${rec.get('estimated_monthly_cost', 0):,.2f}/mo (illustrative)",
            "",
        ]
        expl = rec.get("explanation") or {}
        if expl.get("summary"):
            lines += [expl["summary"], ""]
        reasons = expl.get("reasons") or rec.get("reasons") or []
        if reasons:
            lines.append("### Reasons for Recommendation")
            for r in reasons:
                lines.append(f"- {r}")
            lines.append("")
        req = rec.get("requirements") or {}
        if req:
            lines.append("### User Requirements")
            for k, v in req.items():
                lines.append(f"- **{k.replace('_', ' ').title()}:** {v}")
            lines.append("")
    if cost:
        lines += [
            "## Estimated Expenditure",
            f"- **Scenario:** {cost.get('scenario_name', 'N/A')}",
            f"- **Monthly Total:** ${cost.get('monthly_total', 0):,.2f}/mo (illustrative)",
            f"- **Annual Total:** ${cost.get('annual_total', 0):,.2f}/yr (illustrative)",
            "",
        ]
        breakdown = cost.get("breakdown") or []
        if breakdown:
            lines += ["| Category | Monthly (USD) | Share |", "| --- | ---: | ---: |"]
            for b in breakdown:
                lines.append(f"| {b['category']} | ${b['amount']:,.2f} | {b['share_pct']}% |")
            lines.append("")
        tips = cost.get("optimization_tips") or cost.get("optimization_suggestions") or []
        if tips:
            lines.append("### Cost Optimization Suggestions")
            for t in tips:
                lines.append(f"- {t}")
            lines.append("")
    return "\n".join(lines)


def _render_html(payload: Dict[str, Any]) -> str:
    esc = html.escape
    rec = payload.get("recommendation") or {}
    cost = payload.get("cost_estimate") or {}
    expl = rec.get("explanation") or {}
    reasons = expl.get("reasons") or rec.get("reasons") or []
    tips = cost.get("optimization_tips") or cost.get("optimization_suggestions") or []
    breakdown = cost.get("breakdown") or []
    providers = cost.get("provider_comparison") or []

    reason_items = "".join(f"<li>{esc(str(r))}</li>" for r in reasons)
    tip_items = "".join(f"<li>{esc(str(t))}</li>" for t in tips)
    breakdown_rows = "".join(
        f"<tr><td>{esc(str(b['category']))}</td><td>${b['amount']:,.2f}</td><td>{b['share_pct']}%</td></tr>"
        for b in breakdown
    )
    provider_rows = "".join(
        f"<tr><td>{esc(str(p['provider']))}</td><td>{esc(str(p['sample_services']))}</td>"
        f"<td>${p['monthly_total']:,.2f}</td><td>${p['annual_total']:,.2f}</td></tr>"
        for p in providers
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>{esc(str(payload.get("title", "CloudWise Report")))}</title>
<style>
  body {{ font-family: Inter, system-ui, sans-serif; color: #0f172a; margin: 36px; line-height: 1.5; }}
  .header {{ border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 24px; }}
  h1 {{ margin: 0; color: #070b14; }}
  .badge {{ display: inline-block; background: #e0f2fe; color: #0369a1; padding: 4px 10px; border-radius: 999px; font-weight: 600; font-size: 13px; }}
  .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0; }}
  .card {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }}
  table {{ width: 100%; border-collapse: collapse; margin: 12px 0; }}
  th, td {{ border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; font-size: 14px; }}
  th {{ background: #f1f5f9; }}
  .notice {{ background: #fef3c7; border-left: 4px solid #d97706; padding: 10px 14px; font-size: 13px; margin-top: 24px; }}
</style>
</head>
<body>
  <div class="header">
    <h1>{esc(str(payload.get("title", "CloudWise Advisory Report")))}</h1>
    <p>Generated: {esc(str(payload.get("generated_at", "")))} &nbsp;|&nbsp; CloudWise — Fundamental Cloud Computing (25VA302, Problem 2)</p>
  </div>
  {"<section><h2>Recommendation Summary</h2><p><span class='badge'>" + esc(str(rec.get('recommended_model', ''))) + " — " + str(rec.get('confidence_score', '')) + "% Match</span></p><p>" + esc(str(expl.get('summary', rec.get('summary', '')))) + "</p><h3>Key Reasons</h3><ul>" + reason_items + "</ul></section>" if rec else ""}
  {"<section><h2>Illustrative Cost Estimate</h2><div class='grid'><div class='card'><strong>Scenario</strong><br/>" + esc(str(cost.get('scenario_name', 'N/A'))) + "</div><div class='card'><strong>Monthly Total</strong><br/>$" + f"{cost.get('monthly_total', 0):,.2f}" + "</div><div class='card'><strong>Annual Total</strong><br/>$" + f"{cost.get('annual_total', 0):,.2f}" + "</div></div><h3>Cost Breakdown</h3><table><thead><tr><th>Category</th><th>Monthly (USD)</th><th>Share</th></tr></thead><tbody>" + breakdown_rows + "</tbody></table><h3>Illustrative Provider Comparison</h3><table><thead><tr><th>Provider</th><th>Sample Services</th><th>Monthly</th><th>Annual</th></tr></thead><tbody>" + provider_rows + "</tbody></table><h3>Cost Optimization Suggestions</h3><ul>" + tip_items + "</ul></section>" if cost else ""}
  <div class="notice"><strong>Disclaimer:</strong> {esc(PRICING_NOTICE)}</div>
</body>
</html>"""


@router.post("/reports", status_code=status.HTTP_201_CREATED)
def create_report(
    req: ReportCreateRequest,
    current_user: dict = Depends(get_current_user),
) -> dict:
    """Create and persist a downloadable recommendation & cost report."""
    uid = current_user["id"]
    rec_data = req.recommendation_snapshot
    cost_data = req.cost_snapshot

    if req.recommendation_id:
        found = store.get_recommendation(uid, req.recommendation_id)
        if not found:
            raise HTTPException(status_code=404, detail="Referenced recommendation not found.")
        rec_data = found

    if req.cost_estimate_id:
        found_cost = store.get_cost_estimate(uid, req.cost_estimate_id)
        if not found_cost:
            raise HTTPException(status_code=404, detail="Referenced cost estimate not found.")
        cost_data = found_cost

    if not rec_data and not cost_data:
        # Use user's latest saved records if available
        recs = store.list_recommendations(uid)
        costs = store.list_cost_estimates(uid)
        rec_data = recs[0] if recs else None
        cost_data = costs[0] if costs else None

    if not rec_data and not cost_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Create at least one recommendation or cost estimate before generating a report.",
        )

    payload: Dict[str, Any] = {
        "title": req.title,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "generated_for": current_user["email"],
        "pricing_notice": PRICING_NOTICE,
        "recommendation": rec_data,
        "cost_estimate": cost_data,
    }

    storage_path = None
    if isinstance(store, SupabaseRestStore):
        ext = "md" if req.format == "markdown" else req.format
        if req.format == "markdown":
            content_bytes = _render_markdown(payload).encode("utf-8")
            mime = "text/markdown"
        elif req.format == "html":
            content_bytes = _render_html(payload).encode("utf-8")
            mime = "text/html"
        else:
            content_bytes = json.dumps(payload, indent=2).encode("utf-8")
            mime = "application/json"
        fname = f"cloudwise-report-{int(datetime.now(timezone.utc).timestamp())}.{ext}"
        storage_path = store.upload_report_file(uid, fname, content_bytes, mime)

    report = store.save_report(
        user_id=uid,
        title=req.title,
        fmt=req.format,
        payload=payload,
        recommendation_id=req.recommendation_id,
        cost_estimate_id=req.cost_estimate_id,
        storage_path=storage_path,
    )
    return report


@router.get("/reports")
def list_reports(current_user: dict = Depends(get_current_user)) -> list:
    return store.list_reports(current_user["id"])


@router.get("/reports/{report_id}/download")
def download_report(report_id: str, current_user: dict = Depends(get_current_user)) -> Response:
    report = store.get_report(current_user["id"], report_id)
    if not report:
        raise HTTPException(status_code=404, detail="Report not found.")

    fmt = report["format"]
    payload = report["payload"]
    safe_slug = "".join(c if c.isalnum() or c in "-_" else "-" for c in report["title"].lower())[:48] or "cloudwise-report"

    if fmt == "markdown":
        return Response(
            content=_render_markdown(payload),
            media_type="text/markdown; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{safe_slug}.md"'},
        )
    if fmt == "html":
        return Response(
            content=_render_html(payload),
            media_type="text/html; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="{safe_slug}.html"',
                "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
                "X-Content-Type-Options": "nosniff",
            },
        )
    return Response(
        content=json.dumps(payload, indent=2),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{safe_slug}.json"'},
    )
