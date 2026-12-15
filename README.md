# vicipractice.com landing page

The public page for Vici's two apps: **Vici Billing Assistant** (billing.vicipractice.com) and **Vici Credentialing**
(app.vicipractice.com). One static page (`index.html`) plus the design kit in `assets/` (copied from the
`design-taste-frontend` skill; don't edit kit files, edit the page).

Open it locally: `python3 -m http.server 8080` in this folder, then http://localhost:8080.

## To edit before going live
| What | Where | Now |
|---|---|---|
| Mission statement | `#about` section | Placeholder wording for Mark and Vic to rewrite. "Built by Vic" is the big animated line (2 to 5 words works best). |
| Walkthrough email | every `mailto:hello@vicipractice.example` | Stand-in address. Replace with the real inbox or a booking link (e.g. Microsoft Bookings under her M365). |
| Prices | `#plans` | "On request" until tiers are set. Credentialing's $29/$79/$149/$299 in `vici-credentialing/app/tiers.py` are placeholders, so they're not shown. |
| Contract terms | `#plans` | Only decided rules are shown (credits reset each period, packs last 6 months). The Tier 2 to 3 six-month term and 30-day notice wait for the attorney. |
| Share image | `share.jpg` | Made from the hero screenshot. Redo it if the hero changes. |
| Canonical link | `<head>` comment | Uncomment once the page is live on vicipractice.com. |
| Privacy / Terms | footer | Not linked yet: add pages once the attorney drafts them. |

## Rules this page keeps
- No PHI or real names anywhere: every UI mock uses roles and request types and fake numbers.
- Claims match the facts in both repos: 180+ providers (VMHC), BAA with AWS, encrypted patient fields, CSV import,
  supervisory billing, CAQH/directory reminders, fee calculator figures (NC-Aetna 90837 allowed $138.61).
