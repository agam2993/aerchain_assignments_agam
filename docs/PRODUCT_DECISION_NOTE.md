# Product Decision Note — Kill the Quote Spreadsheet

**Author:** Agam Garg  
**Project:** Aerchain AI RFx & Quote Intelligence (`RFX-2026-PKG-042` — Corrugated Packaging, ₹4.16 Cr Annual Spend, 30 SKUs, 5 Vendors)

---

## 1. What We Built (End-to-End Flow)
1. **Conversational RFx Authoring Co-pilot:** A buyer refines a 30-SKU Corrugated Packaging RFx, 8-item weighted Quality Questionnaire (with mandatory knockouts), and commercial terms via natural language (`Gemini 2.5 Flash` tool-calling directly mutating the structured spec).
2. **Zero-Template Multi-Modal Quote Ingestion:** Five realistic messy submissions—an off-template multi-tab `.xlsx`, a letterhead `.pdf` with rebate/tooling footnotes, a narrative `.docx` covering only 27/30 lines, an angled `-6.2°` phone photo `.jpg` quoted in USD & `per 100 pcs`, and a terse email (`"₹42/kg for 5-ply, 38 for 3-ply, rest same as last year, freight extra"`). Real Gemini multimodal + structured extraction parses raw text, tables, footnotes, and images into a unified schema (plus live upload for a 6th ad-hoc vendor).
3. **Normalized Matrix & Cell-Level Trust Layer:** Standardizes every cell to INR per RFx unit (`Ex-Works` vs `Effective Landed`), flags `Verified`, `Converted`, `Assumed`, `Needs Review`, and `Missing`, exposes exact conversion math + source excerpts in a slide-over Provenance Drawer, and lets buyers approve or override any rate live.
4. **Natural-Language Analyst Co-pilot & Exports:** Tool-calling AI over deterministic calculation engines (`get_comparison_summary`, `query_sku_matrix`, `run_award_scenario`, `render_chart`) supporting split awards, quality-gated filtering, FX sensitivity, inline Recharts charts, and multi-tab `.xlsx` / print-ready award brief exports.

---

## 2. Key Product Decisions (Judgment & Taste)
- **Separate AI Extraction from Deterministic Arithmetic:** LLMs read messy layouts, footnotes, and angled photos exceptionally well, but cannot be trusted to multiply 30 quantities by converted unit rates or compute split savings on ₹4 crore spend. Gemini extracts raw numbers, UOM rules, and caveats; deterministic TypeScript computes landed rates, imputed baskets, and award scenarios.
- **Impute Missing Lines Rather Than Summing Partial Quotes Raw:** Deccan Box quotes 27/30 SKUs, making its raw total appear deceptively low. We explicitly display `Quoted (27/30)` separately from `Imputed 30-SKU Basket` (imputing omitted lines at FY25 baseline) so buyers never award on an apples-to-oranges sum.
- **Default to "Effective Landed Cost" with Toggleable Provenance:** A quote's headline unit price lies when freight (`+4%` in Tab 3), volume rebates (`-3.5%` in a PDF footnote), or tooling (`+₹1.20/pc`) sit outside the table. Every cell carries both Ex-Works and Landed INR plus the exact formula.
- **Mandatory Quality Knockouts Stay Visible, Not Hidden:** Rather than silently filtering out Pacific Rim (USD/angled photo) and Shree Ganesh (`₹42/kg` email), we keep them in the matrix marked `FAIL (Mandatory Knockout)` so a buyer can run *"What if we ignore quality?"* vs *"Quality-gated split"* and quantify the exact cost of compliance.

---

## 3. What We Deliberately Left Out (and Why)
- **Real SMTP/IMAP Email & WhatsApp Plumbing:** Stubbed via an interactive Vendor Inbox + real downloadable/uploadable files, as allowed by the brief, to keep 100% engineering focus on real AI extraction and reasoning loops.
- **ERP / SAP PO Push & Vendor Portal Auth:** Downstream PO creation and supplier SSO add setup friction without proving extraction or analytical trust.
- **Automated Multi-Round Reverse Auctions / Negotiation Bots:** Awarding ₹4 Cr packaging requires buyer sign-off on quality risk and UOM assumptions before autonomous counter-offers.
- **Persistent Multi-Tenant Database:** State lives cleanly in session/browser state + Vercel serverless functions so anyone can run live extractions and cell overrides immediately without auth walls.

---

## 4. Where the Interesting Problem Actually Is
The hardest problem in enterprise RFx isn't OCR or chatting over clean JSON—**it is commercial ambiguity resolution under asymmetric risk**. A vendor writing *"rest same as last year, freight extra"* or burying a contingent rebate in a footnote creates **silent financial exposure** that looks identical to a verified number once typed into Excel. The real product unlock is **trust-graded normalization**: turning every ambiguous cell into an auditable hypothesis (`raw → conversion rule → assumption → confidence → human sign-off`) before a single chart or split-award recommendation is generated.
