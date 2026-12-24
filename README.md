# vicipractice.com

The public site for Vici's two apps: **Vici Billing Assistant** (billing.vicipractice.com) and **Vici Credentialing**
(app.vicipractice.com). Static pages plus the design kit in `assets/` (copied from the `design-taste-frontend`
skill; don't edit kit files, edit the pages).

| Page | What's on it |
|---|---|
| `index.html` (home) | Mission first: the "chaos to calm" hero, why we built Vici (Victoria and Mark), the two apps side by side, which app fits, launch-updates signup |
| `billing.html` | Billing Assistant: hero, how it works, tools, the demo, prices, questions |
| `credentialing.html` | Credentialing: hero, features, what only Vici does, the demo (behind the agreement), prices, questions |
| `terms.html` | Terms of use, demo terms, privacy notice (draft for the attorney) |

Open it locally: `python3 dev.py` in this folder, then http://127.0.0.1:8090 (port 8090 is the one the signup and
demo forms allow).

## Feedback on the local preview
`dev.py` serves the site with a red **Feedback** button added to every page. It's added only by this preview server, so
the live pages never load it. Click **Feedback** (or press Shift+F), then click the part of the page you want changed:
<kbd>↑</kbd> picks the bigger area around it, <kbd>↓</kbd> goes back, <kbd>Esc</kbd> cancels, "Whole page instead" for a
general note. Choose Change text (edit the words right in the box), Change look, Move or remove, Something's broken or
Idea, then **Save note** (⌘/Ctrl+Enter). Open notes show as numbered pins on the page (hover one to read it).

Notes are saved in `feedback/` (git-ignored, never published). Ask Claude to "check my site feedback". It runs:
- `python3 dev.py list`: all notes (`*` = open)
- `python3 dev.py show 3`: one note in full (page, element, its current text and your new text)
- `python3 dev.py done 3`: mark it handled (the pin goes away); `reopen 3` brings it back

## Feedback on the live site (signed in)
The same Feedback tool works on the deployed site at `/admin/` (for example `https://vici-site.<you>.workers.dev/admin/billing.html`),
behind Cloudflare Access: only the emails in the Access policy can sign in. Notes are stored in Cloudflare KV.
`python3 dev.py pull` copies them into `feedback/` (marked `live` in `list`); `done`/`reopen` on a live note updates the
site too. Setup, once: `docs/ADMIN_FEEDBACK_SETUP.md`.

- Code: a Cloudflare Worker (`wrangler.jsonc`, `src/worker.js`) serves `dist/` and sends `/admin*` to `lib/admin.js` (checks Access's signed pass on every request, fails
  closed). Try it locally with `npm run admin-preview` (http://127.0.0.1:8091/admin/, pretends you signed in).
- Deploy: every push to `main` runs `npm run build` then `npx wrangler deploy`. The build's `tools/dist.mjs` copies **only** the public files into `dist/` plus the
  tool at `dist/admin/feedback.js`. Add any new public file to its list.
- Tests: `npm test` (who gets in, what's refused, notes save and come back, pull merge).

## To edit before going live
| What | Where | Now |
|---|---|---|
| Founder photos | `index.html` `#story` | Initials show until photos arrive. Send square photos of Victoria and Mark (at least 600 x 600); each slot is marked with a comment. |
| Testimonials | `index.html` `#voices` | Hidden until there are real quotes from practices Victoria's team serves, with their written permission. Never made up. Remove `hidden` to show it. |
| Launch-updates signup | `index.html` `#fit`, `home.js` | Visitors pick Billing Assistant, Credentialing or both (required), then give their email. On submit it POSTs JSON to the server set in the form's `data-endpoint`: `{"email", "products": ["billing", "credentialing"], "list": "launch-updates", "source", "at"}`. **Connected (Dec 16)** to the `ViciSiteForms` stack in the billing project's AWS account (vici-phase1 `infra/`): https://dg80yzomug.execute-api.us-east-2.amazonaws.com/signup. Records land in DynamoDB `vici-site-contacts`. |
| "Choose this plan" and "Get started" buttons | `billing.html`, `credentialing.html` `#pricing`; top bar of every page | "Get started" (Mark, Dec 21: sign up for a subscription) goes to the page's prices, and on home to the plan picker (`#fit`). The plan buttons go to `hello@vicipractice.example` (stand-in). Point them at real sign-up or checkout links once checkout exists. |
| Prices | both app pages | Published as the code holds them (Mark, Dec 16): Billing from `vici-platform/app/catalog_seed.py`, Credentialing from `vici-credentialing/app/tiers.py`. The $99 setup fee and all four Credentialing prices are marked PLACEHOLDER in the code. If either changes, update the pages (home shows "from $89" and "from $29" too). **Dec 21 (Mark), on the site ahead of the Credentialing app:** Credentialing can be paid a year upfront with one month free ($319, $869, $1,639, $3,289), and the company plan has unlimited providers (no more $1.50 after 150). The Credentialing app must match these in `tiers.py` (handoff given to Mark Dec 21: no Credentialing session was running). The plans on both app pages are one table (Mark, Dec 21: each plan a card, features lined up across them; on phones a plan picker shows one plan at a time, `plans.js`). **Edit plans and features in `tools/plan_table.py`, then run `python3 tools/plan_table.py`**: it rewrites the block between the PLAN TABLE markers. The AI tools (Ask Vici, Appeal Studio, Escalation Ladder, Payer Call Coach) are on every Billing plan because the app lets every active practice use them (`ask.access`, Dec 18); profit tools are "Coming soon" until built. |
| Secure client portals | `credentialing.html` company card and chart | Marked "Coming soon" (Mark, Dec 21: it will be built soon). Not in the Credentialing app yet. Remove "Coming soon" only when it ships. |
| EHR interest | `index.html` `#ehr`, `home.js` | "The perfect EHR" form (Mark, Dec 21): features wanted (chips), the EHRs they use now (suggest as they type), what they don't like, email (required), and "contact me for a call". POSTs to `ViciSiteForms` `/ehr-interest`; records land in `vici-site-contacts` with `type` `ehr_interest`. The form asks for no client details. **Before launch:** the "big discount for founding members" is a promise: set the amount with Victoria, and ask the attorney whether `terms.html` needs a line for it. |
| "Who it's for" practice sizes | `billing.html` `#pricing` | Basic (1 to 3 practitioners) and Standard (3 to 5) are from Mark (Dec 17). Plus (6 to 10) and Group (11 or more) are guesses, not confirmed: Mark will have more information later. Check with Mark and Victoria before launch. |
| Credentialing included with Billing Plus and Group | `billing.html` `#together` and Plus/Group cards; `credentialing.html` `#together` and price note | Mark, Dec 17. Not yet in the Billing price catalog (`catalog_seed.py`) or Stripe. Open: which Credentialing plan is included (pages say only "at no extra cost"). Billing feedback #31 (Dec 14) said "tier 2+", which would include Standard; the pages follow Mark's Dec 17 wording (Plus and Group). The link itself is built (Billing reads practice details, providers, locations and payers from Credentialing, one way) but is switched off in production until Credentialing is deployed and `CREDENTIALING_URL` is set. |
| Basic plan AI tools | `billing.html` Basic card | Appeal Studio, Escalation Ladder, Payer Call Coach and profit tools aren't built yet; Ask Vici for practices is the next step. The page says "as each launches". |
| Ask Vici templates | `templates/*.docx`, `tools/templates.py`, `demo.js` (`howTo`) | Denial and benefits-check answers show numbered steps, a blank Word template and "Email me a copy" (opens the visitor's own mail app with the steps and the template link; nothing goes through Vici). Edit the wording in `tools/templates.py`, then `python3 tools/templates.py`. Templates stay blank: client details are filled in on the practice's own computer. |
| Demos | `billing.html#demo`, `credentialing.html#demo-cred`; `demo.js`, `ba-markup.js`, `cr-markup.js` | Clickable copy of each app with the apps' own demo data. Update it when screens change. **The pages load `demo.min.js`: after editing `demo.js`, `ba-markup.js` or `cr-markup.js`, run `npm install` once, then `npm run build`.** |
| Credentialing demo agreement | `demo.js` (agreement section) | Visitors give name, work email, organization and accept the Demo Terms and email notice before Credentialing opens (Mark, Dec 16). **Recorded (Dec 16)** via `data-agree-endpoint` on the demo window: `ViciSiteForms` `/agreement` saves name, email, organization, terms version, time, IP and browser in `vici-site-contacts`. The site won't open the demo if saving fails. Billing stays open. |
| Terms of use, demo terms, privacy | `terms.html` | **Draft for the attorney.** Every `[bracketed]` item needs a decision (governing law, periods, liability cap, fee shifting, email providers, contact address). Remove the yellow draft banner only after sign-off. |
| AI crawlers | `robots.txt`, `noai` meta | Known AI crawlers are told to stay away. Mark wants the big AI companies to find and recommend Vici: decision pending on letting their crawlers in (see the chat of Dec 16). At launch, turn on Cloudflare's bot blocking for the rest. |
| Share image | `share.jpg` | Hero screenshot of the old one-page site. Redo it from the new home hero. |
| Allowed sites for the forms | vici-phase1 `infra/cdk.json` `siteOrigins` | Includes `http://localhost:8090` for previews: remove it at launch and redeploy `ViciSiteForms`. |
| Canonical links | each page's `<head>` comment | Uncomment once live on vicipractice.com. |
| Search engines | `tools/dist.mjs` (`_headers`) | Every page sends `X-Robots-Tag: noindex` while it's a preview. Remove that line at launch. |

## Rules these pages keep
- No PHI anywhere: the mocks use the apps' own made-up demo practices and providers, never client names.
- Claims match the facts in both repos and what Mark and Victoria said: 14 years in mental health billing (Victoria), 180+
  providers, engineer and counselor in training (Mark), BAA with AWS, encrypted patient fields, CSV import, supervisory billing,
  CAQH/directory reminders; the fee calculator uses the app's SAMPLE rates (Sample-Aetna 90837 $118), never
  Victoria's real contracted rates.
