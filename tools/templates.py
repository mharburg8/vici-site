#!/usr/bin/env python3
"""Writes the blank Word templates the Ask Vici demo offers (templates/*.docx). Run: python3 tools/templates.py

Blank on purpose: every client detail is a [BRACKET] the practice fills in on its own computer, so nothing about a
client ever goes through the site. Written for the demo, not copied from the Vici Library (those stay in the app).
Same .docx approach as the Billing app's Appeal Studio (vici-platform app/services/appeals.py): standard library only.
"""
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

OUT = Path(__file__).resolve().parent.parent / "templates"
W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"

HEAD = ["[Practice name]", "[Street address], [City, State ZIP]  |  Phone [phone]  |  NPI [practice NPI]", "",
        "[Today's date]", "", "[Payer name], Appeals and Reconsiderations", "[Payer address or fax number from the EOB]", ""]
CLAIM = ["Client: [Client name]    Member ID: [Member ID]    Date of birth: [Date of birth]",
         "Claim number: [Claim number]    Date(s) of service: [Date(s) of service]    Code: [CPT code, e.g. 90837]",
         "Provider: [Provider name, credentials]    NPI: [Provider NPI]", ""]
SIGN = ["", "Sincerely,", "", "[Your name]", "[Your title], [Practice name]", "[Phone]  |  [Email]"]

TEMPLATES = {
    "appeal-co-197-prior-authorization": HEAD + [
        "**Re: Request for reconsideration, CO-197 (no prior authorization)", ""] + CLAIM + [
        "We're asking you to reconsider the claim above, which was denied for no prior authorization (CO-197).", "",
        "[Keep the one that fits and delete the other:]",
        "- Authorization [authorization number] was approved on [date] and covers these dates of service. A copy is attached.",
        "- We're asking for a retro authorization because [reason, e.g. the client's coverage was confirmed after the first visit].",
        "", "Please reprocess the claim and pay it under the member's benefits.", "",
        "Attached: [the authorization approval, or the retro authorization request], [the EOB or denial notice]",
    ] + SIGN,
    "appeal-co-29-timely-filing": HEAD + [
        "**Re: Request for reconsideration, CO-29 (timely filing)", ""] + CLAIM + [
        "We're asking you to reconsider the claim above, which was denied as filed late (CO-29).", "",
        "The claim was first sent on [first submission date] and accepted by [clearinghouse name] on [acceptance date], "
        "within your [number]-day filing limit. The acceptance report is attached as proof of timely filing.", "",
        "Please reprocess the claim from its original submission date.", "",
        "Attached: [clearinghouse acceptance report], [the EOB or denial notice]",
    ] + SIGN,
    "appeal-co-109-credentialing-pending": HEAD + [
        "**Re: Appeal, CO-109 (out of network while credentialing was pending)", ""] + CLAIM + [
        "We're appealing the claim above, which was denied as out of network (CO-109).", "",
        "[Provider name] applied to join your network on [application date], before these dates of service. "
        "The application is [approved with an effective date of [date] / still in review under reference [number]].", "",
        "Please apply a retro effective date of [date] and reprocess the claim at the in-network rate.", "",
        "Attached: [proof of the application date], [the approval letter, if you have one], [the EOB or denial notice]",
    ] + SIGN,
    "benefits-check-checklist": [
        "**Benefits check checklist", "",
        "Payer: [Payer name]    Phone or portal used: [where you checked]    Reference number: [call reference]",
        "Checked by: [your name]    Date: [date]", "",
        "**Client and plan (fill in on your own computer)",
        "Client: [Client name]    Member ID: [Member ID]    Date of birth: [Date of birth]", "",
        "**Ask about",
        "[ ] Plan is active for the date of the first visit",
        "[ ] [Provider name] is in network for this plan",
        "[ ] Outpatient mental health copay: [$]",
        "[ ] Deductible left this year: [$]    Coinsurance after it: [%]",
        "[ ] Visit limit per year: [number, or none]",
        "[ ] Prior authorization needed for [CPT code, e.g. 90837]: [yes / no]",
        "[ ] Video visits covered the same way: [yes / no]; place of service [02 or 10]; modifier 95 needed: [yes / no]",
        "", "**Notes", "[anything the payer said that you'll want later]",
    ],
}


def para(text: str) -> str:
    bold = text.startswith("**")
    text = text[2:] if bold else text
    run = f'<w:r>{"<w:rPr><w:b/></w:rPr>" if bold else ""}<w:t xml:space="preserve">{escape(text)}</w:t></w:r>' if text else ""
    return f"<w:p><w:pPr><w:spacing w:after=\"60\"/></w:pPr>{run}</w:p>"


def docx(lines: list[str]) -> bytes:
    import io
    doc = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="{W}"><w:body>'
           + "".join(para(x) for x in lines) +
           '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1080" w:right="1080" w:bottom="1080" '
           'w:left="1080" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>')
    styles = (f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="{W}"><w:docDefaults>'
              '<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/>'
              '</w:rPr></w:rPrDefault></w:docDefaults></w:styles>')
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships '
            'xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" '
            'Target="styles.xml"/></Relationships>')
    types = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types '
             'xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
             '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
             '<Default Extension="xml" ContentType="application/xml"/>'
             '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.'
             'wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/'
             'vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>')
    root = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships '
            'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
            'Target="word/document.xml"/></Relationships>')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in (("[Content_Types].xml", types), ("_rels/.rels", root), ("word/document.xml", doc),
                           ("word/styles.xml", styles), ("word/_rels/document.xml.rels", rels)):
            info = zipfile.ZipInfo(name, date_time=(2026, 12, 24, 0, 0, 0))   # fixed date: same bytes every run
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, data)
    return buf.getvalue()


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, lines in TEMPLATES.items():
        (OUT / f"{name}.docx").write_bytes(docx(lines))
        print(f"templates/{name}.docx")
