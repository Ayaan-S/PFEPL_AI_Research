"""
Merge authored content (content.py) with the verified research tables in
05_References and write the single data file used by all deliverables:

    01_Website/src/data/research.json

Then run build_excel.py and build_report.py.
"""
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import content as C  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(ROOT, "05_References")


def load(*p):
    with open(os.path.join(REF, *p), encoding="utf-8") as f:
        return json.load(f)


def clean(o):
    if isinstance(o, str):
        return o.replace("Graub�nden", "Graubünden").replace("�", "")
    if isinstance(o, list):
        return [clean(x) for x in o]
    if isinstance(o, dict):
        return {k: clean(v) for k, v in o.items()}
    return o


papers = clean(load("Research_Papers", "papers_verified.json"))
cases = clean(load("Research_Papers", "case_studies_verified.json"))
dt = clean(load("Dataset_Sources", "datasets_and_tools_verified.json"))
datasets, tools = dt["datasets"], dt["tools"]
for d in datasets:
    d["kind"] = "Public real dataset"

# Other dataset kinds the brief asks to distinguish
EXTRA = [
    # PFEPL-owned (exist in principle from completed work; not inspected - inventory needed)
    ("PFEPL drilling & grouting records (Bhatsa, Dhamani)", "Project records", "PFEPL", "Internal", "Dam sites", "Per stage / hole", "Paper / Excel", "Project duration", "PFEPL / client", "Dam", "Grout-take analytics, curtain 3D map", "PFEPL-owned (inventory needed)"),
    ("PFEPL borehole logs & lab results", "Project records", "PFEPL", "Internal", "Project sites incl. ROB/RUB work", "Per borehole", "Paper / Excel / PDF", "Historic", "PFEPL / client", "Geotechnical", "Borehole database, report generator, ground-model ML", "PFEPL-owned (inventory needed)"),
    ("PFEPL drone imagery & aerial video", "Imagery", "PFEPL", "Internal", "Survey sites, LC gates", "cm-level GSD (to confirm)", "JPG / MP4", "Per flight", "PFEPL / client", "GIS mapping | Roads/Railways", "Feature extraction, change detection", "PFEPL-owned (inventory needed)"),
    ("PFEPL slope & barrier inspection photos", "Imagery", "PFEPL", "Internal", "Expressway, ghats, Atal Tunnel approach", "Photo", "JPG", "Per inspection", "PFEPL / client", "Rockfall | Landslide", "Barrier-defect detection training", "PFEPL-owned (inventory needed)"),
    ("PFEPL railway asset GIS (Firozpur)", "Vector", "PFEPL / Northern Railway", "Internal", "Firozpur Division", "Asset level", "Shapefile / GDB", "Project", "Client-owned (permission needed)", "Roads/Railways", "Weak labels for asset detection", "PFEPL-owned (inventory needed)"),
    # Synthetic (generated in this research)
    ("Synthetic DEM 10 m, 128x128", "DEM/Terrain", "This research (generate_synthetic.py)", "04_Datasets/Synthetic_Data/synthetic_dem_10m_128x128.csv", "Fictional 1.28 km tile", "10 m", "CSV", "Static", "Free to use (generated)", "Landslide | Flood", "Testing terrain and drainage scripts", "Synthetic"),
    ("Synthetic landslide conditioning factors + inventory", "Hazard inventory", "This research", "04_Datasets/Synthetic_Data/synthetic_landslide_conditioning_factors.csv", "Fictional tile", "10 m cells", "CSV", "Static", "Free to use (generated)", "Landslide", "Demonstrate ML and spatial validation", "Synthetic"),
    ("Synthetic classified LiDAR point cloud", "LiDAR", "This research", "04_Datasets/Synthetic_Data/synthetic_lidar_pointcloud_asprs.csv", "200 x 200 m", "~1.5 pts/m2", "CSV (x,y,z,class)", "Static", "Free to use (generated)", "LiDAR", "Testing classification pipeline", "Synthetic"),
    ("Synthetic two-epoch rockfall cliff", "LiDAR", "This research", "04_Datasets/Synthetic_Data/synthetic_rockfall_cliff_two_epochs.csv", "60 x 40 m face", "0.5 m grid", "CSV", "2 epochs", "Free to use (generated)", "Rockfall", "Change-detection demo", "Synthetic"),
    ("Synthetic rainfall & river level (3 years)", "Hydro-meteorology", "This research", "04_Datasets/Synthetic_Data/synthetic_daily_rainfall_river_level.csv", "Single fictional gauge", "Point", "CSV", "Daily, 3 yrs", "Free to use (generated)", "Flood", "Forecasting pipeline demo", "Synthetic"),
    ("Synthetic dam piezometer series (HST)", "Monitoring", "This research", "04_Datasets/Synthetic_Data/synthetic_dam_piezometer_hst.csv", "Single fictional piezometer", "Point", "CSV", "Daily, 4 yrs", "Free to use (generated)", "Dam", "Anomaly-detection demo", "Synthetic"),
    ("Synthetic borehole SPT logs (12 BH)", "Geotechnical", "This research", "04_Datasets/Synthetic_Data/synthetic_borehole_spt.csv", "Fictional site", "1.5 m intervals", "CSV", "Static", "Free to use (generated)", "Geotechnical", "Report generator / interpolation testing", "Synthetic"),
    ("Synthetic crack images + masks (6)", "Training dataset (CV)", "This research", "04_Datasets/Synthetic_Data/synthetic_crack_*.png", "-", "256 px", "PNG", "Static", "Free to use (generated)", "Dam", "Segmentation pre-training demo", "Synthetic"),
    # Proposed (to be collected)
    ("Labelled PFEPL point-cloud tiles", "LiDAR", "PFEPL (to be created)", "-", "Pilot corridors", "Survey density", "LAS/LAZ", "Pilot", "PFEPL-owned", "LiDAR", "Train point-cloud segmentation", "Proposed - to be collected"),
    ("Multi-epoch slope surveys with GCPs", "LiDAR / photogrammetry", "PFEPL (to be created)", "-", "Pilot rockfall slopes", "cm", "LAS / orthophoto", "Quarterly + post-monsoon", "PFEPL / client", "Rockfall", "Rockfall change detection", "Proposed - to be collected"),
    ("Engineer-labelled dam defect images", "Training dataset (CV)", "PFEPL (to be created)", "-", "Pilot dam", "Photo", "JPG + masks", "Per inspection", "PFEPL / client", "Dam", "Crack / seepage segmentation", "Proposed - to be collected"),
    ("Telemetered rain gauges at pilot slopes", "Hydro-meteorology", "PFEPL (to be installed)", "-", "Pilot corridor", "Point", "Time series", "15 min", "PFEPL / client", "Landslide | Flood", "Rainfall thresholds", "Proposed - to be collected"),
]
keys = ["name", "category", "source_org", "url", "coverage", "resolution", "format", "temporal", "licence", "pfepl_project", "application", "kind"]
for e in EXTRA:
    d = dict(zip(keys, e))
    d["verified"] = "n/a (generated)" if d["kind"] == "Synthetic" else "n/a (internal / proposed)"
    datasets.append(d)

# project area x technology category relevance (research-team assessment 0-3)
M = {
    "lidar": dict(ml=1, dl=3, cv=1, geo=3, llm=1, genvid=0, twin=2, sim=0),
    "river": dict(ml=2, dl=2, cv=0, geo=3, llm=1, genvid=0, twin=2, sim=3),
    "dam": dict(ml=3, dl=2, cv=3, geo=1, llm=2, genvid=1, twin=3, sim=3),
    "rockfall": dict(ml=2, dl=2, cv=3, geo=3, llm=1, genvid=1, twin=2, sim=3),
    "landslide": dict(ml=3, dl=3, cv=1, geo=3, llm=1, genvid=1, twin=2, sim=3),
    "railway": dict(ml=1, dl=2, cv=3, geo=3, llm=2, genvid=0, twin=2, sim=0),
    "highway": dict(ml=2, dl=2, cv=3, geo=2, llm=1, genvid=1, twin=1, sim=1),
    "drone": dict(ml=1, dl=2, cv=3, geo=3, llm=1, genvid=1, twin=1, sim=0),
    "gis": dict(ml=1, dl=2, cv=2, geo=3, llm=3, genvid=0, twin=2, sim=0),
    "geotech": dict(ml=3, dl=1, cv=0, geo=2, llm=3, genvid=0, twin=1, sim=2),
    "construction": dict(ml=1, dl=1, cv=3, geo=1, llm=3, genvid=2, twin=2, sim=0),
    "water": dict(ml=3, dl=3, cv=0, geo=3, llm=1, genvid=0, twin=2, sim=3),
    "documents": dict(ml=0, dl=0, cv=1, geo=0, llm=3, genvid=0, twin=0, sim=0),
}

# ---- project-use mapping: which PFEPL projects each tool / technology could serve, and how
import re  # noqa: E402

AREAS = {a["id"]: a for a in C.AREAS}
SITES = {x["id"]: x for x in C.PROJECTS_SITE}
STOP = {"and", "or", "the", "via", "with", "api", "apis", "open", "free", "new", "pdf", "gis", "web", "data"}


def toks(txt):
    out = set()
    for t in re.split(r"[/,()]| or | via | \+ ", txt.lower()):
        t = t.strip()
        if len(t) >= 3 and t not in STOP:
            out.add(t)
            out.update(w for w in re.split(r"\s+", t) if len(w) >= 3 and w not in STOP)
    return out


def tool_matches(tool, area):
    name = tool["name"].lower()
    nwords = {w for w in re.split(r"[\s/()&,.-]+", name) if len(w) >= 3 and w not in STOP}
    hit = []
    for item in area["tech"]:
        for t in toks(item):
            if t in nwords or (len(t) >= 4 and t in name) or (len(name) >= 4 and name in t):
                hit.append(t)
    return hit


def how_for(area, hits):
    for step in area["ai"]:
        low = step.lower()
        if any(h in low for h in hits):
            return step
    return area["ai"][0]


for t in tools:
    uses = []
    for a in C.AREAS:
        hits = tool_matches(t, a)
        if hits:
            how = how_for(a, hits)
            for pid in a["linked_projects"]:
                uses.append({"project_id": pid, "project": SITES[pid]["name"], "area_id": a["id"], "area": a["name"], "how": how})
    t["uses"] = uses

VIS = "Make illustrative visuals or an explainer video for proposals and training (clearly labelled as not an engineering simulation)."
EXTRA_USES = {
    "GDAL": [("drone", "Reproject, clip, tile and convert rasters and vectors in every drone and GIS pipeline"), ("landslide", "Prepare DEM, Sentinel and rainfall rasters for susceptibility mapping"), ("river", "Mosaic and clip DEM tiles for catchment extraction"), ("gis", "Convert between survey, CAD and GIS formats when loading PostGIS")],
    "Prithvi": [("landslide", "Fine-tune a pre-trained geospatial foundation model to map landslide scars from Sentinel-2 with few labels"), ("river", "Map water bodies and flood extent from multispectral imagery with limited labelled data")],
    "TensorFlow": [("dam", "Alternative framework for crack and defect models and instrument anomaly networks"), ("water", "Train LSTM level and inflow forecasting models"), ("highway", "Alternative framework for road-damage detectors")],
    "LightGBM": [("landslide", "Fast gradient-boosting alternative for susceptibility models on large grids"), ("water", "Gradient boosting for runoff and level prediction"), ("geotech", "Predict SPT N or strata between boreholes from tabular features")],
    "Hugging Face": [("documents", "Source open embedding and language models for a private tender and report assistant"), ("drone", "Download pre-trained segmentation and detection models"), ("landslide", "Download geospatial foundation models to fine-tune")],
    "DJI Terra": [("drone", "Process DJI drone flights to orthomosaics, DSM and point clouds"), ("rockfall", "Produce repeatable slope models from drone flights for change detection")],
    "Terrasolid": [("lidar", "Classify and model LiDAR for corridors and produce DTMs"), ("railway", "Extract rail corridor features and wires from LiDAR")],
    "Tesseract": [("documents", "Run OCR on scanned tenders and old reports"), ("geotech", "Digitise legacy borehole logs and lab sheets"), ("railway", "Read asset plate and km-post text from photos")],
    "OpenSees": [("dam", "Nonlinear structural and seismic response of masonry / concrete structures for ML surrogates"), ("construction", "Structural response of bridges and weirs under load")],
    "Ansys": [("dam", "Finite-element thermal and structural analysis; generate runs for ML surrogates"), ("construction", "Structural analysis of bridges, weirs and retaining structures"), ("water", "CFD of spillway and weir flow")],
    "Abaqus": [("dam", "Nonlinear FE analysis of masonry dams and rehabilitation schemes"), ("construction", "Detailed FE checks for structures and anchorage")],
    "MODFLOW": [("dam", "Groundwater / seepage modelling around dams and abutments"), ("water", "Groundwater response near irrigation schemes")],
    "OpenFOAM": [("water", "CFD of weir and spillway hydraulics"), ("landslide", "Debris-flow and runout fluid modelling"), ("dam", "Spillway and stilling-basin flow")],
    "Bentley iTwin": [("dam", "Platform for a dam digital twin linking 3D model, sensors and inspections"), ("construction", "4D progress twin for large projects"), ("railway", "Corridor asset twin")],
    "Three.js": [("dam", "Build the web 3D viewer for twins and monitoring dashboards"), ("rockfall", "Show slope models, detected events and barrier status in the browser"), ("lidar", "Render point clouds in custom web viewers")],
    "Blender": [("rockfall", "Build synthetic slopes and render training scenes; physics-engine rock drops for illustration"), ("railway", "Render labelled track scenes for asset-detector training"), ("lidar", "Simulate scanner views of synthetic scenes")],
    "NVIDIA Omniverse": [("lidar", "Simulate LiDAR sensors on synthetic scenes at scale"), ("railway", "Generate labelled synthetic corridor imagery")],
    "Stable Diffusion": [("highway", "Inpaint synthetic cracks and potholes to balance training classes"), ("dam", "Augment crack images (validate only on real images)"), ("landslide", "Augment rare landslide-scar image chips")],
    "ComfyUI": [("highway", "Node-based pipeline to generate and inpaint defect images for training"), ("landslide", "Generate augmented image chips for rare classes")],
    "Higgsfield": [("rockfall", VIS), ("dam", VIS), ("construction", "Make before-and-after and progress visuals for presentations (illustrative only)")],
    "Runway": [("construction", "Turn site photos into short progress or concept clips (illustrative only)"), ("rockfall", VIS), ("landslide", VIS)],
    "Kling": [("rockfall", VIS), ("landslide", VIS), ("dam", VIS)],
    "OpenAI image": [("construction", "Concept images for proposals (illustrative only)"), ("dam", VIS)],
    "Midjourney": [("construction", "Concept art for proposals and presentations (illustrative only)")],
    "Adobe Firefly": [("construction", "Edit and extend project photos for brochures (illustrative only)"), ("rockfall", VIS)],
}
for t in tools:
    for key, items in EXTRA_USES.items():
        if key.lower() in t["name"].lower():
            have = {u["area_id"] for u in t["uses"]}
            for aid, how in items:
                if aid in have:
                    continue
                a = AREAS[aid]
                for pid in a["linked_projects"]:
                    t["uses"].append({"project_id": pid, "project": SITES[pid]["name"], "area_id": aid, "area": a["name"], "how": how})

TECH_CAT = {"ml": ["ML framework"], "dl": ["ML framework", "Foundation model"], "cv": ["Computer vision", "Foundation model"],
            "geo": ["GIS & Remote Sensing", "Point cloud & LiDAR", "Photogrammetry", "Web visualisation"], "llm": ["LLM & GenAI", "Document AI/OCR"],
            "genvid": ["AI video & image", "Synthetic data/3D"], "twin": ["Digital twin"], "sim": ["Engineering simulation"]}
TECH_KW = {"ml": ["forecast", "predict", "susceptib", "classif", "anomal", "regress", "random forest", "baseline", "model"],
           "dl": ["segment", "cnn", "detect", "lstm", "neural", "deep", "u-net", "yolo"],
           "cv": ["image", "photo", "crack", "detect", "segment", "drone", "video", "ortho"],
           "geo": ["gis", "dem", "lidar", "point cloud", "map", "raster", "satellite", "geospatial", "sentinel", "terrain"],
           "llm": ["document", "report", "text", "llm", "rag", "tender", "ocr", "query", "assistant"],
           "genvid": ["video", "visual", "illustrat", "synthetic", "render"],
           "twin": ["twin", "dashboard", "monitor", "sensor", "digital", "alert"],
           "sim": ["simulat", "fem", "physics", "trajector", "hydraul", "stability", "pinn"]}
for tc in C.TECH:
    uses = []
    kws = TECH_KW.get(tc["id"], [])
    for a in C.AREAS:
        lvl = M.get(a["id"], {}).get(tc["id"], 0)
        if lvl < 1:
            continue
        step = next((x for x in a["ai"] if any(k in x.lower() for k in kws)), None)
        how = step or f"{["", "Supporting", "Useful", "Core"][lvl]} technology for this area (relevance rating {lvl} of 3); see the project-area page for the workflow."
        for pid in a["linked_projects"]:
            uses.append({"project_id": pid, "project": SITES[pid]["name"], "area_id": a["id"], "area": a["name"], "level": lvl, "how": how})
    tc["uses"] = uses

risks = [dict(id=f"R{i + 1:02d}", category=r[0], desc=r[1], impact=r[2], prob=r[3], mitigation=r[4], validation=r[5], team=r[6]) for i, r in enumerate(C.RISKS)]
kpis = [dict(project=k[0], kpi=k[1], method=k[2], baseline="Not yet measured - establish during pilot", target="To be agreed after baseline is measured", source=k[3], validation=k[4]) for k in C.KPI]

data = {
    "meta": {"generated": datetime.date.today().isoformat(), "company_source": C.COMPANY["source"],
             "counts": {"papers": len(papers), "cases": len(cases), "datasets": len(datasets), "tools": len(tools)}},
    "company": C.COMPANY, "services": C.SERVICES, "sites": C.PROJECTS_SITE, "areas": C.AREAS, "products": C.PRODUCTS,
    "tech": C.TECH, "papers": papers, "cases": cases, "datasets": datasets, "tools": tools, "risks": risks, "kpis": kpis,
    "roadmap": C.ROADMAP, "synthetic_methods": C.SYNTHETIC_METHODS, "hardware": C.HARDWARE, "levels": C.GLOSSARY_LEVELS,
    "matrix": M,
}
out = os.path.join(ROOT, "01_Website", "src", "data", "research.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print("wrote", out, data["meta"]["counts"])
