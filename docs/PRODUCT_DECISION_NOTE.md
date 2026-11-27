# Product Decision Note — Kill the Quote Spreadsheet

**Author:** Agam Garg  
**Primary Showcase:** Aerchain AI RFx & Quote Intelligence (`RFX-2026-ITHW-088` — Enterprise IT Hardware & Workplace Endpoints, ₹4.14 Cr Annual Spend, 30 SKUs, 5 Vendors; Corrugated Packaging showcase hosted separately at `aerchain-packaging-agam.vercel.app`)

---

## 1. What We Built (End-to-End Flow)
1. **Conversational RFx Authoring Co-pilot:** A buyer refines a 30-SKU Enterprise IT Hardware RFx, 8-item weighted Quality & Security Questionnaire (mandatory OEM MAF + BIS CRS/EPR knockouts), and commercial terms via natural language (`Gemini 2.5 Flash` tool-calling directly mutating the structured spec).
2. **Zero-Template Multi-Modal Quote Ingestion:** Five realistic messy submissions—an off-template multi-tab `.xlsx` (`+2.5%` insured transit in Tab 3), a letterhead `.pdf` (`-4.0%` volume rebate & `+₹1,850/unit` BIOS imaging fee in Page 2 footnotes), a narrative `.docx` covering only 27/30 lines, an angled `-6.2°` phone photo `.jpg` quoted in USD with mismatched UOMs (`per carton 10 units`, `per tray 20 units`, `per lot 50 units`), and a terse email (`"4% below last year on laptops, ₹1,200 flat off on monitors/docks, rest same as last year, freight extra"`). Real Gemini multimodal + structured extraction parses every file live (plus live upload for a 6th ad-hoc vendor).
3. **Normalized Matrix & Cell-Level Trust Layer:** Standardizes every cell to INR per RFx standard unit (`Ex-Works` vs `Effective Landed`), flags `Verified`, `Converted`, `Assumed`, `Needs Review`, and `Missing`, exposes exact conversion math + source excerpts in a slide-over Provenance Drawer, and lets buyers approve or override any rate live.
4. **Natural-Language Analyst Co-pilot & Exports:** Tool-calling AI over deterministic calculation engines (`get_comparison_summary`, `query_sku_matrix`, `run_award_scenario`, `render_chart`) supporting split awards, quality-gated filtering, USD FX sensitivity, inline Recharts charts, and multi-tab `.xlsx` / print-ready award brief exports.

---

## 2. Key Product Decisions (Judgment & Taste)
- **Separate AI Extraction from Deterministic Arithmetic:** LLMs read messy layouts, footnotes, and angled photos exceptionally well, but cannot be trusted to multiply quantities by converted unit rates or compute split savings on ₹4 crore spend. Gemini extracts raw numbers, UOM rules, and caveats; deterministic TypeScript computes landed rates, imputed baskets, and award scenarios.
- **Impute Missing Lines Rather Than Summing Partial Quotes Raw:** Deccan Infotech quotes 27/30 SKUs (omitting 10G SFP+ transceivers, 3kVA Rackmount UPS, and FIDO2 YubiKeys), making its raw total look artificially cheap. We explicitly separate `Quoted (27/30)` from `Imputed 30-SKU Basket` (imputing omitted lines at FY25 baseline).
- **Surface Buried Staging Fees & Rebates in Landed Cost:** In IT Hardware, a headline laptop quote hides whether Zero-Touch Autopilot/BIOS imaging (`+₹1,850/unit`), insured logistics (`+2.5%`), or annual volume rebates (`-4.0%`) are included. Every cell exposes both Ex-Works and Effective Landed INR plus the exact formula.
- **Mandatory OEM MAF & BIS CRS Knockouts Stay Visible, Not Hidden:** Rather than silently dropping Apex Global (angled USD photo, no India MAF/BIS CRS) and Bharat MicroTech (expired MAF, Net-15 advance), we keep them in the matrix marked `FAIL (Mandatory Knockout)` so the buyer can quantify the exact financial trade-off of compliance.

---

## 3. What We Deliberately Left Out (and Why)
- **Real SMTP/IMAP Email & WhatsApp Plumbing:** Stubbed via an interactive Vendor Inbox + real downloadable/uploadable files, as allowed by the brief, to focus engineering depth on real AI extraction and analytical trust.
- **ERP / Coupa / SAP PO Push & Vendor Portal Auth:** Downstream PO creation and supplier SSO add setup friction without proving extraction or reasoning quality.
- **Automated Multi-Round Reverse Auctions:** Awarding ₹4+ Cr IT Hardware requires human sign-off on OEM MAF validity, warranty entitlements, and UOM assumptions before automated counter-offers.
- **Persistent Multi-Tenant Database:** State lives cleanly in browser session state + Vercel serverless functions so reviewers can run live extractions and overrides immediately with zero login friction.

---

## 4. Where the Interesting Problem Actually Is
The hardest problem in enterprise RFx isn't OCR or chatting over clean JSON—**it is commercial ambiguity resolution under asymmetric risk**. A vendor writing *"4% below last year, freight extra"* or quoting *"per tray (20 units)"* in USD creates **silent financial and warranty exposure** that vanishes the moment someone retypes it into Excel. The real product unlock is **trust-graded normalization**: turning every ambiguous cell into an auditable hypothesis (`raw → conversion rule → assumption → confidence → human sign-off`) before a single chart or split-award recommendation is generated.
