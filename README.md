# vicipractice.com landing page

The public page for Vici's two apps: **Vici Billing Assistant** (billing.vicipractice.com) and **Vici Credentialing**
(app.vicipractice.com). One static page (`index.html`) plus the design kit in `assets/` (copied from the
`design-taste-frontend` skill; don't edit kit files, edit the page).

Open it locally: `python3 -m http.server 8080` in this folder, then http://localhost:8080.

## To edit before going live
| What | Where | Now |
|---|---|---|
| Mission statement | `#about` | Placeholder wording for Mark and Vic. "Built by Vic" is the big animated line. |
| "Choose this plan" buttons | `#pricing`, `#cred-pricing` | Go to `hello@vicipractice.example` (stand-in). Point them at real sign-up or checkout links. |
| Prices | both pricing sections | Published as the code holds them (Mark, Dec 16): Billing from `vici-platform/app/catalog_seed.py`, Credentialing from `vici-credentialing/app/tiers.py`. The $99 setup fee and all four Credentialing prices are marked PLACEHOLDER in the code. If either changes, update the page too. |
| Basic plan AI tools | `#pricing` Basic card | Appeal Studio, Escalation Ladder, Payer Call Coach and profit tools aren't built yet; Ask Vici for practices is the next step. The page says "as each launches". |
| Demo | `#demo`, `demo.js` | Clickable copy of both apps with the apps' own demo data. Update it when screens change. |
| Legal name in footer | footer | Shows "Vici – Your Billing Assistant LLC"; the BAA in the app says "Vici Practice LLC". Confirm which. |
| Share image | `share.jpg` | Hero screenshot. Redo it if the hero changes. |
| Canonical link | `<head>` comment | Uncomment once live on vicipractice.com. |
| Privacy / Terms | footer | Not linked yet. |

## Rules this page keeps
- No PHI anywhere: the mocks use the apps' own made-up demo practices and providers, never client names.
- Claims match the facts in both repos: 180+ providers (VMHC), BAA with AWS, encrypted patient fields, CSV import,
  supervisory billing, CAQH/directory reminders, fee calculator uses the app's SAMPLE rates (Sample-Aetna 90837 $118), never Victoria's real contracted rates.
