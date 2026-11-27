# Recorded Walkthrough Guide — Kill the Quote Spreadsheet (4–5 Min)

Use this script for your **Loom / Google Drive video** (which the PDF brief specifically asks to focus on the **analyst conversation** and the questions worth asking).

---

## Minute 0:00–0:45 — Context & Stage 1 (RFx Co-pilot)
- Open the live deployed URL.
- Point out `RFX-2026-PKG-042` (Corrugated Packaging, **₹4.16 Cr** annual baseline across **30 SKUs** and an 8-item weighted Quality Questionnaire with 2 mandatory knockouts).
- Quickly show the **RFx Co-pilot** on the left: type/click *"Raise Quality Pass Threshold to 80/100"* or show how conversational edits mutate the structured spec live, then click **Open Vendor Inbox (5 Replies)**.

## Minute 0:45–1:45 — Stage 2 (Messy Vendor Inbox & Real Gemini Extraction)
- Briefly show the 5 deliberately messy submissions (no templates):
  1. **Apex (.xlsx):** Off-template 3-tab workbook with `+4%` freight hidden in Tab 3.
  2. **Kaveri (.pdf):** Letterhead PDF with a `-3.5%` volume rebate & `+₹1.20/pc` tooling buried in Page 2 footnotes.
  3. **Deccan (.docx):** Narrative prose proposal quoting **27/30 lines** (omits SKU-24, 28, 30).
  4. **Pacific Rim (.jpg):** Click **Inspect** to show the actual angled phone photo quoted in **USD** and `per 100 pcs` / `per case (24 rolls)` (and failed mandatory BST COA).
  5. **Shree Ganesh (.txt):** Click **Inspect** to show `"₹42/kg for 5-ply, 38 for 3-ply, rest same as last year, freight extra"`.
- Click **"Run Live Gemini Extraction (All 5)"** so the reviewer watches real `gemini-2.5-flash` multimodal extraction run live!

## Minute 1:45–2:45 — Stage 3 (Normalized Matrix & Trust Layer)
- Open **Comparison & Trust**:
  - Point out **Imputed 30-SKU Total** vs **Quoted (27/30)** on Deccan so incomplete quotes never cheat.
  - Toggle **Quality-Cleared Only** and change **USD/INR FX** (`84.50 → 88.00`) to show live normalization.
  - Click a **Pacific Rim** cell (`Converted`) and a **Shree Ganesh** cell (`Assumed`) to open the **Cell Provenance & Audit Trail Drawer**—show the original photo/excerpt, conversion formula, confidence score, and human override button.

## Minute 2:45–4:45 — Stage 4 (The Analyst Conversation — Core of the Video!)
Open **Analyst & Award** and ask these 4 high-signal questions live:
1. **The VP's Exact Question:**
   > *"What if we split it, cheapest per line, but only among vendors who cleared the quality questionnaire? Include a chart comparing all scenarios."*
   - Highlight how the AI calls `run_award_scenario` + `render_chart`—never guessing math—and shows exact savings across Kaveri + Deccan + Apex while excluding Pacific Rim & Shree Ganesh.
2. **Quantifying Supply Resilience:**
   > *"Compare Single-Vendor Apex vs Quality-Gated Split vs 70/30 Resilient Dual-Source. How much extra does resilience cost?"*
   - Show the exact ₹ Lakh premium for dual-sourcing risk mitigation.
3. **Interrogating Assumptions & Trust:**
   > *"Why is Deccan's raw total misleading, and which numbers in the matrix rely on assumptions or conversions?"*
   - Show the AI calling out partial 27/30 coverage, `₹/kg × weightKg` derivations, and Page 2 rebate conditions.
4. **Live FX & Risk Sensitivity:**
   > *"What happens if USD/INR moves to ₹88 and we reconsider Pacific Rim?"*
- Finish by clicking **Export .xlsx** (3-tab Executive Award Workbook) and **Print Brief**.
