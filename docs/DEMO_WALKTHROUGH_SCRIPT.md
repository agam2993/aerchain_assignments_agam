# Recorded Walkthrough Guide — Kill the Quote Spreadsheet (4–5 Min)

Use this script for your **Loom / Google Drive video** (the PDF brief asks to focus on the **analyst conversation** and the questions worth asking).

---

## Minute 0:00–0:45 — Context & Stage 1 (RFx Co-pilot)
- Open **https://aerchain-assignments-agam.vercel.app**.
- Point out `RFX-2026-ITHW-088` (**Enterprise IT Hardware & Workplace Endpoints**, **₹4.14 Cr** annual baseline across **30 SKUs** and an 8-item weighted Quality & Security Questionnaire with mandatory OEM MAF and BIS CRS/EPR knockouts).
- Show the **RFx Co-pilot**: ask *"Raise Quality Pass Threshold to 80/100"* or *"Increase SKU-01 qty to 95"* to show real Gemini tool-calling mutating the structured spec, then click **Open Vendor Inbox (5 Replies)**.

## Minute 0:45–1:45 — Stage 2 (Messy Vendor Inbox & Real Gemini Extraction)
- Briefly highlight the 5 non-template submissions:
  1. **Meridian TechSystems (.xlsx):** Off-template 3-tab workbook with `+2.5%` insured transit & staging in Tab 3.
  2. **Sahyadri IT (.pdf):** Letterhead PDF with `-4.0%` volume rebate (lines 1–14) & `+₹1,850/unit` BIOS imaging fee (lines 1–8) buried in Page 2 footnotes.
  3. **Deccan Infotech (.docx):** Narrative prose proposal quoting **27/30 lines** (omits SKU-22, SKU-27, SKU-30).
  4. **Apex Global (.jpg):** Click **Inspect** to show the angled phone photo quoted in **USD** and mixed UOMs (`per carton (10 units)`, `per tray (20 units)`, `per lot (50 units)`) — and missing India OEM MAF / BIS CRS.
  5. **Bharat MicroTech (.txt):** Click **Inspect** to show `"4% below last year on lines 1-6, ₹1,200 flat off last year on lines 7-14, rest same as last year, freight extra ~3.5%"`.
- Click **"Run Live Gemini Extraction (All 5)"** so reviewers watch real `gemini-2.5-flash` multimodal extraction run live!

## Minute 1:45–2:45 — Stage 3 (Normalized Matrix & Trust Layer)
- Open **Comparison & Trust**:
  - Point out **Imputed 30-SKU Total** vs **Quoted (27/30)** on Deccan Infotech.
  - Toggle **Quality-Cleared Only** and adjust **USD/INR FX** (`84.50 → 88.00`) to see live FX normalization.
  - Click an **Apex Global** cell (`Converted`, e.g., `SKU-12 Thunderbolt Dock`) and a **Bharat MicroTech** cell (`Assumed`, e.g., `SKU-01`) to open the **Cell Provenance & Audit Trail Drawer**—show the angled photo/email snippet, exact conversion formula, confidence score, and live override button.

## Minute 2:45–4:45 — Stage 4 (The Analyst Conversation — Core of the Video!)
Open **Analyst & Award** and ask these 4 high-signal questions live:
1. **The VP's Exact Question:**
   > *"What if we split it, cheapest per line, but only among vendors who cleared the quality questionnaire? Include a chart comparing all scenarios."*
2. **Conditional Volume Discount Clawback:**
   > *"Compare single-vendor Sahyadri vs Quality-Gated Split vs 70/30 Resilient Dual-Source — does Sahyadri breach its ₹2.0 Cr volume discount threshold in any split?"*
3. **Interrogating Assumptions, Spec Drift & Trust:**
   > *"Why is Deccan Infotech's raw total misleading, and which SKUs have Spec Drift, assumptions, or conversions?"*
4. **Working Capital, Customs Duty & FX Sensitivity:**
   > *"What happens if we include Working Capital (10% WACC) and +7.5% Import Customs Duty, or if USD/INR moves to ₹88?"*
- Finish by clicking **Export .xlsx** (3-tab Executive Award Workbook) and **Print Brief**.
