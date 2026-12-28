#!/usr/bin/env python3
"""Turn one business case JSON file into the standard RASTA files.

    python3 build.py <case.json> [--out <folder>] [--check]

Writes, next to the JSON unless --out is given:
    <Business>-Business-Case-Summary-<call date>.pdf   to share
    <Business>-TEAM-ONLY-Notes-<call date>.md          never to share

--check runs the checks and writes nothing. Python standard library only; the
PDF needs Chrome, Chromium or Edge, or the weasyprint package. With none of
them it leaves an .html file to print to PDF by hand.
"""
import argparse, base64, datetime as dt, glob, html, json, os, re, shutil, subprocess, sys, tempfile
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"
SOURCES = {"Call", "Application", "Website", "LinkedIn", "Document", "RASTA records", "Estimate"}
DESKS = {"Legal and compliance", "Marketing and content", "Mentorship and market connect",
         "Technology", "Finance", "Soft skills", "HR and interns"}
TRACKS = {"Market and sales", "Operations", "Finance and compliance",
          "People and owner capacity", "Funding readiness"}
# Section: (fields every row needs, fewest rows, most rows)
ROWS = {
    "snapshot": (("label", "value", "source"), 6, 12),
    "offers": (("name", "buyer", "price", "status"), 1, 6),
    "blockers": (("title", "text"), 1, 4),
    "goals": (("goal", "today", "target"), 1, 6),
    "actions": (("action", "owner", "by", "basis"), 2, 12),
    "risks": (("risk", "response"), 1, 4),
}
TEXT = ("one_line", "in_short", "recommendation")


def words(value):
    return len(str(value).split())


def day(iso):
    d = dt.date.fromisoformat(iso)
    return f"{d.day} {d:%B %Y}"


def esc(value):
    return html.escape(str(value), quote=False)


def shared_part(case):
    return {k: v for k, v in case.items() if k not in ("team_notes", "withhold")}


def strings(value, path=""):
    if isinstance(value, dict):
        for k, v in value.items():
            yield from strings(v, f"{path}.{k}" if path else k)
    elif isinstance(value, list):
        for i, v in enumerate(value):
            yield from strings(v, f"{path}[{i + 1}]")
    elif value is not None:
        yield path, str(value)


def check(case):
    """Errors stop the build. Warnings are for the writer to judge."""
    errors, warnings = [], []
    if not (case.get("business") or {}).get("name"):
        errors.append("business.name is missing")
    if not case.get("founders"):
        errors.append("founders is missing")
    call = case.get("call") or {}
    for label, value in (("call.date", call.get("date")), ("prepared", case.get("prepared"))):
        try:
            dt.date.fromisoformat(value or "")
        except (TypeError, ValueError):
            errors.append(f"{label} must be a date like 2026-12-26")
    for field in ("type", "with"):
        if not call.get(field):
            errors.append(f"call.{field} is missing")
    for field in TEXT:
        if not case.get(field):
            errors.append(f"{field} is missing")

    for name, (fields, low, high) in ROWS.items():
        rows = case.get(name) or []
        if len(rows) < low:
            errors.append(f"{name} needs at least {low} row(s); write 'Not discussed' or 'To confirm' rather than leaving it out")
        if len(rows) > high:
            warnings.append(f"{name} has {len(rows)} rows; keep the {high} that matter most")
        for i, row in enumerate(rows, 1):
            for field in fields:
                if not str(row.get(field, "")).strip():
                    errors.append(f"{name} row {i}: {field} is empty")
    for i, row in enumerate(case.get("snapshot") or [], 1):
        for source in re.split(r",\s*", row.get("source", "")):
            if source and source not in SOURCES:
                errors.append(f"snapshot row {i}: unknown source '{source}'; use {', '.join(sorted(SOURCES))}")
    for i, row in enumerate(case.get("actions") or [], 1):
        if row.get("basis") not in ("On the call", "Suggested"):
            errors.append(f"actions row {i}: basis must be 'On the call' or 'Suggested'")
    if not (case.get("focus") or {}).get("now"):
        errors.append("focus.now is missing")
    for field in ("working", "confirm"):
        if not case.get(field):
            errors.append(f"{field} is missing")
    support = case.get("support") or {}
    for track in support.get("tracks") or []:
        if track not in TRACKS:
            errors.append(f"unknown growth track '{track}'")
    if not support.get("desks"):
        errors.append("support.desks is missing")
    for row in support.get("desks") or []:
        if row.get("desk") not in DESKS:
            errors.append(f"unknown support desk '{row.get('desk')}'")

    # What must never reach the shared PDF.
    if "withhold" not in case or "team_notes" not in case:
        errors.append("team_notes and withhold must both be present; use [] when there is nothing to hold back")
    for path, value in strings(shared_part(case)):
        for term in case.get("withhold") or []:
            if re.search(rf"(?<!\w){re.escape(term)}(?!\w)", value, re.I):
                errors.append(f"{path} contains '{term}', which is on the withhold list")
        if re.search(r"[\w.+-]+@[\w-]+\.\w+", value) or re.search(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)", value):
            errors.append(f"{path} contains an email address or phone number")
        if "\u2014" in value or "\u2013" in value:
            errors.append(f"{path} contains a long dash; use a comma, a full stop or 'to'")
        if re.search(r"\[TBC|TODO|<[^>]+>", value):
            errors.append(f"{path} still contains a placeholder")
    if words(case.get("in_short", "")) > 110:
        warnings.append("in_short is over 110 words")
    if words(case.get("recommendation", "")) > 70:
        warnings.append("recommendation is over 70 words")
    return errors, warnings


def data_uri(path, mime):
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def css():
    faces = []
    ext = "U+100-2BA,U+2BD-2C5,U+2C7-2CC,U+2CE-2D7,U+2DD-2FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C4"
    latin = "U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-206F,U+20AC,U+2122,U+2212"
    for family, stem, weight in (("Fraunces", "fraunces", "500 600"), ("Inter", "inter", "100 900")):
        for suffix, rng in (("latin", latin), ("latin-ext", ext)):
            uri = data_uri(ASSETS / "fonts" / f"{stem}-{suffix}.woff2", "font/woff2")
            faces.append(f"@font-face{{font-family:'{family}';font-weight:{weight};src:url({uri}) format('woff2');unicode-range:{rng}}}")
    return "".join(faces) + (ASSETS / "style.css").read_text(encoding="utf-8")


def table(headers, rows, cls=""):
    head = "".join(f"<th scope='col'>{esc(h)}</th>" for h in headers)
    body = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in row) + "</tr>" for row in rows)
    return f"<table class='{cls}'><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table>"


def points(rows):
    return "<ul class='points'>" + "".join(
        f"<li><strong>{esc(r['title'])}</strong> {esc(r['text'])}</li>" for r in rows) + "</ul>"


def plain(items):
    return "<ul>" + "".join(f"<li>{esc(i)}</li>" for i in items) + "</ul>"


def section(title, body, note=""):
    note = f"<p class='note'>{esc(note)}</p>" if note else ""
    return f"<section><h2>{esc(title)}</h2>{note}{body}</section>"


def page(case):
    name, call, focus, support = case["business"]["name"], case["call"], case["focus"], case["support"]
    out = []
    if case.get("changes"):
        out.append(section("What changed since the last call", plain(case["changes"])))
    out.append(section("The business in short",
        f"<p class='lead'>{esc(case['in_short'])}</p>"
        f"<div class='call'><h3>Our recommendation</h3><p>{esc(case['recommendation'])}</p></div>"))
    out.append(section("Snapshot", table(("Point", "What we know", "Source"),
        [(f"<strong>{esc(r['label'])}</strong>", esc(r["value"]), esc(r["source"])) for r in case["snapshot"]], "snapshot")))
    out.append(section("What they sell", table(("Offer", "Who buys", "Price", "Where it stands"),
        [(f"<strong>{esc(r['name'])}</strong>", esc(r["buyer"]), esc(r["price"]), esc(r["status"])) for r in case["offers"]], "offers")))
    out.append(section("What is working", plain(case["working"])))
    out.append(section("What is holding growth back", points(case["blockers"])))
    body = points(focus["now"])
    if focus.get("numbers"):
        body += f"<p class='figure'>{esc(focus['numbers'])}</p>"
    if focus.get("later"):
        body += f"<p><strong>Leave for later.</strong> {esc(focus['later'])}</p>"
    out.append(section("Where to focus now", body))
    out.append(section("Goals for the programme", table(("Goal", "Today", "By the end of the programme"),
        [(f"<strong>{esc(r['goal'])}</strong>", esc(r["today"]), esc(r["target"])) for r in case["goals"]], "goals")))
    out.append(section("Next steps", table(("Action", "Who", "By", "Basis"),
        [(esc(r["action"]), esc(r["owner"]), esc(r["by"]), esc(r["basis"])) for r in case["actions"]], "actions"),
        case.get("actions_note", "")))
    body = ""
    if support.get("tracks"):
        body += f"<p><strong>Growth track:</strong> {esc(', '.join(support['tracks']))}</p>"
    if support.get("mentor"):
        body += f"<p><strong>Mentor:</strong> {esc(support['mentor'])}</p>"
    body += table(("Support desk", "What it would help with"),
                  [(f"<strong>{esc(r['desk'])}</strong>", esc(r["for"])) for r in support["desks"]], "desks")
    out.append(section("How RASTA can help", body))
    out.append(section("Risks to watch", table(("Risk", "What to do about it"),
        [(f"<strong>{esc(r['risk'])}</strong>", esc(r["response"])) for r in case["risks"]], "risks")))
    out.append(section("Still to confirm", "<ol>" + "".join(f"<li>{esc(i)}</li>" for i in case["confirm"]) + "</ol>"))

    meta = [("Founders", case["founders"]), (call["type"], day(call["date"])),
            ("With", ", ".join(call["with"])), ("Prepared", day(case["prepared"]))]
    meta = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in meta)
    status = f"<p class='status'>{esc(case['status_note'])}</p>" if case.get("status_note") else ""
    foot = json.dumps(f"RASTA  |  {name}  |  {day(call['date'])}", ensure_ascii=False)
    return (f"<!doctype html><html lang='en'><head><meta charset='utf-8'>"
            f"<title>{esc(name)}: business case summary, {day(call['date'])}</title>"
            f"<style>{css()}@page{{@bottom-left{{content:{foot}}}}}</style></head><body>"
            f"<header><img src='{data_uri(ASSETS / 'rasta-logo.jpg', 'image/jpeg')}' alt='RASTA'>"
            f"<p class='eyebrow'>Business case summary</p><h1>{esc(name)}</h1>"
            f"<p class='tag'>{esc(case['one_line'])}</p><dl>{meta}</dl></header>"
            f"<main>{''.join(out)}</main>{status}</body></html>")


def notes(case):
    lines = [f"# TEAM ONLY: {case['business']['name']}", "",
             f"{case['call']['type']}, {day(case['call']['date'])}. Do not forward this file to the founder, mentors or partners.", ""]
    if not case["team_notes"]:
        lines += ["Nothing was held back from the shared summary."]
    for n in case["team_notes"]:
        lines += [f"## {n['title']}", "", n["text"], ""]
    return "\n".join(lines).rstrip() + "\n"


def browser():
    names = ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "chrome")
    paths = [os.environ.get("CHROME_PATH")] + [shutil.which(n) for n in names] + [
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"]
    for root in ("~/.cache/ms-playwright", "~/Library/Caches/ms-playwright", "/opt/pw-browsers"):
        paths += sorted(glob.glob(os.path.expanduser(f"{root}/chromium*/**/chrome*"), recursive=True), reverse=True)
    return next((p for p in paths if p and os.path.isfile(p) and os.access(p, os.X_OK)), None)


def to_pdf(markup, target):
    found = browser()
    if found:
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            src, made = Path(tmp) / "case.html", Path(tmp) / "case.pdf"
            src.write_text(markup, encoding="utf-8")
            args = [found, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--no-first-run",
                    f"--user-data-dir={tmp}/profile", f"--print-to-pdf={made}", src.as_uri()]
            if hasattr(os, "geteuid") and os.geteuid() == 0:
                args.insert(1, "--no-sandbox")
            try:
                subprocess.run(args, capture_output=True, timeout=90)
            except subprocess.TimeoutExpired:
                pass  # Some builds print the file and then do not exit.
            if made.exists() and made.stat().st_size:
                shutil.copyfile(made, target)
                return True
    try:
        from weasyprint import HTML
        HTML(string=markup).write_pdf(target)
        return True
    except Exception:
        return False


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("case", type=Path)
    ap.add_argument("--out", type=Path)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    case = json.loads(args.case.read_text(encoding="utf-8"))
    errors, warnings = check(case)
    for w in warnings:
        print(f"CHECK  {w}")
    for e in errors:
        print(f"ERROR  {e}")
    if errors:
        sys.exit("Nothing was written. Fix the errors above and run again.")
    if args.check:
        return print("All checks passed.")
    out = args.out or args.case.parent
    out.mkdir(parents=True, exist_ok=True)
    stem = re.sub(r"[^A-Za-z0-9]+", "-", case["business"].get("short_name") or case["business"]["name"]).strip("-")
    date = case["call"]["date"]
    pdf = out / f"{stem}-Business-Case-Summary-{date}.pdf"
    team = out / f"{stem}-TEAM-ONLY-Notes-{date}.md"
    markup = page(case)
    if to_pdf(markup, pdf):
        count = len(re.findall(rb"/Type\s*/Page\b(?!s)", pdf.read_bytes()))
        print(f"PDF    {pdf} ({count or '?'} pages)")
        if count > 3:
            print("CHECK  over 3 pages; cut the least useful rows")
    else:
        fallback = pdf.with_suffix(".html")
        fallback.write_text(markup, encoding="utf-8")
        print(f"NO PDF No browser or weasyprint found. Open {fallback} and print it to PDF.")
    team.write_text(notes(case), encoding="utf-8")
    print(f"NOTES  {team}")


if __name__ == "__main__":
    main()
