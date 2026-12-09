# Kill the Quote Spreadsheet — Aerchain AI RFx & Quote Intelligence

End-to-end AI procurement workspace built for the Aerchain Product Management Take-Home Assignment:
1. **RFx Co-pilot** — Talk an RFx into existence (scope, 30 line items, weighted quality questionnaire with mandatory knockouts, commercial terms) using live Gemini tool-calling.
2. **Zero-Template Multi-Modal Vendor Ingestion** — Real Gemini multimodal extraction (`gemini-3-flash-preview` with automatic fallback chain) across off-template multi-tab `.xlsx`, letterhead `.pdf` with footnotes, narrative `.docx` (partial 27/30 quote), angled `.jpg` phone photo (USD + mismatched pack/carton/tray UOMs), and terse plain-text email replies.
3. **Normalized Comparison Matrix & Trust Layer** — Side-by-side 30-SKU × 5-vendor grid normalized to INR per RFx standard unit, imputed 30-SKU apples-to-apples totals for partial quotes, and a Cell Provenance & Audit Trail Drawer with human override controls.
4. **Natural-Language Analyst Co-pilot & Exports** — Real Gemini tool-calling over deterministic scenario & math engines with interactive Recharts visualizations, multi-tab `.xlsx` workbook export, and print-ready executive award briefs.

## Live Deployments
- **Primary Showcase (Enterprise IT Hardware — `RFX-2026-ITHW-088`):** https://aerchain-assignments-agam.vercel.app
- **Corrugated Packaging Showcase (`RFX-2026-PKG-042`):** https://aerchain-packaging-agam.vercel.app

*(Configured via `NEXT_PUBLIC_DEFAULT_DATASET=ithw` or `packaging`.)*

## Documentation
- [One-Page Product Decision Note (PDF)](docs/Aerchain_One_Page_Decision_Note.pdf)
- [Walkthrough & Architecture Deck (PPTX)](docs/Aerchain_Kill_The_Quote_Spreadsheet_Deck.pptx)
