"""Build 03_Research_Document/PFEPL_AI_Research_Report.docx (and PDF via Word if installed)."""
import json
import os
import subprocess

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, "01_Website", "src", "data", "research.json"), encoding="utf-8"))
SYN = json.load(open(os.path.join(ROOT, "04_Datasets", "Synthetic_Data", "synthetic_summary.json"), encoding="utf-8"))
VIS = os.path.join(ROOT, "04_Datasets", "Sample_Visualisations")
TITLE = "PFEPL — Artificial Intelligence, Machine Learning & Geospatial Technology Research and Development Strategy"
INK = RGBColor(0x1C, 0x1B, 0x19)
RUST = RGBColor(0xB4, 0x49, 0x2F)

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
for m in ("left_margin", "right_margin"):
    setattr(sec, m, Cm(2.2))
sec.top_margin, sec.bottom_margin = Cm(2.2), Cm(2.0)

st = doc.styles
st["Normal"].font.name = "Calibri"
st["Normal"].font.size = Pt(10.5)
st["Normal"].paragraph_format.space_after = Pt(6)
st["Normal"].paragraph_format.line_spacing = 1.12
for name, size, color in (("Heading 1", 20, INK), ("Heading 2", 14, INK), ("Heading 3", 11.5, RUST)):
    s = st[name]
    s.font.name, s.font.size, s.font.bold, s.font.color.rgb = "Calibri", Pt(size), True, color
    s.paragraph_format.space_before = Pt(16 if name == "Heading 1" else 10)
    s.paragraph_format.space_after = Pt(6)
    s.paragraph_format.keep_with_next = True


def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hexcolor)
    tcPr.append(shd)


def para(text, bold=False, italic=False, size=None, color=None, align=None, style=None):
    p = doc.add_paragraph(style=style)
    r = p.add_run(text)
    r.bold, r.italic = bold, italic
    if size:
        r.font.size = Pt(size)
    if color:
        r.font.color.rgb = color
    if align:
        p.alignment = align
    return p


def bullets(items, style="List Bullet"):
    for i in items:
        p = doc.add_paragraph(style=style)
        p.paragraph_format.space_after = Pt(2)
        if isinstance(i, tuple):
            r = p.add_run(i[0] + " ")
            r.bold = True
            p.add_run(i[1])
        else:
            p.add_run(i)


def table(headers, rows, widths=None, size=8.5, hdr="1F2A37"):
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = ""
        r = c.paragraphs[0].add_run(h)
        r.bold, r.font.size, r.font.color.rgb = True, Pt(size), RGBColor(255, 255, 255)
        shade(c, hdr)
    # repeat header row
    trPr = t.rows[0]._tr.get_or_add_trPr()
    th = OxmlElement("w:tblHeader")
    th.set(qn("w:val"), "true")
    trPr.append(th)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(0)
            r = p.add_run(str(v))
            r.font.size = Pt(size)
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                row.cells[i].width = Cm(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def callout(text, fill="FCF6E8"):
    t = doc.add_table(rows=1, cols=1)
    t.style = "Table Grid"
    c = t.rows[0].cells[0]
    shade(c, fill)
    c.text = ""
    r = c.paragraphs[0].add_run(text)
    r.font.size = Pt(9.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)


def figure(name, caption, width=16):
    path = os.path.join(VIS, name)
    if os.path.exists(path):
        doc.add_picture(path, width=Cm(width))
        doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
        para(caption, italic=True, size=8.5, align=WD_ALIGN_PARAGRAPH.CENTER)


def H1(t):
    doc.add_heading(t, 1)


def H2(t):
    doc.add_heading(t, 2)


def H3(t):
    doc.add_heading(t, 3)


C = D["company"]
n_papers, n_cases, n_ds, n_tools = len(D["papers"]), len(D["cases"]), len(D["datasets"]), len(D["tools"])
n_real = len([d for d in D["datasets"] if d["kind"] == "Public real dataset"])
areas = {a["id"]: a for a in D["areas"]}
vf = lambda v: "[V]" if "[V]" in (v or "") else "[P]" if "[P]" in (v or "") else "[K]"  # noqa: E731

# ============================================================ cover
for _ in range(5):
    doc.add_paragraph()
para("PIONEER FOUNDATION ENGINEERS PVT. LTD.", bold=True, size=11, color=RUST)
para(TITLE, bold=True, size=26, color=INK)
para("Research report for senior management, engineering teams and technical decision-makers", size=13, color=RGBColor(0x55, 0x55, 0x55))
doc.add_paragraph()
para(f"Edition: {D['meta']['generated']}", size=10)
para("Companion deliverables: interactive research website (01_Website) and research database workbook (02_Excel).", size=10)
doc.add_paragraph()
callout("How to read this report. Facts about PFEPL come only from its public website. Published research results are reported as published by their authors. "
        "Demonstrations that use synthetic data are labelled and are never PFEPL results. Effort, duration and team-size figures are indicative planning estimates, "
        "and no PFEPL baseline, accuracy or target figure is stated because none has been measured.")
doc.add_page_break()

# ============================================================ contents
doc.add_heading("Contents", 1)
toc = ["1 Executive summary", "2 Company overview", "3 Existing services and projects", "4 Current engineering workflows", "5 AI and machine learning technology overview",
       "6 Deep learning applications", "7 Geospatial AI and remote sensing", "8 LLMs and generative AI", "9 Computer vision", "10 AI video and visualisation platforms",
       "11 Digital twins and engineering simulation", "12 Project-wise AI opportunities", "13 Synthetic data generation", "14 Real data sources", "15 AI tools and software comparison",
       "16 Easy, intermediate and advanced implementation", "17 Proposed PFEPL AI products", "18 Technical architecture", "19 Implementation roadmap",
       "20 Infrastructure and hardware requirements", "21 Cost and licensing considerations", "22 Technical risks and limitations", "23 Model validation and accuracy",
       "24 Final recommendations", "25 Research papers and references", "Appendix A: Case studies", "Appendix B: Methodology and verification"]
bullets(toc, style="List Number") if False else [para(t, size=10.5).paragraph_format.__setattr__("space_after", Pt(1)) for t in toc]
doc.add_page_break()

# ============================================================ 1 Executive summary
H1("1  Executive summary")
para(f"Pioneer Foundation Engineers Pvt. Ltd. (PFEPL) builds and protects infrastructure in difficult terrain: it rehabilitates masonry dams, installs rockfall barriers and slope protection "
     f"on expressways and mountain roads, and surveys, maps and investigates ground for irrigation, highway and railway clients. Its website lists {len(D['sites'])} projects and three service lines.")
para("This study asks a practical question: where can Artificial Intelligence, Machine Learning, computer vision, Large Language Models and geospatial AI make PFEPL's existing work faster, "
     "more consistent or more valuable, and which of those capabilities can PFEPL turn into its own products? The work is organised around PFEPL's real services and projects, "
     f"not around technology fashion. It draws on {n_papers} verified research papers, {n_cases} documented case studies, {n_real} public datasets and {n_tools} tools.")
H3("Main findings")
bullets([
    ("Start with documents and reports (Easy).", "Tender analysis, geotechnical report generation and a cited company knowledge assistant need no new hardware and no labelled data. They save time on every job."),
    ("Drone and inspection imagery is PFEPL's next data asset (Intermediate).", "PFEPL already flies drones, inspects dams and slopes, and maps railway assets. Standardised capture enables crack and defect detection, asset detection and change detection."),
    ("Geohazard monitoring is the differentiator (Intermediate to Advanced).", "Rockfall change detection and landslide susceptibility can turn one-time mitigation contracts into recurring monitoring services for expressway, railway and hill-road clients."),
    ("Dam health analytics fits current work (Intermediate).", "Bhatsa and Dhamani involve grouting, seepage control and monitoring. Instrument analytics, crack detection and grout-take analysis are natural extensions."),
    ("Generative video is for presentation only.", "Tools such as Higgsfield, Runway, Kling and Veo create illustrative visuals. They are not engineering simulations and must not be presented as such."),
    ("Honest validation is the main technical risk.", "A synthetic demonstration in this study shows that random train/test splits flatter geospatial models. All accuracy claims must come from spatial or temporal hold-out on real data."),
])
H3("Recommended first steps")
bullets(["Set an AI policy for data confidentiality and approved tools.", "Create a central store for project documents, drone imagery and borehole data.",
         "Pilot DocIntel (tender and report assistant) and the geotechnical report generator in the first four months.",
         "Choose three pilot projects: one dam, one slope corridor, one railway GIS job. Capture data to a standard from now on."])
doc.add_page_break()

# ============================================================ 2 Company overview
H1("2  Company overview")
para(C["summary"])
table(["Item", "Detail (from PFEPL website)"], [
    ["Headquarters", C["hq"]], ["Branch office", C["branch"]], ["Experience", C["years"]],
    ["Clients named", "Bhatsa Dam Management Division; Palghar Irrigation Division; National Highway Division Thane; MSRDC; Project Yojak; PWD (Roads) West Bengal; Thane Minor Irrigation Division; Maharashtra Rail Infrastructure Development Corporation; Northern Railway"],
    ["Stated figures", "; ".join(f"{s['value']} {s['label']}" for s in C["stats"])],
    ["Stated capabilities", "; ".join(C["capabilities_stated"])],
    ["Not stated on the website", "; ".join(C["not_stated"]) + ". These are researched because the brief asks for them; confirm internally what PFEPL already has."],
], widths=[4, 12.5], size=9)
para(f"Source: {C['source']}.", italic=True, size=8.5)

# ============================================================ 3 Services & projects
H1("3  Existing services and projects")
for s in D["services"]:
    H2(s["name"])
    bullets(s["items"])
    para("Data already produced: " + "; ".join(s["data"]) + ".")
    para("Where AI fits: " + s["ai_focus"] + ".")
H2("Projects listed on the website")
svc_name = {s["id"]: s["short"] for s in D["services"]}
table(["Project", "Client", "Location", "Line", "Scope (summary)"],
      [[p["name"], p["client"], p["location"], svc_name[p["service"]], p["scope"]] for p in D["sites"]], widths=[4.2, 3, 3, 1.8, 4.5], size=8)
para("Seven projects have their own page (all marked completed); seven are listed only as survey and investigation projects. The website gives no project years or values.", italic=True, size=9)

# ============================================================ 4 workflows
H1("4  Current engineering workflows")
para("Across the three service lines, PFEPL's workflows share a pattern: field data are collected by skilled teams, recorded on paper, photographs or spreadsheets, interpreted by engineers, "
     "and written up as reports and drawings. The steps below are typical of the industry and are consistent with PFEPL's published scope. They should be confirmed with PFEPL's own teams before design of any system.")
for a in D["areas"]:
    H3(a["name"])
    para("Today: " + "; ".join(a["existing"]) + ".")
callout("Manual activities with the highest automation potential: classification of point clouds, digitising features from imagery, defect logging during inspections, "
        "typing geotechnical and inspection reports, and reading long tender documents.")

# ============================================================ 5-11 technology chapters
BENEFITS = {
    "ml": ("Fast to build and cheap to run; interpretable feature importance; works on ordinary computers.", "Assemble a labelled table, split by area or time, train random forest / gradient boosting, compare with a simple baseline, map the output and validate on a held-out area.", ["Landslide", "Flood & Water", "Geotechnical", "Dam & Structures"]),
    "dl": ("Learns features directly from images, points or sequences; best accuracy for perception tasks.", "Start from a pre-trained model, fine-tune on a few hundred labelled PFEPL samples plus public data, evaluate on unseen sites, deploy as a batch pipeline.", ["LiDAR & Survey", "Landslide", "Dam & Structures"]),
    "cv": ("Automates visual inspection and counting; consistent across inspectors.", "Capture to a standard, label defects with engineers, train YOLO or U-Net, review detections in a GIS or web viewer, keep an engineer in the loop.", ["Dam & Structures", "Roads & Railways", "Rockfall"]),
    "geo": ("Turns imagery and terrain into maps at corridor scale; mostly free data and open tools.", "Build a PostGIS data store, use QGIS / GeoPandas / Rasterio pipelines, add GEE for satellite time series, publish via MapLibre.", ["Landslide", "Flood & Water", "LiDAR & Survey", "Foundation Models"]),
    "llm": ("Saves hours on documents; no labelled data needed; improves quickly with new models.", "Use enterprise API terms or local open models, add OCR and a vector store, require citations, test on past tenders, keep human approval.", ["LLM & Documents"]),
    "genvid": ("Quick, attractive visuals for proposals and training.", "Use a text-to-image or image-to-video tool with real project photos as reference, label output 'illustrative', review before release.", []),
    "twin": ("One place for geometry, sensors, inspections and models; supports long-term asset management.", "Start with a single dam or slope: 3D model from drone data, sensor store, dashboard, simple alerts; add simulation links later.", ["Digital Twin", "Dam & Structures"]),
    "sim": ("Physically grounded results; ML surrogates make scenario testing fast.", "Keep design in validated tools; build ML surrogates from many runs for what-if screening; add PINNs only where data are scarce and physics is known.", ["Physics-informed ML", "Flood & Water", "Rockfall"]),
}
CHAPTERS = [(5, "AI and machine learning technology overview", ["ml"]), (6, "Deep learning applications", ["dl"]), (7, "Geospatial AI and remote sensing", ["geo"]),
            (8, "LLMs and generative AI", ["llm"]), (9, "Computer vision", ["cv"]), (10, "AI video and visualisation platforms", ["genvid"]), (11, "Digital twins and engineering simulation", ["twin", "sim"])]
tech = {t["id"]: t for t in D["tech"]}
tools_by_cat = {}
for t in D["tools"]:
    tools_by_cat.setdefault(t["category"], []).append(t)
TCAT = {"ml": ["ML framework"], "dl": ["ML framework", "Foundation model"], "cv": ["Computer vision", "Foundation model"], "geo": ["GIS & Remote Sensing", "Point cloud & LiDAR", "Photogrammetry"],
        "llm": ["LLM & GenAI", "Document AI/OCR"], "genvid": ["AI video & image"], "twin": ["Digital twin", "Web visualisation"], "sim": ["Engineering simulation"]}
for num, title, ids in CHAPTERS:
    H1(f"{num}  {title}")
    for i in ids:
        t = tech[i]
        if len(ids) > 1:
            H2(t["name"])
        para(t["what"])
        H3("Technical working principle")
        para(t["how"])
        H3("Relevant PFEPL applications")
        bullets(t["apps"])
        H3("Recommended software")
        names = [x["name"] for c in TCAT[i] for x in tools_by_cat.get(c, [])]
        para(", ".join(names[:14]) + (f" and {len(names) - 14} more (see Section 15 and the workbook)." if len(names) > 14 else "."))
        H3("Where PFEPL can use it in its projects")
        groups = {}
        for u in t["uses"]:
            g = groups.setdefault(u["area_id"], dict(area=u["area"], how=u["how"], level=u["level"], proj=[]))
            if u["project"] not in g["proj"]:
                g["proj"].append(u["project"])
        rows_u = sorted(groups.values(), key=lambda g: -g["level"])
        para("Proposed uses by project area, strongest fit first, with the PFEPL projects (as listed on its website) each could apply to. These are research proposals, not completed PFEPL work.", italic=True, size=9)
        table(["Project area", "Fit", "How it would be used", "PFEPL projects"],
              [[g["area"], ["", "Supporting", "Useful", "Core"][g["level"]], g["how"], "; ".join(g["proj"])] for g in rows_u], widths=[3, 1.8, 6, 5.7], size=7.5)
        H3("Required datasets and inputs")
        para(f"Input: {t['input']}. Output: {t['output']}. Data: {t['data']}.")
        b, ap, mods = BENEFITS[i]
        H3("Implementation approach")
        para(ap)
        H3("Benefits")
        para(b)
        H3("Limitations")
        para(t["limits"])
        H3("Cost and hardware")
        para(f"{t['cost']}. Hardware: {t['hardware']}.")
        H3("Level and product potential")
        para(f"Implementation level: {t['level']}. Product potential: {t['product']}.")
        refs = [p for p in D["papers"] if any(m in p["pfepl_module"] for m in mods)][:4]
        if refs:
            H3("Research references")
            for p in refs:
                para(f"{p['id']}  {p['authors']} ({p['year']}). {p['title']}. {p['venue']}. {p['doi_url']}  {vf(p['verified'])}", size=9)
    if num == 10:
        callout("Important distinction. AI-generated video and images are illustrations. They do not solve equations of motion, stress or flow, and their physical content cannot be trusted or measured. "
                "Rockfall, landslide and flood behaviour must be analysed with engineering tools (e.g. RocFall, RAMMS, PLAXIS, GeoStudio, HEC-RAS) and then, if useful, illustrated. "
                "Every generated visual used outside the company should be labelled 'illustrative, not an engineering simulation'.", fill="F8E3D9")
        vids = [x for x in D["tools"] if x["category"] == "AI video & image"]
        table(["Tool", "Developer", "Pricing as published", "Use for PFEPL", "Limitation"],
              [[x["name"], x["developer"], x["pricing"][:110], x["recommendation"], x["limitations"]] for x in vids], widths=[2.4, 2.4, 4, 3.8, 4], size=8)
    if num == 11:
        callout("AI complements, and does not replace, code-compliant design analysis. Physics-informed ML and surrogate models speed up screening; final stability, seepage and structural checks remain with qualified engineers using validated software.")

# ============================================================ 12 project-wise
H1("12  Project-wise AI opportunities")
para("Each area below compares the existing workflow with a proposed AI workflow and states what can be done at each of the three implementation levels. Priority reflects fit with PFEPL's published work.")
for a in D["areas"]:
    H2(a["name"])
    para(a["site_note"], italic=True, size=9.5)
    table(["", ""], [
        ["Existing workflow", "; ".join(a["existing"])], ["Proposed AI workflow", "; ".join(a["ai"])], ["Recommended technologies", ", ".join(a["tech"])],
        ["Real data needed", "; ".join(a["data_real"])], ["Synthetic data options", "; ".join(a["data_syn"])], ["Expected outputs", "; ".join(a["outputs"])],
        ["Accuracy validation", a["validation"]], ["Level 1 - Easy", a["levels"]["Easy"]], ["Level 2 - Intermediate", a["levels"]["Intermediate"]], ["Level 3 - Advanced", a["levels"]["Advanced"]],
        ["Tools mapped to this area", ", ".join(x["name"] for x in D["tools"] if any(u["area_id"] == a["id"] for u in x["uses"]))],
        ["Difficulty / priority", f"{a['difficulty']} / {a['priority']}"], ["Business value", a["value"]],
        ["Main hurdles", " | ".join(f"{h['hurdle']} ({h['sev']}): {h['response']}" for h in a["hurdles"])],
    ], widths=[3.6, 12.9], size=8.5, hdr="FFFFFF")
doc.add_page_break()

# ============================================================ 13 synthetic
H1("13  Synthetic data generation")
para("Synthetic data lets a team build and test an AI pipeline before real labelled data exists, and helps balance rare classes. It cannot tell you how accurate a model will be in the field. "
     "This study generated eight synthetic datasets with a fixed random seed (42) using code in scripts/generate_synthetic.py. They are used only for demonstration on the website and in this report.")
table(["Data type", "Method", "Tools", "Use", "Caution"], [[m["type"], m["method"], m["tools"], m["use"], m["caution"]] for m in D["synthetic_methods"]], widths=[2.4, 4.6, 3, 3.2, 3.3], size=8)
H2("What the synthetic demonstrations show")
ls = SYN["landslide"]
perf = ls["performance"]
table(["Model", "AUC random split", "AUC spatial hold-out", "F1 random", "F1 spatial"],
      [[p["model"], p["auc_random"], p["auc_spatial"], p["f1_random"], p["f1_spatial"]] for p in perf], widths=[5, 3, 3.4, 2.5, 2.5], size=9)
para(ls["note"])
figure("synthetic_landslide_susceptibility.png", "Figure 1. SYNTHETIC landslide inventory and random-forest susceptibility map (not PFEPL data).")
figure("synthetic_dem_slope_flow.png", "Figure 2. SYNTHETIC DEM, slope and flow accumulation (not PFEPL data).")
figure("synthetic_lidar_classes.png", "Figure 3. SYNTHETIC classified LiDAR scene with ASPRS classes (not PFEPL data).", width=11)
hm = SYN["hydro_metrics"]
dm = SYN["dam"]
para(f"Water-level forecast (synthetic): the lagged regression reached RMSE {hm['rmse_model']} m against {hm['rmse_persistence']} m for persistence (NSE {hm['nse_model']} vs {hm['nse_persistence']}). "
     f"Dam anomaly detection (synthetic): {dm['detected_true']} of {dm['anomalous_days']} injected anomalous days were flagged with {dm['false_alarms']} false alarms. "
     "These numbers show that the workflows run end to end. They must never be quoted as expected performance on PFEPL projects.")
callout("Synthetic data is never presented as an actual PFEPL result. Every synthetic file carries a header stating that it is synthetic.", fill="FBF3DD")

# ============================================================ 14 real data
H1("14  Real data sources")
para(f"{n_real} public datasets were checked against their official pages. The table lists access, coverage, resolution, format, temporal coverage, licence and the PFEPL application. "
     "Four kinds of data are distinguished throughout this study: public real datasets, PFEPL-owned datasets (which exist from past work but have not been inspected), synthetic datasets and proposed datasets still to be collected.")
real = [d for d in D["datasets"] if d["kind"] == "Public real dataset"]
table(["Dataset", "Source", "Coverage / resolution", "Format · time", "Licence", "PFEPL use", "Ver."],
      [[d["name"], d["source_org"], f"{d['coverage']} · {d['resolution']}", f"{d['format']} · {d['temporal']}", d["licence"][:140], d["application"], vf(d["verified"])] for d in real],
      widths=[2.8, 2.4, 2.8, 2.5, 3, 2.3, 0.9], size=7)
H2("PFEPL-owned and proposed datasets")
table(["Dataset", "Type", "Application"], [[d["name"], d["kind"], d["application"]] for d in D["datasets"] if d["kind"] not in ("Public real dataset", "Synthetic")], widths=[6.5, 4.5, 5.5], size=8.5)
para("Licence notes: several benchmark sets are research-only (CrackForest; Semantic3D CC BY-NC-SA; Toronto-3D CC BY-NC; DALES non-commercial), and Google Earth Engine is free only for qualifying non-commercial use. Check each licence before commercial use.", size=9.5)

# ============================================================ 15 tools
H1("15  AI tools and software comparison")
para(f"{n_tools} tools are compared in the workbook. The table shows a selection; prices are as published on official pages on the research date and change often.")
cats = sorted(tools_by_cat)
for c in cats:
    H3(c)
    table(["Tool", "Developer", "Licence", "Pricing as published", "Difficulty", "Ver."],
          [[t["name"], t["developer"], t["licence_type"], t["pricing"][:120], t["difficulty"], vf(t["verified"])] for t in tools_by_cat[c]], widths=[3, 2.8, 2.6, 5.6, 1.7, 0.8], size=7.5)
H2("Where each tool could be used in PFEPL projects")
para("Proposed mapping from the research team, based on the project-area workflows in Section 12. The count is the number of the 14 PFEPL projects listed on its website that the tool could support. The workbook sheet 'Project-Tool Map' gives the full tool-by-project detail.", size=9.5)
table(["Tool", "Project areas where it could be used", "Projects"],
      [[t["name"], "; ".join(sorted({u["area"] for u in t["uses"]})), str(len({u["project_id"] for u in t["uses"]}))] for t in sorted(D["tools"], key=lambda x: x["name"].lower())],
      widths=[4, 11, 1.5], size=7.5)
doc.add_page_break()

# ============================================================ 16 levels
H1("16  Easy, intermediate and advanced implementation")
for lv in ("Easy", "Intermediate", "Advanced"):
    H2(f"Level {['Easy', 'Intermediate', 'Advanced'].index(lv) + 1} - {lv}")
    para(D["levels"][lv])
    table(["Project area", "What can be implemented at this level"], [[a["name"], a["levels"][lv]] for a in D["areas"]], widths=[4.5, 12], size=8.5)

# ============================================================ 17 products
H1("17  Proposed PFEPL AI products")
callout("These are research directions, not confirmed company products. Development months are indicative planning estimates.")
for p in sorted(D["products"], key=lambda x: x["priority"]):
    H2(f"{p['priority']}. {p['name']}  ({p['level']})")
    para(p["what"])
    table(["", ""], [["Users", p["users"]], ["Engineering problem", p["problem"]], ["Required datasets", p["data"]], ["AI models", p["models"]], ["Software and frameworks", p["stack"]],
                     ["Expected outputs", p["outputs"]], ["Commercial application", p["commercial"]], ["Development", f"{p['months']} months (indicative); {p['level']}"]],
          widths=[3.8, 12.7], size=8.5, hdr="FFFFFF")

# ============================================================ 18 architecture
H1("18  Technical architecture")
para("A single shared platform avoids building eleven separate systems. The same data store, labelling workflow and model-serving layer support every product.")
table(["Layer", "Components", "Notes"], [
    ["Capture", "Drone and phone imagery, LiDAR / photogrammetry clouds, digital borehole forms, instrument loggers, documents", "Standard capture SOPs: ground control, lighting, scale references"],
    ["Storage", "Object store / NAS for rasters, clouds and PDFs; PostgreSQL + PostGIS for spatial data; TimescaleDB for sensors; pgvector for document embeddings", "On-premise or private cloud for confidential client data"],
    ["Processing", "PDAL, GDAL, Rasterio, GeoPandas, OpenDroneMap / Metashape, Open3D", "Batch pipelines orchestrated with simple job queue"],
    ["Models", "PyTorch / scikit-learn / XGBoost; Ultralytics or alternative YOLO; SAM; LLM via API or local runtime", "Versioned models; test sets kept separate"],
    ["Services", "FastAPI endpoints; GeoServer / tile service; LLM gateway with logging and redaction", "Role-based access control"],
    ["Interface", "React + TypeScript web app, MapLibre, Three.js / Potree viewers, dashboards, report generator", "Engineer review screens for every AI output"],
    ["Governance", "Audit log, data retention policy, approved-tools list, validation protocol", "Engineer sign-off before client delivery"],
], widths=[2.4, 8.5, 5.6], size=8.5)

# ============================================================ 19 roadmap
H1("19  Implementation roadmap")
table(["Phase", "Months", "Level", "Deliverables", "Depends on", "Effort (indicative)"],
      [[p["phase"], p["months"], p["level"], "; ".join(p["items"]), "; ".join(p["depends"]) or "-", p["effort"]] for p in D["roadmap"]], widths=[2.6, 1.4, 1.8, 5.6, 2.8, 2.4], size=8)

# ============================================================ 20 hardware
H1("20  Infrastructure and hardware requirements")
table(["Item", "Indicative specification", "Purpose", "When"], [list(h) for h in D["hardware"]], widths=[3, 6.4, 5, 2], size=8.5)
para("Specifications are planning guidance and should be confirmed against the first pilot's data volumes.", italic=True, size=9)

# ============================================================ 21 cost & licensing
H1("21  Cost and licensing considerations")
bullets([
    ("Open-source core.", "PyTorch, scikit-learn, XGBoost, PDAL, GDAL, PostGIS, QGIS, OpenDroneMap, Open3D, HEC-RAS and SWMM carry no licence fee."),
    ("Licence traps.", "Ultralytics YOLO is AGPL-3.0, so closed commercial products need an enterprise licence or an alternative model. Google Earth Engine is free only for qualifying non-commercial use. Some benchmark datasets are non-commercial."),
    ("Commercial software already common in geotechnics.", "PLAXIS, GeoStudio, ANSYS, Abaqus and ArcGIS are paid; pricing is published for some (PLAXIS India store lists INR 340,410 to 606,360 per year by edition on the research date) and quoted for others."),
    ("LLM costs.", "API usage is pay-per-token; open models are free to license but need a GPU for local use. Check data-processing terms before sending any client document."),
    ("Largest cost is people and labelling.", "Engineer time to label images and point clouds, and ML / GIS engineers to build and maintain pipelines, outweigh software fees."),
])
para("All prices and licences in this report and the workbook were taken from official pages on the research date and must be re-checked before purchase.", italic=True, size=9.5)

# ============================================================ 22 risks
H1("22  Technical risks and limitations")
table(["ID", "Category", "Risk", "Impact", "Prob.", "Mitigation"], [[r["id"], r["category"], r["desc"], r["impact"], r["prob"], r["mitigation"]] for r in D["risks"]], widths=[1, 2.3, 5.2, 1.4, 1.4, 5.2], size=8)

# ============================================================ 23 validation
H1("23  Model validation and accuracy")
bullets([
    ("Hold out whole areas or time periods.", "Spatial block and temporal hold-out avoid leakage between neighbouring cells. The synthetic landslide demonstration compares both."),
    ("Report the right metrics.", "Classification: precision, recall, F1, AUC, IoU for segmentation. Forecasting: RMSE and Nash-Sutcliffe efficiency, peak timing error, compared with persistence."),
    ("Compare with a baseline.", "Existing method, simple statistical model or expert result."),
    ("State detection limits.", "For change detection, report the level of detection derived from registration error."),
    ("Field verification.", "High-risk predictions and sampled detections are checked on site."),
    ("Published results are context, not targets.", "Results in the papers are from other regions, data and methods. PFEPL's own targets must be set after measuring a baseline in pilots (see KPI sheet)."),
])
table(["Project", "KPI", "Measurement method", "Validation method"], [[k["project"], k["kpi"], k["method"], k["validation"]] for k in D["kpis"]], widths=[3.6, 5, 4, 3.9], size=8)
para("Baseline and target values are deliberately left blank in the workbook: none have been measured.", italic=True, size=9)

# ============================================================ 24 recommendations
H1("24  Final recommendations")
bullets([
    ("1. Approve an AI and data policy now.", "Define approved tools, confidentiality rules and the engineer sign-off principle."),
    ("2. Build the data foundation.", "One store for documents, imagery, point clouds and boreholes, with capture standards for every new project."),
    ("3. Deliver two quick wins within four months.", "DocIntel for tenders and reports, and the geotechnical report generator."),
    ("4. Pilot three Intermediate systems.", "Drone intelligence (railway GIS job), rockfall change detection (expressway slope) and dam crack / instrument analytics (Bhatsa or Dhamani type site)."),
    ("5. Treat landslide, flood and digital-twin work as research partnerships.", "Work with a university or institute; use public inventories and satellite data; keep early warning with government agencies."),
    ("6. Use generative visuals for marketing only, labelled illustrative.", ""),
    ("7. Hire or train for the intersection.", "At least one ML / GIS engineer working daily with geotechnical and geohazard engineers."),
    ("8. Measure first, then set targets.", "Record baselines (hours per report, digitising hours, defects per inspection) during pilots."),
])

# ============================================================ 25 references
H1("25  Research papers and references")
para(f"{n_papers} peer-reviewed papers and preprints. Flags: [V] title, authors, year and DOI verified (and abstract read); [P] partly verified; [K] needs checking. Key results are as stated in the abstracts.")
for p in sorted(D["papers"], key=lambda x: (x["pfepl_module"], str(x["year"]))):
    para(f"{p['id']}  {p['authors']} ({p['year']}). {p['title']}. {p['venue']}. {p['doi_url']}  {vf(p['verified'])}  [{p['pfepl_module']}]", size=8.5).paragraph_format.space_after = Pt(3)
doc.add_page_break()
H1("Appendix A: Case studies")
table(["ID", "Project", "AI technology", "Key result (as stated)", "Source", "Ver."],
      [[c["id"], f"{c['project']} ({c['organisation']}, {c['country']})", c["ai_tech"], c["key_result"], c["url"], vf(c["verified"])] for c in D["cases"]], widths=[0.9, 4, 3.4, 3.8, 3.5, 0.9], size=7)
para("Several entries are vendor or press reports with self-reported figures, and some describe monitoring or GIS automation rather than AI; the AI technology column says so.", italic=True, size=9)

H1("Appendix B: Methodology and verification")
bullets([
    "Company facts: 14 pages of pioneerfoundationengineers.com read on " + D["meta"]["generated"] + " (home, services index, three service pages, contact, projects index, seven project pages). No About page exists.",
    "Papers: identifiers and metadata checked against Crossref, arXiv or Semantic Scholar; quantitative results taken only from abstracts.",
    "Case studies: each source page fetched. Where the page could not be reached the entry is flagged [P] and the reason is stated in the workbook.",
    "Datasets and tools: official pages fetched; items that could not be confirmed carry [P] or [K] and fields marked unverified.",
    "Synthetic data: produced by scripts/generate_synthetic.py with seed 42; all plots on the website and in this report are labelled.",
    "Effort, duration and priority statements are research-team estimates, not commitments.",
])

# footer page numbers
def add_page_number(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("PFEPL AI Research & Development Strategy   |   Page ")
    r.font.size = Pt(8)
    for tag, txt in (("begin", None), (None, "PAGE"), ("end", None)):
        run = p.add_run()
        run.font.size = Pt(8)
        if tag:
            f = OxmlElement("w:fldChar")
            f.set(qn("w:fldCharType"), tag)
            run._r.append(f)
        else:
            it = OxmlElement("w:instrText")
            it.set(qn("xml:space"), "preserve")
            it.text = txt
            run._r.append(it)


add_page_number(sec)
out = os.path.join(ROOT, "03_Research_Document", "PFEPL_AI_Research_Report.docx")
doc.save(out)
print("saved", out)
