"""Build 02_Excel/PFEPL_AI_Research_Database.xlsx from 01_Website/src/data/research.json."""
import json
import os

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, "01_Website", "src", "data", "research.json"), encoding="utf-8"))

FONT = "Calibri"
HDR_FILL = PatternFill("solid", fgColor="1F2A37")
HDR_FONT = Font(name=FONT, bold=True, color="FFFFFF", size=11)
BODY = Font(name=FONT, size=10)
LINK = Font(name=FONT, size=10, color="0563C1", underline="single")
THIN = Side(style="thin", color="D0D4D9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical="top")
GREEN, AMBER, RED = "D9EAD3", "FFF2CC", "F4CCCC"

wb = Workbook()
wb.remove(wb.active)


def vf(v):
    v = v or ""
    return "[V]" if "[V]" in v else "[P]" if "[P]" in v else "[K]" if "[K]" in v else v


def sheet(name, headers, rows, widths, link_cols=(), vf_cols=(), diff_cols=(), level_cols=(), note=None):
    ws = wb.create_sheet(name)
    r0 = 1
    if note:
        ws.cell(1, 1, note).font = Font(name=FONT, italic=True, size=10, color="555555")
        ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=min(len(headers), 8))
        ws.cell(1, 1).alignment = Alignment(wrap_text=True, vertical="center")
        ws.row_dimensions[1].height = 32
        r0 = 2
    for c, h in enumerate(headers, 1):
        cell = ws.cell(r0, c, h)
        cell.font, cell.fill, cell.border = HDR_FONT, HDR_FILL, BORDER
        cell.alignment = Alignment(wrap_text=True, vertical="center")
    ws.row_dimensions[r0].height = 34
    for i, row in enumerate(rows, r0 + 1):
        for c, v in enumerate(row, 1):
            cell = ws.cell(i, c, v)
            cell.font, cell.alignment, cell.border = BODY, WRAP, BORDER
            if (c - 1) in link_cols and isinstance(v, str) and v.startswith("http"):
                cell.hyperlink = v
                cell.font = LINK
    for c, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(c)].width = w
    last = r0 + len(rows)
    ws.freeze_panes = ws.cell(r0 + 1, 2)
    ws.auto_filter.ref = f"A{r0}:{get_column_letter(len(headers))}{last}"
    for c in vf_cols:
        col = get_column_letter(c + 1)
        rng = f"{col}{r0 + 1}:{col}{last}"
        ws.conditional_formatting.add(rng, FormulaRule(formula=[f'LEFT({col}{r0 + 1},3)="[V]"'], fill=PatternFill("solid", bgColor=GREEN, fgColor=GREEN)))
        ws.conditional_formatting.add(rng, FormulaRule(formula=[f'LEFT({col}{r0 + 1},3)="[P]"'], fill=PatternFill("solid", bgColor=AMBER, fgColor=AMBER)))
        ws.conditional_formatting.add(rng, FormulaRule(formula=[f'LEFT({col}{r0 + 1},3)="[K]"'], fill=PatternFill("solid", bgColor=RED, fgColor=RED)))
    for c in tuple(diff_cols) + tuple(level_cols):
        col = get_column_letter(c + 1)
        rng = f"{col}{r0 + 1}:{col}{last}"
        for txt, colr in (("Easy", GREEN), ("Intermediate", AMBER), ("Advanced", RED), ("Low", GREEN), ("Medium", AMBER), ("High", RED)):
            ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=[f'"{txt}"'], fill=PatternFill("solid", bgColor=colr, fgColor=colr)))
    ws.sheet_view.zoomScale = 100
    return ws, r0, last


# ---------------------------------------------------------------- Sheet 1 Case Studies
rows = [[i + 1, c["project"], c["country"], c["organisation"], c["category"], c["problem"], c["ai_tech"], c["tools"], c["methodology"],
         c["key_result"], c["relevance"], c["url"], c["alt_url"], vf(c["verified"]), c["source_type"]] for i, c in enumerate(D["cases"])]
sheet("Case Studies", ["Serial Number", "Project Name", "Country", "Organisation", "Project Category", "Problem Statement", "AI Technology", "Tools Used",
                       "Methodology", "Key Quantitative Result", "Relevance to PFEPL", "Source URL", "Alternate URL", "Verified Flag", "Source Type"],
      rows, [8, 34, 14, 28, 16, 38, 34, 30, 42, 44, 36, 38, 34, 9, 16], link_cols=(11, 12), vf_cols=(13,))

# ---------------------------------------------------------------- Sheet 2 Research Papers
rows = [[p["id"], p["title"], p["authors"], p["year"], p["venue"], p["study_location"], p["objective"], p["algorithm"], p["dataset"], p["methodology"],
         p["key_result"], p["pfepl_module"], p["doi_url"], p["alt_url"], vf(p["verified"]), p["source_type"]] for p in D["papers"]]
sheet("Research Papers", ["Paper ID", "Research Paper Title", "Authors", "Publication Year", "Journal / Conference", "Study Location", "Research Objective", "AI/ML Algorithm",
                          "Dataset Used", "Methodology", "Key Quantitative Result", "Relevance to PFEPL Module", "DOI / URL", "Alternate URL", "Verified Flag", "Source Type"],
      rows, [8, 46, 28, 10, 28, 22, 38, 30, 34, 42, 46, 22, 40, 36, 9, 14], link_cols=(12, 13), vf_cols=(14,))

# ---------------------------------------------------------------- Sheet 3 Data Sources
rows = [[d["name"], d["category"], d["source_org"], d["url"], d["coverage"], d["resolution"], d["format"], d["temporal"], d["licence"], d["pfepl_project"],
         d["application"], {"Public real dataset": "Real", "Synthetic": "Synthetic"}.get(d["kind"], d["kind"]), vf(d["verified"]) if d["verified"].startswith("[") else d["verified"]]
        for d in D["datasets"]]
sheet("Data Sources for PFEPL", ["Dataset Name", "Data Category", "Source Organisation", "Access URL", "Geographic Coverage", "Spatial Resolution", "Data Format", "Temporal Coverage",
                                 "Licence", "Relevant Project", "Application", "Synthetic / Real", "Verification Status"],
      rows, [36, 20, 28, 40, 24, 20, 20, 22, 40, 22, 40, 26, 16], link_cols=(3,), vf_cols=(12,),
      note="Real = publicly available; Synthetic = generated in this research (files in 04_Datasets/Synthetic_Data); PFEPL-owned = exists from past work, not yet inspected; Proposed = still to be collected.")

# ---------------------------------------------------------------- Sheet 4 Tools
rows = [[t["name"], t["category"], t["developer"], t["function"], t["pfepl_project"], t["input"], t["output"], t["licence_type"],
         t["pricing"] + (f"  ({t['pricing_url']})" if t.get("pricing_url") else ""), t["hardware"], t["difficulty"], t["api"], t["url"], t["limitations"], t["recommendation"], vf(t["verified"]),
         "; ".join(sorted({u["project"] for u in t["uses"]})), " | ".join(f"{k}: {v}" for k, v in {u["area"]: u["how"] for u in t["uses"]}.items())]
        for t in D["tools"]]
ws4, r0, last = sheet("AI Tools & Software", ["Tool Name", "Technology Category", "Company / Developer", "Primary Function", "Relevant Project", "Input Data", "Output",
                                              "Open Source / Paid", "Pricing / Pricing URL", "Hardware Requirements", "Difficulty Level", "API Availability", "Official URL",
                                              "Limitations", "Recommendation", "Verified Flag", "PFEPL Projects It Could Serve", "How It Could Be Used (by project area)"],
                      rows, [26, 22, 22, 40, 24, 28, 28, 20, 46, 26, 13, 12, 38, 40, 40, 9, 60, 80], link_cols=(12,), vf_cols=(15,), diff_cols=(10,))

# ---------------------------------------------------------------- Sheet 4b Project-Tool Map
rows = []
for t in D["tools"]:
    for u in t["uses"]:
        rows.append([u["project"], u["area"], "Tool", t["name"], t["category"], "", u["how"], t["difficulty"], vf(t["verified"])])
rel = {1: "Supporting", 2: "Useful", 3: "Core"}
for tc in D["tech"]:
    for u in tc["uses"]:
        rows.append([u["project"], u["area"], "Technology", tc["name"], "", rel[u["level"]], u["how"], tc["level"], ""])
rows.sort(key=lambda r: (r[0], r[2], r[3]))
sheet("Project-Tool Map", ["PFEPL Project", "Project Area", "Type", "Tool / Technology", "Tool Category", "Relevance (technology only)", "How It Could Be Used", "Difficulty Level", "Verified Flag"],
      rows, [46, 30, 12, 34, 22, 16, 70, 13, 9], vf_cols=(8,), diff_cols=(7,),
      note="Proposed uses from the research team: which tools and technologies could support which PFEPL projects (projects as listed on the PFEPL website). Not completed PFEPL work. Filter by project, type or tool.")

# ---------------------------------------------------------------- Sheet 5 Project Opportunities
rows = []
rec_model = {"lidar": "Point-cloud segmentation (KPConv / RandLA-Net) + rule filters", "river": "U-Net water/channel mapping; gradient boosting runoff", "dam": "U-Net / YOLO crack detection; HST + isolation forest",
             "rockfall": "M3C2 change detection; YOLO barrier defects", "landslide": "Random forest / XGBoost; U-Net; InSAR time series", "railway": "YOLO asset detection; SAM",
             "highway": "YOLO (RDD2022-trained)", "drone": "SAM / U-Net feature extraction", "gis": "SAM; LLM text-to-SQL", "geotech": "Gaussian process / RF; LLM report drafting",
             "construction": "YOLO defects; LLM document extraction", "water": "LSTM / gradient boosting; HEC-RAS surrogate", "documents": "LLM + RAG; OCR"}
for a in D["areas"]:
    rows.append([a["name"], "; ".join(a["existing"]), "; ".join(a["ai"][:2]), "; ".join(a["ai"]), rec_model[a["id"]], ", ".join(a["tech"]),
                 "Real: " + "; ".join(a["data_real"]) + " | Synthetic: " + "; ".join(a["data_syn"]), "; ".join(a["outputs"]), a["difficulty"],
                 "Easy: " + a["levels"]["Easy"] + " | Intermediate: " + a["levels"]["Intermediate"] + " | Advanced: " + a["levels"]["Advanced"], a["value"], a["priority"]])
for p in D["products"]:
    rows.append([p["name"] + " (product)", p["problem"], p["what"], p["what"], p["models"], p["stack"], p["data"], p["outputs"], p["level"],
                 f"Indicative {p['months']} months; users: {p['users']}", p["commercial"], "High" if p["priority"] <= 4 else "Medium" if p["priority"] <= 8 else "Longer-term"])
sheet("Project Opportunities", ["Project Name", "Existing Workflow", "AI Opportunity", "Proposed Solution", "Recommended Model", "Recommended Tools", "Dataset Requirements", "Expected Output",
                                "Difficulty Level", "Development Requirements", "Business Value", "Priority"],
      rows, [30, 50, 44, 56, 36, 36, 56, 40, 13, 60, 40, 11], diff_cols=(8,),
      note="Rows 1-13: project research areas. Remaining rows: proposed products (research directions, not confirmed products). Months and effort are indicative planning estimates.")

# ---------------------------------------------------------------- Sheet 6 Risks
rows = [[r["id"], r["category"], r["desc"], r["impact"], r["prob"], r["mitigation"], r["validation"], r["team"]] for r in D["risks"]]
ws6, r0, last = sheet("Risks", ["Risk ID", "Risk Category", "Risk Description", "Impact", "Probability", "Mitigation", "Validation Requirements", "Responsible Team"],
                      rows, [9, 18, 56, 10, 11, 52, 38, 20], level_cols=(3, 4))
ws6.cell(last + 2, 2, "High-impact risks").font = Font(name=FONT, bold=True)
ws6.cell(last + 2, 3, f'=COUNTIF(D{r0 + 1}:D{last},"High")')
ws6.cell(last + 3, 2, "High-probability risks").font = Font(name=FONT, bold=True)
ws6.cell(last + 3, 3, f'=COUNTIF(E{r0 + 1}:E{last},"High")')
ws6.cell(last + 4, 2, "Total risks").font = Font(name=FONT, bold=True)
ws6.cell(last + 4, 3, f"=COUNTA(A{r0 + 1}:A{last})")

# ---------------------------------------------------------------- Sheet 7 KPIs
rows = [[k["project"], k["kpi"], k["method"], k["baseline"], k["target"], k["source"], k["validation"]] for k in D["kpis"]]
sheet("KPIs", ["Project", "KPI", "Measurement Method", "Baseline", "Target", "Data Source", "Validation Method"], rows, [34, 46, 38, 34, 34, 32, 40],
      note="Baselines and targets are intentionally not filled in: no PFEPL measurements exist yet. They must be measured during pilots and then agreed by PFEPL management.")

# ---------------------------------------------------------------- Sheet 8 About
ws = wb.create_sheet("About")
ws.column_dimensions["A"].width = 30
ws.column_dimensions["B"].width = 120
ws.sheet_view.showGridLines = False
ws["A1"] = "PFEPL - AI, ML & Geospatial Technology Research Database"
ws["A1"].font = Font(name=FONT, bold=True, size=16)
about = [
    ("Research objectives", "Identify where AI, ML, deep learning, generative AI, LLMs, computer vision, GIS and remote sensing can improve PFEPL's existing services and projects, and which of them can become PFEPL-owned products."),
    ("Company source", f"{D['meta']['company_source']}. Only facts stated on the public website are used for PFEPL's services and projects. The website lists 3 service pages and 14 projects; it does not mention LiDAR, river-linking or named software."),
    ("Research methodology", "1) Read every PFEPL web page. 2) Organise research by PFEPL service and project, not by technology. 3) For each area, compare the existing workflow with a proposed AI workflow. 4) Find published papers, documented case studies, public datasets and tools. 5) Classify each as Easy, Intermediate or Advanced."),
    ("Verification methodology", "Papers: title, authors, year and DOI checked against Crossref (or arXiv for preprints); results taken only from the abstract. Case studies: confirmed on the source page. Datasets and tools: official page fetched for licence, pricing, access. Prices and licences change: re-check before purchase."),
    ("[V] Verified", "Checked directly against an authoritative source page or registry record."),
    ("[P] Partially verified", "Some fields confirmed; others (e.g. abstract, price, licence) could not be read or come from search snippets."),
    ("[K] Needs further checking", "Not confirmed from a source. Do not rely on it without checking."),
    ("Source categories", "Government; Academic (peer-reviewed); Industry; Vendor case study (self-reported results); News; Journal / Conference / Preprint / Review (papers)."),
    ("Easy", D["levels"]["Easy"]),
    ("Intermediate", D["levels"]["Intermediate"]),
    ("Advanced", D["levels"]["Advanced"]),
    ("Real data", "Publicly available datasets from authoritative sources. PFEPL-owned datasets are listed separately and have not been inspected."),
    ("Synthetic data", "Data generated by code in scripts/generate_synthetic.py (seed 42) to demonstrate workflows. It is never PFEPL project data and says nothing about field accuracy. Files: 04_Datasets/Synthetic_Data."),
    ("Proposed data", "Datasets that do not yet exist and would have to be collected in pilots."),
    ("No invented results", "No PFEPL accuracy, baseline, target or project result appears anywhere. Results in the papers and case-study sheets are published results by other authors. Effort and duration estimates are indicative."),
    ("How to use", "Each sheet has a frozen header and filters. Filter Verified Flag to [V] for the most reliable items. Filter Difficulty Level to plan by level. Click blue links to open DOIs and official pages. The website (01_Website) shows the same data interactively."),
]
for i, (k, v) in enumerate(about, 3):
    ws.cell(i, 1, k).font = Font(name=FONT, bold=True, size=11)
    ws.cell(i, 2, v).font = BODY
    ws.cell(i, 2).alignment = WRAP
    ws.cell(i, 1).alignment = WRAP
    ws.row_dimensions[i].height = max(18, 15 * (len(v) // 115 + 1))
r = len(about) + 5
ws.cell(r, 1, "Workbook summary (live formulas)").font = Font(name=FONT, bold=True, size=12)
summ = [("Case studies", "='Case Studies'!A:A", "COUNT"), ("Research papers", "", "")]
lines = [
    ("Case studies", "=COUNTA('Case Studies'!B2:B500)"),
    ("Research papers", "=COUNTA('Research Papers'!B2:B500)"),
    ("Datasets (all types)", "=COUNTA('Data Sources for PFEPL'!A3:A500)"),
    ("Tools", "=COUNTA('AI Tools & Software'!A2:A500)"),
    ("Papers marked [V]", "=COUNTIF('Research Papers'!O2:O500,\"[V]\")"),
    ("Case studies marked [V]", "=COUNTIF('Case Studies'!N2:N500,\"[V]\")"),
    ("Tools marked [V]", "=COUNTIF('AI Tools & Software'!P2:P500,\"[V]\")"),
    ("Easy tools", "=COUNTIF('AI Tools & Software'!K2:K500,\"Easy\")"),
    ("Intermediate tools", "=COUNTIF('AI Tools & Software'!K2:K500,\"Intermediate\")"),
    ("Advanced tools", "=COUNTIF('AI Tools & Software'!K2:K500,\"Advanced\")"),
    ("Synthetic datasets", "=COUNTIF('Data Sources for PFEPL'!L3:L500,\"Synthetic\")"),
    ("Real public datasets", "=COUNTIF('Data Sources for PFEPL'!L3:L500,\"Real\")"),
]
for i, (k, f) in enumerate(lines, r + 1):
    ws.cell(i, 1, k).font = BODY
    c = ws.cell(i, 2, f)
    c.font = BODY
    c.alignment = Alignment(horizontal="left")
ws.cell(r + len(lines) + 2, 1, f"Generated {D['meta']['generated']}").font = Font(name=FONT, italic=True, size=9, color="777777")

for w in wb.worksheets:
    w.sheet_properties.tabColor = "1F2A37" if w.title != "About" else "B4492F"
wb.move_sheet("About", offset=0)
out = os.path.join(ROOT, "02_Excel", "PFEPL_AI_Research_Database.xlsx")
try:
    wb.save(out)
except PermissionError:
    out = out.replace('.xlsx', '_UPDATED.xlsx')
    wb.save(out)
    print('Original is open in Excel; saved as', out)
print("saved", out, [w.title for w in wb.worksheets])
