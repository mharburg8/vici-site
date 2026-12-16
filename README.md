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
| Demos | `#demo` (Billing, after the billing sections), `#demo-cred` (Credentialing, after the credentialing sections); `demo.js`, `cr-markup.js` | Clickable copy of each app with the apps' own demo data. Update it when screens change. **The page loads `demo.min.js`: after editing `demo.js` or `cr-markup.js`, run `npm install` once, then `npm run build`.** |
| Credentialing demo agreement | `demo.js` (agreement section) | Visitors give name, work email, organization and accept the Demo Terms and email notice before Credentialing opens (Mark, Dec 16). **Not recorded anywhere yet:** connect an endpoint (set `data-agree-endpoint` on the demo window) that saves each record with the date, time and terms version, so the agreement can be enforced and emails used. Until then it is only remembered in the visitor's browser. Billing stays open. |
| Terms of use, demo terms, privacy | `terms.html` | **Draft for the attorney.** Every `[bracketed]` item needs a decision (governing law, periods, liability cap, fee shifting, email providers, contact address). Remove the yellow draft banner only after sign-off. |
| AI crawlers | `robots.txt`, `noai` meta | Known AI crawlers are told to stay away. At launch, turn on Cloudflare's bot blocking so crawlers that ignore robots.txt are stopped too. |
| Share image | `share.jpg` | Hero screenshot. Redo it if the hero changes. |
| Canonical link | `<head>` comment | Uncomment once live on vicipractice.com. |

## Rules this page keeps
- No PHI anywhere: the mocks use the apps' own made-up demo practices and providers, never client names.
- Claims match the facts in both repos: 180+ providers (VMHC), BAA with AWS, encrypted patient fields, CSV import,
  supervisory billing, CAQH/directory reminders, fee calculator uses the app's SAMPLE rates (Sample-Aetna 90837 $118), never Victoria's real contracted rates.
