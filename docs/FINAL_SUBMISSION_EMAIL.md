# Ready-to-Send Submission Email — Aerchain PM Take-Home Assignment

**Subject:** Aerchain PM Take-Home Submission — Kill the Quote Spreadsheet (Agam Garg)

Hi Aerchain Team,

Thank you for the *"Kill the Quote Spreadsheet"* challenge—it was a genuinely engaging problem to design and build around real commercial ambiguity.

Here are all requested deliverables for my submission (primary showcase: **Enterprise IT Hardware — `RFX-2026-ITHW-088`, ~₹4.13 Cr spend across 30 SKUs and 5 messy vendor formats**):

1. **Recorded Video Walkthrough (Analyst Conversation & End-to-End Demo):**
   - **[INSERT LOOM / GOOGLE DRIVE VIDEO LINK HERE]**

2. **Live Working Prototype (Deployed & Interactive — Feel Free to Drive Live):**
   - **Primary Build (Enterprise IT Hardware):** https://aerchain-assignments-agam.vercel.app
   - *(Bonus Category-Agnostic Showcase — Corrugated Packaging, ~₹4.16 Cr):* https://aerchain-packaging-agam.vercel.app

3. **One-Page Decision Note & Architecture Deck:**
   - **Attached:** `Aerchain_One_Page_Decision_Note.pdf` *(what I decided, what I deliberately left out, and where the interesting problem actually lies)*
   - **Attached:** `Aerchain_Kill_The_Quote_Spreadsheet_Deck.pptx` *(7-slide summary of ugly edges, trust layer, and deterministic award findings)*

4. **Hosted App & Source Code:**
   - **Live App URL:** https://aerchain-assignments-agam.vercel.app
   - **GitHub Repository:** https://github.com/agam2993/aerchain_assignments_agam *(make sure repo visibility is switched to Public, or let me know your GitHub handle for collaborator access)*

---

### Quick Notes on What Makes the Build Real (Zero Hardcoded AI Answers)
- **Stubbed Plumbing, Real AI Loops:** Outbound RFx dispatch & inbox storage are intentionally client-session stubbed, while **Stage 1 RFx Authoring**, **Stage 2 Multi-Modal Quote Ingestion** (`.xlsx`, footnote-heavy `.pdf`, prose `.docx`, `-6.2°` angled `.jpg` in USD/pack UOMs, terse `.txt`, plus ad-hoc 6th-vendor upload & `v1 → v2` BAFO revisions), and **Stage 4 NL Analyst Co-pilot** all execute live Gemini calls (`gemini-3-flash-preview` with automatic model fallback) backed by deterministic TypeScript arithmetic.
- **High-Signal Prompts to Try Live in Stage 4 (Analyst & Award):**
  - *"What if we split it, cheapest per line, but only among vendors who cleared the quality questionnaire? Include a chart comparing all scenarios."*
  - *"Compare Single-Vendor Sahyadri vs Quality-Gated Split vs 70/30 Resilient Dual-Source — does Sahyadri breach its ₹2.0 Cr volume discount threshold in any split?"*
  - *"Why is Deccan Infotech's raw total misleading, and which SKUs have Spec Drift, assumptions, or UOM conversions?"*

Looking forward to walking through this live with you and testing any edge cases you want to throw at it!

Best regards,  
**Agam Garg**  
+91-7830159875 | garg.agam0@gmail.com | https://linkedin.com/in/agamgarg2993
