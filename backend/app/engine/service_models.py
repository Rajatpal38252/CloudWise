"""Cloud service model metadata & comparison matrix for IaaS, PaaS, and SaaS."""
from __future__ import annotations

from typing import Any, Dict, List

SERVICE_MODELS: List[Dict[str, Any]] = [
    {
        "id": "IaaS",
        "name": "Infrastructure as a Service",
        "tagline": "Maximum control over virtualized compute, networking, and OS.",
        "examples": [
            "AWS EC2 & EBS",
            "Microsoft Azure Virtual Machines",
            "Google Compute Engine",
        ],
        "metrics": {
            "cost_efficiency": 72,
            "scalability": 88,
            "infrastructure_control": 96,
            "maintenance_simplicity": 34,
            "ease_of_deployment": 42,
            "security_control": 92,
        },
        "cost_profile": "Pay-as-you-go for allocated VMs, storage, and networking; lowest unit rate at sustained scale, but higher engineering overhead.",
        "scalability_profile": "Flexible manual or auto-scaling groups; supports custom orchestration (e.g., Kubernetes).",
        "maintenance_responsibility": "Customer manages OS patching, runtime, middleware, application code, data, and host firewall rules.",
        "security_responsibility": "Cloud provider secures physical facilities & hypervisor; customer configures OS hardening, IAM, encryption, and network ACLs.",
        "pros": [
            "Complete control over OS, kernels, custom libraries, and networking.",
            "No vendor-imposed runtime lock-in; portable container/VM images.",
            "Strong fit for compliance-heavy workloads needing isolated VPCs.",
            "Predictable unit economics for steady, high-utilization compute.",
        ],
        "cons": [
            "Highest DevOps burden: patching, backups, failover, and monitoring are your job.",
            "Slower initial setup and deployment cycles compared to PaaS/SaaS.",
            "Easy to over-provision idle VMs and waste budget.",
        ],
        "use_cases": [
            "Custom microservices or Kubernetes clusters",
            "Legacy enterprise lift-and-shift migrations",
            "High-performance data pipelines & custom AI/ML training",
            "Strict regulatory workloads requiring OS-level auditing",
        ],
        "shared_responsibility": {
            "provider": ["Physical data centers", "Network hardware", "Compute hosts", "Hypervisor"],
            "customer": ["Guest OS & patching", "Runtime & middleware", "Application code", "Data & encryption", "User IAM"],
        },
    },
    {
        "id": "PaaS",
        "name": "Platform as a Service",
        "tagline": "Focus on your code while the platform manages servers and scaling.",
        "examples": [
            "Render Web Services",
            "AWS Elastic Beanstalk / App Runner",
            "Azure App Service",
            "Google App Engine / Cloud Run",
            "Vercel",
            "Supabase (DBaaS/BaaS)",
        ],
        "metrics": {
            "cost_efficiency": 85,
            "scalability": 91,
            "infrastructure_control": 58,
            "maintenance_simplicity": 80,
            "ease_of_deployment": 88,
            "security_control": 70,
        },
        "cost_profile": "Balanced pricing with generous free tiers for startups/students; minimal ops labor cost.",
        "scalability_profile": "Built-in horizontal auto-scaling, rolling deploys, and managed load balancing.",
        "maintenance_responsibility": "Provider manages OS, runtime patching, and servers; customer manages application code and data.",
        "security_responsibility": "Provider secures infrastructure, OS, and runtime patches; customer handles app security, auth, secrets, and DB access policies.",
        "pros": [
            "Rapid Git-push deployments and CI/CD pipelines out of the box.",
            "Dramatically reduces server maintenance and DevOps overhead.",
            "Ideal balance of custom code flexibility and managed operations.",
            "Supports free-tier prototypes and smooth scaling for growth.",
        ],
        "cons": [
            "Less low-level OS and networking customization than IaaS.",
            "Potential platform lock-in to provider-specific configs or add-ons.",
            "Unit cost can rise faster than reserved IaaS at very large scale.",
        ],
        "use_cases": [
            "Full-stack web apps, REST APIs, and mobile backends",
            "Startup MVPs, SaaS products, and hackathon deployments",
            "Rapidly iterating e-commerce storefronts",
            "Small-to-medium teams without dedicated SRE engineers",
        ],
        "shared_responsibility": {
            "provider": ["Physical data centers", "Network hardware", "Hypervisor", "Guest OS & patching", "Runtime & middleware"],
            "customer": ["Application code", "Configuration & secrets", "Data & access policies", "User IAM"],
        },
    },
    {
        "id": "SaaS",
        "name": "Software as a Service",
        "tagline": "Ready-to-use cloud software accessible directly from the browser.",
        "examples": [
            "Google Workspace",
            "Microsoft 365",
            "Salesforce CRM",
            "Shopify",
            "Notion / Slack",
        ],
        "metrics": {
            "cost_efficiency": 82,
            "scalability": 86,
            "infrastructure_control": 22,
            "maintenance_simplicity": 97,
            "ease_of_deployment": 96,
            "security_control": 55,
        },
        "cost_profile": "Predictable per-user/month subscription; lowest upfront engineering cost, though per-seat fees add up at large scale.",
        "scalability_profile": "Elastic multi-tenant scaling handled completely behind the scenes by the vendor.",
        "maintenance_responsibility": "Vendor handles infrastructure, OS, code, updates, uptime, and patches; customer manages users and data.",
        "security_responsibility": "Vendor secures platform & application; customer enforces MFA, RBAC, strong passwords, and data governance.",
        "pros": [
            "Fastest time-to-value: launch in hours instead of weeks or months.",
            "Zero infrastructure management, patching, or server troubleshooting.",
            "Accessible from any device with a browser and internet connection.",
            "Predictable monthly operational expenditure (OpEx).",
        ],
        "cons": [
            "Minimal infrastructure or source-code customization.",
            "Strongest vendor lock-in and data-portability constraints.",
            "Per-user licensing can become expensive for high user counts.",
        ],
        "use_cases": [
            "Business productivity, CRM, HR, and billing workflows",
            "Standard online stores (e.g., Shopify) with minimal custom logic",
            "Internal team tools for non-technical departments",
            "Organizations prioritizing speed over custom software ownership",
        ],
        "shared_responsibility": {
            "provider": ["Physical data centers", "Network hardware", "Hypervisor", "Guest OS & patching", "Runtime & middleware", "Application code"],
            "customer": ["User accounts & MFA", "Data governance & permissions", "Subscription configuration"],
        },
    },
]

COMPARISON_MATRIX: List[Dict[str, str]] = [
    {
        "criterion": "Initial Cost & OpEx",
        "IaaS": "Low to high (pay per VM/GB; ops labor adds cost)",
        "PaaS": "Low (free tiers available; predictable scaling)",
        "SaaS": "Subscription per user/month (lowest setup cost)",
    },
    {
        "criterion": "Scalability",
        "IaaS": "High (requires auto-scaling setup)",
        "PaaS": "Very high (built-in horizontal scaling)",
        "SaaS": "Automatic (vendor-managed multi-tenancy)",
    },
    {
        "criterion": "Infrastructure Control",
        "IaaS": "Full OS, network, and kernel control",
        "PaaS": "App code & config control only",
        "SaaS": "Settings & user permissions only",
    },
    {
        "criterion": "Maintenance Burden",
        "IaaS": "High (OS, patches, backups, firewalls)",
        "PaaS": "Low (code, schema, secrets)",
        "SaaS": "Minimal (account administration)",
    },
    {
        "criterion": "Ease of Deployment",
        "IaaS": "Moderate–Hard (infra provisioning needed)",
        "PaaS": "Easy (Git push & managed pipelines)",
        "SaaS": "Instant (sign up & configure)",
    },
    {
        "criterion": "Security Responsibility",
        "IaaS": "Shared heavily with customer",
        "PaaS": "Balanced (provider patches OS/runtime)",
        "SaaS": "Mostly provider (customer manages IAM)",
    },
    {
        "criterion": "Best Use Cases",
        "IaaS": "Custom stacks, K8s, ML, legacy lift-shift",
        "PaaS": "Web apps, APIs, mobile backends, MVPs",
        "SaaS": "CRM, email, standard storefronts, ops tools",
    },
]


def get_service_model_map() -> Dict[str, Dict[str, Any]]:
    return {m["id"]: m for m in SERVICE_MODELS}
