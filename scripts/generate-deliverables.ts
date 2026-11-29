import fs from "node:fs";
import path from "node:path";
import PDFDocument from "pdfkit";
import PptxGenJS from "pptxgenjs";

const DOCS_DIR = path.join(process.cwd(), "docs");

async function generateOnePagePdf(): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 36, size: "A4" });
    const outPath = path.join(DOCS_DIR, "Aerchain_One_Page_Decision_Note.pdf");
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    // Header bar
    doc.rect(36, 36, 523, 52).fill("#0f172a");
    doc.fillColor("#fb923c").font("Helvetica-Bold").fontSize(9).text("AERCHAIN PM TAKE-HOME · ONE-PAGE DECISION NOTE", 48, 46);
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(15).text("Kill the Quote Spreadsheet — Product Decisions & Trade-offs", 48, 60);

    doc.fillColor("#475569").font("Helvetica").fontSize(8.5).text(
      "Author: Agam Garg   |   Primary Showcase: Enterprise IT Hardware (RFX-2026-ITHW-088, Rs. 4.13 Cr, 30 SKUs, 5 Vendors)   |   Live: aerchain-assignments-agam.vercel.app",
      36,
      96,
      { width: 523 }
    );

    const section = (title: string, bullets: Array<[string, string]>) => {
      doc.moveDown(0.55);
      doc.fillColor("#ea580c").font("Helvetica-Bold").fontSize(10).text(title, 36, doc.y, { width: 523 });
      doc.moveTo(36, doc.y + 2).lineTo(559, doc.y + 2).strokeColor("#e2e8f0").stroke();
      doc.moveDown(0.3);
      for (const [lead, body] of bullets) {
        doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8.5).text(`• ${lead}: `, 40, doc.y, {
          continued: true,
          width: 515,
        });
        doc.fillColor("#334155").font("Helvetica").fontSize(8.5).text(body, { width: 515 });
        doc.moveDown(0.22);
      }
    };

    section("1. What We Built (End-to-End Real AI Flow)", [
      [
        "Conversational RFx Co-pilot",
        "Buyer refines 30-SKU specs, quantities, target rates, commercial terms, and 8-item weighted quality questionnaire via live Gemini tool-calling, then dispatches across a simulated channel.",
      ],
      [
        "Zero-Template Multimodal Extraction",
        "Real Gemini extraction (with automatic multi-model fallback) across an off-template 3-tab .xlsx, letterhead .pdf with Page 2 discount/staging footnotes, narrative .docx (27/30 lines), angled -6.2 deg phone .jpg in USD + mixed UOMs, and terse relative email.",
      ],
      [
        "Conditional Rebate Clawback & Trust Layer",
        "Every cell lands in standard INR/UOM (Ex-Works vs Landed, optional 10% WACC & 7.5% Customs Duty), tagged Verified/Converted/Assumed/Needs Review/Missing. Detects Spec Drift, >±40% outliers, v1->v2 revisions, and split-award rebate threshold clawbacks.",
      ],
      [
        "Natural-Language Analyst & Exports",
        "Tool-calling analyst invokes deterministic engines (no LLM math) to simulate quality-gated splits, 70/30 resilience, FX sensitivity, inline charts, multi-tab .xlsx export, and print-ready executive award memos.",
      ],
    ]);

    section("2. Key Judgment Calls (Why We Designed It This Way)", [
      [
        "Separate Extraction from Arithmetic",
        "LLMs excel at reading messy layouts, footnotes, and skewed photos, but must never compute Rs. 4 Cr totals. Gemini extracts raw values and rules; deterministic TypeScript computes landed rates and split savings.",
      ],
      [
        "Impute Partial Quotes Apples-to-Apples",
        "Deccan Infotech quotes 27/30 SKUs (Rs. 371.09L raw vs Rs. 390.01L imputed). Separating Quoted from Imputed 30-SKU Basket prevents buyers from mistakenly awarding incomplete bids.",
      ],
      [
        "Default to Landed Cost & Expose Knockouts",
        "Headline unit rates lie when volume discounts (-4%), BIOS imaging (+Rs. 1,850/unit), or logistics (+2.5%) sit in footnotes/tabs. Non-compliant bids (no OEM MAF/BIS CRS) stay visible as FAIL so buyers can quantify compliance cost.",
      ],
    ]);

    section("3. What We Deliberately Left Out (and Why)", [
      [
        "Live SMTP/WhatsApp & ERP PO Sync",
        "Stubbed outbound dispatch/inbox and skipped SAP/Coupa PO push to keep 100% focus on real AI extraction, normalization trust, and analytical reasoning within 48 hours.",
      ],
      [
        "Multi-Tenant Auth & Reverse Auctions",
        "Zero-login session state lets evaluators test live uploads and analyst Q&A immediately; autonomous negotiation bots are unsafe until buyers verify UOM and quality assumptions.",
      ],
    ]);

    section("4. Where the Interesting Problem Actually Is", [
      [
        "Commercial Ambiguity Under Asymmetric Risk",
        "The hardest RFx problem isn't OCR or chatting over clean tables—it is resolving implicit commercial risk ('4% below last year, freight extra', 'per tray of 20', contingent rebates, silent 1-yr carry-in warranty drift) without hiding uncertainty. The real unlock is trust-graded normalization: turning every messy cell into an auditable hypothesis before a single chart or award recommendation is rendered.",
      ],
    ]);

    // Footer with all live URLs & repo
    doc.rect(36, 748, 523, 50).fillAndStroke("#f8fafc", "#cbd5e1");
    doc.fillColor("#0f172a").font("Helvetica-Bold").fontSize(8).text("Live Prototypes & Submission Deliverables", 46, 756);
    doc.fillColor("#334155").font("Helvetica").fontSize(7.5).text(
      "Primary (IT Hardware): https://aerchain-assignments-agam.vercel.app   |   Secondary (Packaging): https://aerchain-packaging-agam.vercel.app",
      46,
      769,
      { width: 505 }
    );
    doc.fillColor("#475569").font("Helvetica").fontSize(7.5).text(
      "Deck: Aerchain_Kill_The_Quote_Spreadsheet_Deck.pptx   |   Source: https://github.com/agam2993/aerchain_assignments_agam",
      46,
      782,
      { width: 505 }
    );

    doc.end();
    stream.on("finish", () => resolve());
    stream.on("error", reject);
  });
}

async function generateDeckPptx(): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.author = "Agam Garg";
  pptx.title = "Kill the Quote Spreadsheet — Aerchain PM Assignment";

  const DARK = "0F172A";
  const ORANGE = "EA580C";
  const SLATE = "334155";
  const MUTED = "64748B";
  const LIGHT = "F8FAFC";
  const GREEN = "047857";

  // Slide 1: Title
  {
    const s = pptx.addSlide();
    s.background = { color: DARK };
    s.addText("AERCHAIN · PRODUCT MANAGEMENT TAKE-HOME", {
      x: 0.7,
      y: 1.1,
      w: 11.5,
      h: 0.4,
      fontSize: 12,
      bold: true,
      color: "FB923C",
    });
    s.addText("Kill the Quote Spreadsheet", {
      x: 0.7,
      y: 1.65,
      w: 11.5,
      h: 0.9,
      fontSize: 38,
      bold: true,
      color: "FFFFFF",
    });
    s.addText(
      "End-to-end AI RFx authoring, zero-template multimodal quote normalization with cell-level provenance, and deterministic natural-language award analysis.",
      { x: 0.7, y: 2.6, w: 10.5, h: 0.9, fontSize: 16, color: "CBD5E1" }
    );
    s.addShape(pptx.ShapeType.rect, {
      x: 0.7,
      y: 3.8,
      w: 11.8,
      h: 1.2,
      fill: { color: "1E293B" },
      line: { color: "334155", pt: 1 },
    });
    s.addText(
      "Author: Agam Garg\nPrimary Demo (IT Hardware — Rs. 4.13 Cr): https://aerchain-assignments-agam.vercel.app\nSecondary Demo (Packaging — Rs. 4.16 Cr): https://aerchain-packaging-agam.vercel.app",
      { x: 0.9, y: 3.92, w: 11.4, h: 1.0, fontSize: 12, color: "E2E8F0", lineSpacingMultiple: 1.35 }
    );
  }

  // Slide 2: Problem & Dataset Scale
  {
    const s = pptx.addSlide();
    s.background = { color: LIGHT };
    s.addText("01 · THE WEEK WE DELETED & DATASET DESIGN", {
      x: 0.6,
      y: 0.4,
      w: 11,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: ORANGE,
    });
    s.addText("Built at Enterprise Scale Where Spreadsheets Break", {
      x: 0.6,
      y: 0.75,
      w: 11.5,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });

    const cards = [
      ["30 Standardized SKUs", "Laptops & Workstations, Monitors & Docks, Networking/AV, Upgrades/Power/FIDO2 Security."],
      ["Rs. 4.13 Cr Baseline", "Real FY25-26 Indian enterprise unit rates & quantities across Mumbai, Bengaluru, Gurugram."],
      ["5 Messy Formats", "Multi-tab .xlsx, letterhead .pdf, narrative .docx, angled phone .jpg, and terse plain-text email."],
      ["8-Item Quality Gate", "Weighted 100-pt scorecard with mandatory India OEM MAF & BIS CRS / CPCB EPR knockouts."],
    ];
    cards.forEach(([title, body], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 0.6 + col * 6.1;
      const y = 1.55 + row * 1.75;
      s.addShape(pptx.ShapeType.rect, {
        x,
        y,
        w: 5.8,
        h: 1.5,
        fill: { color: "FFFFFF" },
        line: { color: "CBD5E1", pt: 1 },
      });
      s.addText(title, { x: x + 0.25, y: y + 0.2, w: 5.3, h: 0.35, fontSize: 15, bold: true, color: DARK });
      s.addText(body, { x: x + 0.25, y: y + 0.6, w: 5.3, h: 0.75, fontSize: 12, color: SLATE });
    });
  }

  // Slide 3: Architecture
  {
    const s = pptx.addSlide();
    s.background = { color: LIGHT };
    s.addText("02 · END-TO-END ARCHITECTURE (REAL AI LOOPS)", {
      x: 0.6,
      y: 0.4,
      w: 11,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: ORANGE,
    });
    s.addText("Stubbed Plumbing, Real Multimodal Extraction & Tool-Calling Reasoning", {
      x: 0.6,
      y: 0.75,
      w: 12,
      h: 0.5,
      fontSize: 22,
      bold: true,
      color: DARK,
    });

    const stages = [
      ["1. RFx Co-pilot", "Vercel AI SDK + Gemini tool-calling updates SKUs, terms & questionnaire live; simulated Email/WhatsApp/Portal dispatch."],
      ["2. Multimodal Ingestion", "ExcelJS, Mammoth, native PDF & Gemini Vision extract raw rates/footnotes into Zod schemas (multi-model fallback chain)."],
      ["3. Trust Normalization", "Deterministic engine converts USD, pack UOMs, rebates, imaging fees & relative email rules; exposes Cell Provenance Drawer."],
      ["4. NL Analyst & Exports", "Gemini invokes deterministic scenario/query/chart tools over live state; exports 3-tab .xlsx & print Award Memo."],
    ];
    stages.forEach(([t, d], idx) => {
      const x = 0.5 + idx * 3.1;
      s.addShape(pptx.ShapeType.rect, {
        x,
        y: 1.6,
        w: 2.9,
        h: 3.1,
        fill: { color: "FFFFFF" },
        line: { color: idx === 2 ? ORANGE : "CBD5E1", pt: idx === 2 ? 2 : 1 },
      });
      s.addText(t, { x: x + 0.18, y: 1.85, w: 2.55, h: 0.45, fontSize: 14, bold: true, color: DARK });
      s.addText(d, { x: x + 0.18, y: 2.4, w: 2.55, h: 2.1, fontSize: 11.5, color: SLATE });
    });
  }

  // Slide 4: Ugly Edges Matrix
  {
    const s = pptx.addSlide();
    s.background = { color: LIGHT };
    s.addText("03 · THE UGLY EDGES WE SOLVED", {
      x: 0.6,
      y: 0.4,
      w: 11,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: ORANGE,
    });
    s.addText("5 Real Vendor Submissions — Zero Forced Templates", {
      x: 0.6,
      y: 0.75,
      w: 11.5,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });

    const rows = [
      [
        { text: "Vendor", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
        { text: "Format", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
        { text: "Ugly Edge Modeled", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
        { text: "System Handling & Trust Flag", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
      ],
      ["Meridian Tech", ".xlsx (3 tabs)", "Renamed headers, formulas, +2.5% transit in Tab 3", "Verified; applies +2.5% transit into Landed INR (93/100 PASS)"],
      ["Sahyadri IT", ".pdf (2 pages)", "-4% discount (Rs.2 Cr min off-take) & +Rs.1,850 BIOS fee on P2", "Converted; formula trace + split clawback watch (86/100 PASS)"],
      ["Deccan Infotech", ".docx (Prose)", "27/30 lines only (omits SKU-22,27,30) + SKU-04 Spec Drift", "Missing imputed (Rs.390.01L) + SKU-04 1-Yr vs 3-Yr flagged (79/100 PASS)"],
      ["Apex Global", "Angled .jpg", "-6.2 deg desk photo, USD, per carton(10)/tray(20)/lot(50)", "Converted (FX x UOM) + Mandatory MAF/BIS FAIL (58/100)"],
      ["Bharat MicroTech", "Email (.txt)", "-4% (1-6), -Rs.1,200 (7-14), rest last yr, +3.5% freight, Net-15 Adv", "Assumed vs FY25 + WACC penalty + MAF FAIL (64/100)"],
    ];
    s.addTable(rows as PptxGenJS.TableRow[], {
      x: 0.6,
      y: 1.45,
      w: 12.1,
      colW: [2.0, 1.45, 4.25, 4.4],
      fontSize: 10.2,
      border: { pt: 0.5, color: "CBD5E1" },
      margin: 6,
    });
  }

  // Slide 5: Trust Mechanisms
  {
    const s = pptx.addSlide();
    s.background = { color: LIGHT };
    s.addText("04 · EARNING TRUST WITH RS. 4 CRORE ON THE LINE", {
      x: 0.6,
      y: 0.4,
      w: 11,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: ORANGE,
    });
    s.addText("Every Number Is Auditable Before Any Award Decision", {
      x: 0.6,
      y: 0.75,
      w: 11.5,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });
    const trustPoints = [
      "1. Cell Provenance & BAFO Audit Trail: Click any cell for raw value, source snippet/doc, math formula, confidence %, and v1 -> v2 revision history delta.",
      "2. Spec Drift & Outlier Guardrails: Silent scope deviations (SKU-04 1-Yr Carry-In vs 3-Yr NBD) and >±40% baseline swings auto-flag Needs Review (confidence <=55%).",
      "3. Macro Cost Normalization Toggles: Live switches for Working Capital (10% p.a. WACC across Net-15 Adv to Net-45) and +7.5% Import Customs Duty (BCD).",
      "4. Zero LLM Arithmetic + Human Override: Gemini chooses scenarios & queries; deterministic TypeScript executes math with instant buyer cell overrides.",
    ];
    s.addText(trustPoints.join("\n\n"), {
      x: 0.7,
      y: 1.5,
      w: 11.8,
      h: 3.7,
      fontSize: 13.5,
      color: SLATE,
      lineSpacingMultiple: 1.25,
    });
  }

  // Slide 6: Analyst Scenario Findings
  {
    const s = pptx.addSlide();
    s.background = { color: LIGHT };
    s.addText("05 · ANALYST CO-PILOT & AWARD FINDINGS", {
      x: 0.6,
      y: 0.4,
      w: 11,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: ORANGE,
    });
    s.addText("Defensible Award Scenarios vs. Rs. 413.50L FY25 Baseline", {
      x: 0.6,
      y: 0.75,
      w: 11.5,
      h: 0.5,
      fontSize: 24,
      bold: true,
      color: DARK,
    });

    const scenRows = [
      [
        { text: "Award Scenario", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
        { text: "Landed Spend", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
        { text: "Savings vs FY25", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
        { text: "Allocation & Governance Insight", options: { bold: true, fill: { color: DARK }, color: "FFFFFF" } },
      ],
      ["Single-Vendor Best (Sahyadri IT)", "Rs. 386.42 L", "Rs. 27.08 L (6.55%)", "100% Sahyadri IT; simplest contracting, misses Deccan networking/peripheral prices."],
      ["Quality-Gated Split (Recommended)", "Rs. 380.12 L", "Rs. 33.37 L (8.07%)", "Sahyadri (12 SKUs, 67.7%) + Deccan (15, 27.6%) + Meridian (3, 4.7%). Extra Rs. 6.29L saved."],
      ["70/30 Resilient Dual-Source", "Rs. 390.88 L (Clawback!)", "Rs. 22.61 L (5.47%)", "Split drops Sahyadri below Rs. 2.0 Cr threshold, forfeiting 4% discount (+Rs. 6.43L clawback)."],
      ["Unconstrained Cheapest (Trap)", "Rs. 357.78 L", "Rs. 55.72 L (13.47%)", "98.9% to Apex Global (no India MAF/BIS CRS). With 10% WACC + 7.5% BCD -> collapses to 3 SKUs (Rs. 378.44L)."],
    ];
    s.addTable(scenRows as PptxGenJS.TableRow[], {
      x: 0.6,
      y: 1.5,
      w: 12.1,
      colW: [3.15, 1.75, 1.95, 5.25],
      fontSize: 10.5,
      border: { pt: 0.5, color: "CBD5E1" },
      margin: 7,
    });
  }

  // Slide 7: Judgment & Real Problem
  {
    const s = pptx.addSlide();
    s.background = { color: DARK };
    s.addText("06 · JUDGMENT, SCOPE TRADE-OFFS & THE REAL PROBLEM", {
      x: 0.6,
      y: 0.45,
      w: 11.5,
      h: 0.35,
      fontSize: 11,
      bold: true,
      color: "FB923C",
    });
    s.addText("Where the Interesting Problem Actually Is", {
      x: 0.6,
      y: 0.85,
      w: 11.5,
      h: 0.5,
      fontSize: 26,
      bold: true,
      color: "FFFFFF",
    });
    s.addText(
      "The hardest part of enterprise RFx is NOT OCR or NL chat over clean tables — it is commercial ambiguity resolution under asymmetric risk.\n\nWhen a vendor writes '4% below last year, freight extra' or quotes 'per tray (20 units)' in USD, retyping into Excel silently turns an uncertain hypothesis into false precision. Trust-graded normalization (raw -> conversion -> assumption -> confidence -> human sign-off) is what lets a buyer act with Rs. 4 crore on the line.",
      { x: 0.6, y: 1.55, w: 12.0, h: 2.3, fontSize: 13.5, color: "E2E8F0", lineSpacingMultiple: 1.3 }
    );
    s.addText(
      "Deliberately Left Out: Live SMTP/WhatsApp plumbing (stubbed inbox), ERP/SAP PO push, multi-tenant auth, and autonomous reverse-auction negotiation bots.",
      { x: 0.6, y: 4.15, w: 12.0, h: 0.8, fontSize: 12, color: "94A3B8" }
    );
    s.addText("Ready for live interactive demo · github.com/agam2993/aerchain_assignments_agam", {
      x: 0.6,
      y: 5.05,
      w: 12.0,
      h: 0.3,
      fontSize: 11,
      color: GREEN,
    });
  }

  await pptx.writeFile({
    fileName: path.join(DOCS_DIR, "Aerchain_Kill_The_Quote_Spreadsheet_Deck.pptx"),
  });
}

async function main() {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  await generateOnePagePdf();
  await generateDeckPptx();
  console.log("Generated formatted deliverables in docs/:");
  for (const f of ["Aerchain_One_Page_Decision_Note.pdf", "Aerchain_Kill_The_Quote_Spreadsheet_Deck.pptx"]) {
    const stat = fs.statSync(path.join(DOCS_DIR, f));
    console.log(` - ${f} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
