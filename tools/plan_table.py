"""Builds the merged plan table (cards with aligned feature rows) for billing.html and credentialing.html.
Mark, Dec 21: "clearly seen within each plan what has each feature". Edit the PLANS and ROWS here, then run
`python3 tools/plan_table.py`: it rewrites the block between the PLAN TABLE markers in each page.
Facts come from the apps' code: vici-platform app/catalog_seed.py (Billing), vici-credentialing app/tiers.py (Credentialing),
plus Mark's Dec 21 decisions (Credentialing yearly with one month free, unlimited company providers, portals coming soon)."""
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
Y, N = "Y", "N"
SOON = "SOON"

BILLING = {
    "page": "billing.html", "id": "billing", "label": "Billing Assistant plans", "featured": 2,
    "plans": [
        ("Basic", "Solo clinicians and small private practices (1 to 3 practitioners) who don't mind doing their own billing with Vici's AI tools.", "$89", "No setup fee · cancel any time · $979 a year", "Billing%20Basic%20plan"),
        ("Standard", "Small private practices with 3 to 5 practitioners that want Vici's team to take benefits checks and claim problems.", "$149", "$99 setup · cancel any time · $1,639 a year", "Billing%20Standard%20plan"),
        ("Plus", "Growing practices with 6 to 10 practitioners and more claims, including formal appeals.", "$349", "$99 setup · 6-month minimum · $3,839 a year", "Billing%20Plus%20plan"),
        ("Group", "Group practices with 11 or more practitioners and a steady flow of benefits checks and claims.", "$749", "$99 setup · 6-month minimum · $8,239 a year", "Billing%20Group%20plan"),
    ],
    "rows": [
        ("GROUP", "AI tools, ready any time"),
        ("Ask Vici", "answers with their sources", [Y, Y, Y, Y]),
        ("Appeal Studio", "a denial in, a filled appeal letter out", [Y, Y, Y, Y]),
        ("Escalation Ladder", "fix a denial step by step", [Y, Y, Y, Y]),
        ("Payer Call Coach", "before, during and after a claim status call", [Y, Y, Y, Y]),
        ("Profit tools", "", [SOON, SOON, SOON, SOON]),
        ("GROUP", "Vici's team does the work"),
        ("Benefits checks and claim problems", "sent to our team, tracked in the app", [N, Y, Y, Y]),
        ("Benefit checks a month", "with benefit checks", [N, "6", "9", "22"]),
        ("Claim problems a month", "with benefit checks / claim help only", [N, "2 / 4", "4 / 7", "10 / 17"]),
        ("Formal appeals a month", "", [N, N, "1", "2"]),
        ("Boost and Benefit Packs", "extra help for busy months", [N, Y, Y, Y]),
        ("GROUP", "Also included"),
        ("No limit on providers", "", [Y, Y, Y, Y]),
        ('<a class="link" href="credentialing.html">Vici Credentialing</a>', "at no extra cost", [N, N, Y, Y]),
    ],
}

CREDENTIALING = {
    "page": "credentialing.html", "id": "cred", "label": "Credentialing plans", "featured": 2,
    "plans": [
        ("Solo", "One clinician in private practice, keeping track of their own panels and renewals.", "$29", "1 provider · 2 users · $319 a year", "Credentialing%20Solo%20plan"),
        ("Group", "Group practices with up to 15 providers and a front desk booking clients.", "$79", "Up to 15 providers · 10 users · $869 a year", "Credentialing%20Group%20plan"),
        ("Practice", "Larger practices, up to 50 providers, that apply to new payers often.", "$149", "Up to 50 providers · unlimited users · $1,639 a year", "Credentialing%20Practice%20plan"),
        ("Credentialing company", "Companies that credential providers for several client practices.", "$299", "Unlimited providers · unlimited users · $3,289 a year", "Credentialing%20Credentialing%20company%20plan"),
    ],
    "rows": [
        ("Network status for every payer", "", [Y, Y, Y, Y]),
        ("Renewal and attestation reminders", "and the upcoming-due dashboard", [Y, Y, Y, Y]),
        ("Who-takes-it lookup", "", [Y, Y, Y, Y]),
        ("Locations and supervisory billing", "", [N, Y, Y, Y]),
        ("Team roles", "owner, credentialer, scheduler, read-only", [N, Y, Y, Y]),
        ("Spreadsheet import", "Excel or CSV", [N, Y, Y, Y]),
        ("Credentialing projects with follow-ups", "", [N, N, Y, Y]),
        ("Custom fields", "", [N, N, Y, Y]),
        ("Every client practice in one login", "", [N, N, N, Y]),
        ("Attestation log for billing", "", [N, N, N, Y]),
        ("Secure client portals", "unlimited, to share information between practices", [N, N, N, SOON]),
    ],
}


def cell(v):
    if v == Y:
        return '<span class="pt-y" aria-hidden="true">&check;</span><span class="sr-only">Included</span>'
    if v == N:
        return '<span class="pt-n" aria-hidden="true">&ndash;</span><span class="sr-only">Not included</span>'
    if v == SOON:
        return '<span class="pt-soon">Coming soon</span>'
    return f'<span class="pt-v">{escape(v)}</span>'


def build(cfg):
    f, cols = cfg["featured"], range(1, len(cfg["plans"]) + 1)
    feat = lambda i: ' is-featured' if i == f else ''
    tabs = "".join(f'<button type="button" data-pt-tab="{i}" aria-pressed="{str(i == f).lower()}">{escape(p[0])}</button>'
                   for i, p in zip(cols, cfg["plans"]))
    head = "".join(
        f'<th scope="col" class="pt-card pt-top{feat(i)}" data-col="{i}"><h3>{escape(n)}</h3>'
        f'<p class="plan-for"><b>Who it\'s for</b>{escape(who)}</p>'
        f'<p class="price"><span class="t-stat">{price}</span><span class="per">/ month</span></p>'
        f'<p class="plan-meta">{escape(meta)}</p></th>'
        for i, (n, who, price, meta, _) in zip(cols, cfg["plans"]))
    body = ""
    for row in cfg["rows"]:
        if row[0] == "GROUP":  # a heading row: the cards carry on through it, so the columns stay whole
            body += (f'\n            <tr class="pt-group"><th scope="rowgroup" class="pt-label">{escape(row[1])}</th>'
                     + "".join(f'<td class="pt-card{feat(i)}" data-col="{i}"></td>' for i in cols) + '</tr>')
            continue
        label, sub, vals = row
        sub_html = f'<small>{escape(sub)}</small>' if sub else ""
        body += (f'\n            <tr><th scope="row" class="pt-label">{label}{sub_html}</th>'
                 + "".join(f'<td class="pt-card{feat(i)}" data-col="{i}">{cell(v)}</td>' for i, v in zip(cols, vals)) + '</tr>')
    foot = "".join(
        f'<td class="pt-card pt-bottom{feat(i)}" data-col="{i}"><a class="btn {"btn--primary" if i == f else "btn--secondary"} plan-cta" '
        f'href="mailto:hello@vicipractice.example?subject={subj}">Choose this plan</a></td>'
        for i, (*_, subj) in zip(cols, cfg["plans"]))
    return f'''<!-- PLAN TABLE (built by tools/plan_table.py: edit it there, then run it) -->
        <div class="pt-tabs" role="group" aria-label="Show plan">{tabs}</div>
        <div class="pt-wrap">
          <table class="pt" data-pt data-show="{f}">
            <caption class="sr-only">{escape(cfg["label"])}: what each plan includes</caption>
            <thead><tr><td class="pt-corner"></td>{head}</tr></thead>
            <tbody>{body}
            </tbody>
            <tfoot><tr><td class="pt-corner"></td>{foot}</tr></tfoot>
          </table>
        </div>
        <!-- /PLAN TABLE -->'''


START, END = "<!-- PLAN TABLE", "<!-- /PLAN TABLE -->"
for cfg in (BILLING, CREDENTIALING):
    p = ROOT / cfg["page"]
    s = p.read_text()
    a, b = s.index(START), s.index(END) + len(END)
    p.write_text(s[:a] + build(cfg) + s[b:])
    print("updated", cfg["page"])
