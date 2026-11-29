# Product Decision Note — Kill the Quote Spreadsheet

**Author:** Agam Garg  
**Primary Showcase:** Aerchain AI RFx & Quote Intelligence (`RFX-2026-ITHW-088` — Enterprise IT Hardware & Workplace Endpoints, ₹4.13 Cr Annual Spend, 30 SKUs, 5 Vendors)  
**Live Prototype:** https://aerchain-assignments-agam.vercel.app  
**Category-Agnostic Twin (Corrugated Packaging, ₹4.16 Cr):** https://aerchain-packaging-agam.vercel.app

---

## 1. What We Built (End-to-End Real AI Flow)
1. **Conversational RFx Authoring Co-pilot:** A buyer refines a 30-SKU Enterprise IT Hardware RFx, 8-item weighted Quality & Security Questionnaire (mandatory OEM MAF + BIS CRS/EPR knockouts), and commercial terms via natural language (`gemini-3-flash-preview` tool-calling mutating structured JSON state), then dispatches across a simulated Email / WhatsApp / Portal channel.
2. **Zero-Template Multi-Modal Quote Ingestion:** Five realistic messy submissions—an off-template 3-tab `.xlsx` (`+2.5%` insured transit in Tab 3), a letterhead `.pdf` (`-4.0%` volume rebate on ₹2.0 Cr+ off-take & `+₹1,850/unit` BIOS imaging fee in Page 2 footnotes), a narrative `.docx` covering only 27/30 lines with `SKU-04` silent warranty drift, an angled `-6.2°` phone photo `.jpg` quoted in USD with mixed UOMs (`per carton 10 units`, `per tray 20 units`, `per lot 50 units`), and a terse email (`"4% below last year on lines 1–6, ₹1,200 flat off lines 7–14, rest same as last year, freight extra"`). Live Gemini multimodal extraction (`gemini-3-flash-preview` with automatic fallback across `gemini-3.5-flash`, `gemini-3.6-flash`, `gemini-2.5-flash`, `gemini-3.5-flash-lite`) extracts every file live—plus live upload for a 6th ad-hoc vendor and `v1 → v2` BAFO revisions.
3. **Normalized Comparison Matrix & Trust Layer:** Standardizes every cell to INR per RFx standard unit (`Ex-Works` vs `Effective Landed`), flags `Verified`, `Converted`, `Assumed`, `Needs Review`, and `Missing`, enforces `>±40%` baseline outlier guardrails (confidence capped at 55%) and `Spec Drift` warnings, exposes Working Capital (`10% p.a. WACC`) & Import Customs (`+7.5% BCD`) toggles, and opens a slide-over Cell Provenance & BAFO Audit Trail Drawer with live human overrides.
4. **Natural-Language Analyst Co-pilot & Exports:** Tool-calling AI over deterministic calculation engines (`get_comparison_summary`, `query_sku_matrix`, `run_award_scenario`, `render_chart`) supporting split awards, conditional rebate threshold clawback detection, quality-gated filtering, USD FX sensitivity, inline Recharts visualizations, multi-tab `.xlsx` workbooks, and unclipped print-ready executive award memos.

---

## 2. Key Product Decisions (Judgment & Taste)
- **Separate AI Extraction from Deterministic Arithmetic:** LLMs read messy layouts, footnotes, and angled photos well, but must never compute ₹4 Cr totals or rebate splits. Gemini extracts structured commercial values and caveats; deterministic TypeScript computes landed rates, imputed baskets, and split savings.
- **Impute Partial Quotes Apples-to-Apples:** Deccan Infotech quotes 27/30 SKUs (`₹371.09 L` raw vs `₹390.01 L` imputed across lines 1–30). Explicitly separating `Quoted (27/30)` from `Imputed 30-SKU Basket` prevents buyers from mistakenly awarding incomplete bids.
- **Catch Contingent Volume-Discount Clawbacks Automatically:** Sahyadri IT offers `-4.0%` rebate on laptops/docks/monitors *only if* annual awarded volume reaches `₹2.00 Cr`. Under a 70/30 Resilient Dual-Source split, Sahyadri drops to `₹1.92 Cr`, forfeiting the rebate (`+₹6.43 L` net cost impact -> `₹390.88 L` vs `₹380.12 L` Quality-Gated Split).
- **Default to True Economic Landed Cost & Expose Knockouts:** Headline unit rates deceive buyers when BIOS imaging (`+₹1,850/unit`), insured logistics (`+2.5%`), working capital (`Net-15 Advance` vs `Net-45`), or import BCD (`+7.5%`) are ignored. Enabling `10% WACC + 7.5% BCD` shrinks Apex Global's unconstrained apparent lead from 29 SKUs (`₹357.78 L`) down to 3 SKUs (`₹378.44 L`), while mandatory MAF/BIS compliance failures stay visible as `FAIL`.

---

## 3. What We Deliberately Left Out (and Why)
- **Real SMTP/IMAP Email & WhatsApp Plumbing:** Stubbed via an interactive Vendor Inbox + downloadable/uploadable real artifacts, as permitted by the brief, keeping 100% engineering focus on real AI extraction and analytical trust.
- **ERP / Coupa / SAP PO Push & Multi-Tenant Auth:** Zero-login session state lets evaluators upload new files, revise quotes (`v2`), override cells, and interrogate the Analyst Co-pilot immediately without onboarding friction.
- **Autonomous Reverse-Auction Negotiation Bots:** Awarding ₹4+ Cr enterprise hardware requires human sign-off on OEM MAF validity, warranty specs, and UOM conversions before automated counter-offers are safe.

---

## 4. Where the Interesting Problem Actually Is
The hardest problem in enterprise RFx isn't OCR or chatting over clean JSON—**it is commercial ambiguity resolution under asymmetric risk**. A vendor writing *"4% below last year, freight extra"*, sneaking `"1-Yr Carry-In"` onto a `"3-Yr NBD Onsite"` spec, or tying `-4%` rebates to a `₹2.0 Cr` volume floor creates **silent financial and warranty exposure** that vanishes the moment someone retypes into Excel. The real unlock is **trust-graded normalization**: turning every ambiguous cell into an auditable hypothesis (`raw → conversion rule → assumption → confidence → human sign-off`) before a single chart or award recommendation is rendered.
