# CertiScholar Partner Agency Portal (`certischolar-agency`)

[![Portal Role](https://img.shields.io/badge/Role-CSR_Donor_Agency-0369a1?style=for-the-badge)](https://agency.certischolar.company)
[![React 19](https://img.shields.io/badge/React-19-087ea4?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Governance](https://img.shields.io/badge/Spec-CS--SRS--002_v3.2-2563eb?style=for-the-badge)](https://github.com/SekhSujonHaque2005/certischolar-core/blob/main/BACKEND_ACCEPTANCE.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

`certischolar-agency` (GitHub repository: [certischolar-agency-](https://github.com/SekhSujonHaque2005/certischolar-agency-)) is the dedicated partner portal for **Corporate CSR Donors, Trusts, and External Scholarship Foundations**. Verified agencies register their organization, upload authority evidence, author external scholarship opportunities with verified domain checks in `OpportunityStudio`, submit listings for institutional moderation, and manage shortlisted applicants.

---

## Table of Contents

- [Why This Portal Exists](#why-this-portal-exists)
- [Partner Publishing Flow](#partner-publishing-flow)
- [Key Capabilities](#key-capabilities)
- [Technology Stack](#technology-stack)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [End-User Manual](#end-user-manual)
- [Project Structure](#project-structure)
- [Verification and Contract Sync](#verification-and-contract-sync)
- [Contributing](#contributing)
- [License](#license)

---

## Why This Portal Exists

Students need external CSR and philanthropic grants integrated alongside internal university waivers without falling prey to unverified third-party links or phishing domains. `certischolar-agency` enforces authority evidence uploads, domain verification on every listing `application_url`, and institutional moderation before any partner grant goes live in the Student Catalog.

---

## Partner Publishing Flow

```mermaid
flowchart LR
    Register["Register Agency + Authority Evidence"] --> Verify["Admin Approves Agency & Onboarding"]
    Verify --> Studio["Author Listing in OpportunityStudio (createAgencyListing)"]
    Studio --> Domain["Verified HTTPS Organization Domain Check"]
    Domain --> Submit["Submit for Moderation (transitionOpportunity -> SUBMIT)"]
    Submit --> Publish["Admin Moderates & Publishes to Student Catalog"]
```

---

## Key Capabilities

- **Partner Opportunity Studio (`OpportunityStudio`)**: Guided multi-step builder supporting cover banner uploads, award amounts, deadline/cutoff configuration, eligibility thresholds (`minimum_percentage`, `maximum_income`), verified-domain `application_url` prefill, selection stages, and required applicant document checklists.
- **Organization & Authority Evidence Management**: Upload private legal/authority attachments (`uploadAgencyEvidence`) referenced by published listings without exposing internal compliance documents publicly.
- **Moderation Versioning (`transitionOpportunity`)**: Track draft, submitted, approved, published, or suspended listing versions with optimistic ETag concurrency checks.
- **Onboarding Verification Gate**: Blocks draft/listing mutations until agency partner identity verification is approved by an institutional administrator.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React 19, Vite, Bun |
| UI Primitives & Charts | Radix UI (`dialog`, `dropdown-menu`, `progress`, `switch`, `tabs`, `tooltip`), Recharts, Lucide React |
| Document Viewer & Motion | `pdfjs-dist`, Framer Motion, Tailwind CSS v4 |
| Code Quality | Oxlint (`oxlint`), agency-scoped `src/workspace/config.json` |

---

## Quick Start

### Prerequisites
- [Bun](https://bun.sh/) (`>= 1.1`)
- Running `certischolar-core` (`http://127.0.0.1:8000`) and `certischolar-auth` (`http://127.0.0.1:8080`)

### Run Locally
```bash
cp .env.example .env
bun install
bun run dev
```
Open `http://localhost:3005`. Vite proxies `/api/v1/` requests to `http://127.0.0.1:8000` (set `CERTISCHOLAR_CORE_DEV_ORIGIN` to override).

---

## Environment Variables

| Variable | Description |
| :--- | :--- |
| `VITE_AUTH_PORTAL_URL` | HTTPS Auth gateway origin (`https://auth.certischolar.company`) |
| `VITE_CORE_API_URL` | HTTPS Core REST API origin (`https://...`) in connected deployments |
| `CERTISCHOLAR_CORE_DEV_ORIGIN` | Optional local Core API target used by `vite.config.js` dev proxy |

---

## End-User Manual

1. Sign in via `auth.certischolar.company` as an Agency account and complete **Verification** onboarding.
2. Under **Organizations and listings**, create or open your verified agency profile (confirm your official HTTPS website domain).
3. Upload supporting trust/CSR authorization letters under **Authority evidence**.
4. Open **Partner Studio**, enter title, deadline, verified domain `application_url`, authority reference, benefit, income ceiling as a whole integer (INR), and required documents, then save a draft or submit directly for institutional moderation.

---

## Project Structure

```text
certischolar-agency/
├── public/                 # Favicon and static assets
├── src/
│   ├── workspace/
│   │   ├── OpportunityStudio.jsx   # External scholarship authoring & submission UI
│   │   ├── Overview.jsx            # Partner metrics and listing status summary
│   │   ├── Resources.jsx           # Agency evidence, listings, versions & inbox
│   │   ├── config.json             # Agency-scoped OpenAPI operations & schemas
│   │   └── ui/                     # DropUploadField, OnboardingPage, RadixUI
├── .env.example            # Runtime origin config template
├── package.json            # dev (--port 3005), build, lint, preview
└── vite.config.js          # Vite + /api/v1 proxy config
```

---

## Verification and Contract Sync

```bash
bun run lint
bun run build
```

When agency marketplace endpoints change in [certischolar-api.yaml](https://github.com/SekhSujonHaque2005/certischolar-core/blob/main/contracts/openapi/v1/certischolar-api.yaml), synchronize from the root workspace:

```bash
python scripts/portals/sync.py
bun test scripts/portals/tests
```

---

## Contributing

1. Ensure `OpportunityStudio.jsx` uses valid `config.json` operation IDs (`createAgencyListing`, `transitionOpportunity`) and keeps `maximum_income` strictly integer-typed.
2. Never relax HTTPS organization domain verification on listing URLs.
3. Run `bun run lint` and `bun run build` before committing changes.

---

## License

Released under the [MIT License](LICENSE). See the root [CertiScholar Workspace README](https://github.com/SekhSujonHaque2005/workspace-CertiScholar-) for sibling services.
