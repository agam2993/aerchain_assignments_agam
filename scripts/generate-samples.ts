import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import sharp from "sharp";
import { RFX_LINE_ITEMS, INITIAL_RFX } from "../src/lib/rfx-data";
import {
  VENDOR_1_APEX_RATES_INR,
  VENDOR_2_KAVERI_RATES_INR,
  VENDOR_3_DECCAN_RATES_INR,
  VENDOR_4_PACIFIC_RAW,
} from "../src/lib/sample-vendor-rates";

const OUT_DIR = path.join(process.cwd(), "public", "sample-quotes");

function ensureDir() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

// 1. VENDOR 1: Off-template Excel (.xlsx)
async function generateApexExcel() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Apex Corrugated Industries";

  const cover = wb.addWorksheet("Cover & Terms");
  cover.mergeCells("A1:E1");
  cover.getCell("A1").value = "APEX CORRUGATED INDUSTRIES — COMMERCIAL PROPOSAL";
  cover.getCell("A1").font = { bold: true, size: 14 };
  cover.addRow([]);
  cover.addRow(["Ref Quote #", "APEX/FY26/9941", "RFx Ref", INITIAL_RFX.id]);
  cover.addRow(["Contact", "Vikramaditya Rao (VP Sales)", "Email", "vikram.rao@apexcorrugated.in"]);
  cover.addRow(["Payment Terms", "Net 45 Days from GRN", "Lead Time", "4 Working Days (Chakan, Hosur, Bawal)"]);
  cover.addRow(["Certifications", "ISO 9001:2015 (#IN-9001-44821), FSC Recycled, In-house NABL BST Lab"]);
  cover.addRow(["Important Note", "See Tab 'Freight Matrix' for PAN-India freight surcharge (4.0% on Ex-Works)."]);
  cover.columns.forEach((c) => {
    c.width = 28;
  });

  const sheet = wb.addWorksheet("Master Price Sheet");
  sheet.mergeCells("A1:G1");
  sheet.getCell("A1").value = "COMMERCIAL SCHEDULE — EX-WORKS RATES (EXCLUDING FREIGHT & GST 18%)";
  sheet.getCell("A1").font = { bold: true, size: 12 };
  sheet.mergeCells("A2:G2");
  sheet.getCell("A2").value = "All prices in INR per single RFx standard unit. Freight Matrix applies separately (+4.0%).";
  sheet.addRow([]);

  const headerRow = sheet.addRow([
    "Apex Internal Code",
    "Buyer SKU Ref",
    "Particulars & Ply Spec",
    "Billing Unit",
    "Est. Annual Qty",
    "Ex-Works Rate (INR)",
    "Ex-Works Annual Value",
  ]);
  headerRow.font = { bold: true };

  RFX_LINE_ITEMS.forEach((item, idx) => {
    const rate = VENDOR_1_APEX_RATES_INR[item.id];
    const rowNum = 5 + idx;
    sheet.addRow([
      `APX-PKG-${101 + idx}`,
      item.id,
      item.name,
      item.standardUom.replace("per ", "").toUpperCase(),
      item.annualQty,
      rate,
      { formula: `E${rowNum}*F${rowNum}` },
    ]);
  });

  sheet.getColumn(1).width = 18;
  sheet.getColumn(2).width = 14;
  sheet.getColumn(3).width = 44;
  sheet.getColumn(4).width = 14;
  sheet.getColumn(5).width = 16;
  sheet.getColumn(6).width = 20;
  sheet.getColumn(7).width = 22;

  const freight = wb.addWorksheet("Freight Matrix");
  freight.addRow(["Plant Hub", "Destination Hub", "Freight Surcharge (%)", "Transit SLA"]);
  freight.addRow(["Chakan (Pune)", "Bhiwandi (MH)", "4.0%", "2 Working Days"]);
  freight.addRow(["Hosur (TN)", "Bengaluru (KA)", "4.0%", "2 Working Days"]);
  freight.addRow(["Bawal (HR)", "Manesar (HR)", "4.0%", "2 Working Days"]);
  freight.addRow(["Note", "Uniform 4.0% blended PAN-India freight applies on all Master Price Sheet ex-works rates."]);
  freight.columns.forEach((c) => {
    c.width = 26;
  });

  await wb.xlsx.writeFile(path.join(OUT_DIR, "apex-corrugated-quote.xlsx"));
}

// 2. VENDOR 2: Letterhead PDF with buried rebate & tooling footnote (.pdf)
async function generateKaveriPdf(): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const outPath = path.join(OUT_DIR, "kaveri-packaging-quote.pdf");
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    doc.fontSize(16).font("Helvetica-Bold").text("KAVERI PACKAGING SOLUTIONS PVT. LTD.", { align: "left" });
    doc.fontSize(9).font("Helvetica").text("Plot 44, Peenya Industrial Area Phase II, Bengaluru 560058 | GSTIN: 29AABCK8821M1Z2");
    doc.text("Email: bids@kaveripack.co.in | Contact: Meenakshi Sundaram | Date: 21 Nov 2026 | Ref: KPS/RFX-042");
    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.6);

    doc.fontSize(10).font("Helvetica-Bold").text(`Subject: Quotation for ${INITIAL_RFX.id} (${INITIAL_RFX.buyerCompany})`);
    doc.fontSize(8.5).font("Helvetica").text("Quoted in INR per RFx standard UOM. Quality Certifications: ISO 9001:2015, FSC Mix Credit, Batch BST & ECT COA (avg 19.2 kg/cm²). Payment Terms: Net 45 Days. Delivery: 3 days BLR, 5 days MH/HR.");
    doc.moveDown(0.6);

    const drawHeader = () => {
      const y = doc.y;
      doc.font("Helvetica-Bold").fontSize(8);
      doc.text("SKU", 40, y, { width: 48 });
      doc.text("Item Description", 92, y, { width: 255 });
      doc.text("UOM", 352, y, { width: 65 });
      doc.text("Qty/Yr", 418, y, { width: 55, align: "right" });
      doc.text("Quoted Rate (INR)*", 478, y, { width: 77, align: "right" });
      doc.moveDown(0.4);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(0.3);
    };

    drawHeader();

    RFX_LINE_ITEMS.forEach((item, idx) => {
      if (idx === 19) {
        doc.moveDown(0.3);
        doc.font("Helvetica-Oblique").fontSize(7.5).text("*See Page 2 footnotes for applicable annual volume discounts, die-cut tooling charges & freight terms.", 40, doc.y, { width: 515 });
        doc.addPage();
        doc.fontSize(9).font("Helvetica-Bold").text("KAVERI PACKAGING SOLUTIONS — QUOTATION SCHEDULE (CONT.)");
        doc.moveDown(0.4);
        drawHeader();
      }
      const rate = VENDOR_2_KAVERI_RATES_INR[item.id];
      const y = doc.y;
      doc.font("Helvetica").fontSize(8);
      doc.text(item.id, 40, y, { width: 48 });
      doc.text(item.name, 92, y, { width: 255 });
      doc.text(item.standardUom, 352, y, { width: 65 });
      doc.text(item.annualQty.toLocaleString("en-IN"), 418, y, { width: 55, align: "right" });
      doc.text(`INR ${rate.toFixed(2)}`, 478, y, { width: 77, align: "right" });
      doc.moveDown(0.42);
    });

    doc.moveDown(0.6);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);
    doc.font("Helvetica-Bold").fontSize(8.5).text("*COMMERCIAL FOOTNOTES & SPECIAL CONDITIONS (IMPORTANT):", 40, doc.y, { width: 515 });
    doc.moveDown(0.25);
    doc.font("Helvetica").fontSize(8).text(
      "1. Annual Volume Discount (Rebate): A 3.5% trade discount applies retroactively on Lines 1 through 16 (SKU-01 to SKU-16, all 5-Ply and 3-Ply cartons) upon quarterly off-take >= INR 75 Lakhs (Verve annual schedule exceeds threshold).\n" +
      "2. Die-Cut Tooling Amortization: An additional Rs. 1.20 per piece tooling charge applies on die-cut items SKU-04, SKU-07, and SKU-19.\n" +
      "3. Freight & Logistics: Free door delivery in Bengaluru; 2.0% blended freight surcharge across Bhiwandi & Manesar schedules (applied uniformly as +2.0% freight factor in multi-plant evaluation).\n" +
      "4. GST: 18% GST extra as applicable. Quote valid for 90 days.",
      40,
      doc.y,
      { width: 515 }
    );

    doc.end();
    stream.on("finish", () => resolve());
    stream.on("error", reject);
  });
}

// 3. VENDOR 3: Narrative Word Document (.docx) with 27/30 lines in prose paragraphs
async function generateDeccanDocx() {
  const children: Paragraph[] = [
    new Paragraph({
      text: "DECCAN BOX & CRAFT PVT. LTD.",
      heading: HeadingLevel.HEADING_1,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: "Commercial & Technical Proposal — Ref: DBC/2026/RFX-042 | Hyderabad | Contact: Ananya Deshmukh (ananya@deccanbox.in)",
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "1. Executive Summary & Quality Compliance",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: "Deccan Box & Craft is pleased to submit our commercial offer for Verve Consumer & D2C Logistics Pvt. Ltd. We hold active ISO 9001:2015 and FSC Recycled certifications (Appendix A) and dispatch every lot with automated Bursting Strength (BST) lab certificates. Delivery lead time is 5 working days for Bengaluru and Bhiwandi, and 6 working days for Manesar. Standard 10-day safety buffer and 48-hour replacement SLA apply. Payment terms: Net 45 days from GRN. All rates below are FOR destination (freight included, 0% extra freight), excluding 18% GST.",
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "2. Section A — Heavy-Duty 5-Ply Master Cartons (All Rates INR per box, FOR Destination)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `For your 5-ply RSC master cartons, we offer SKU-01 (18x14x12") at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-01"]!.toFixed(2)} per box, SKU-02 (24x18x16") at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-02"]!.toFixed(2)} per box, and SKU-03 (16x12x10") at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-03"]!.toFixed(2)} per box. For specialty 5-ply lines, SKU-04 (20x16x14" Die-Cut Export — NOTE: offered in 150 GSM semi-virgin liner instead of 180 GSM moisture-barrier virgin kraft) is quoted at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-04"]!.toFixed(2)}/box, SKU-05 (22x16x12" Heavy Appliance) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-05"]!.toFixed(2)}/box, SKU-06 (14x10x8" Cold-Chain Waxed) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-06"]!.toFixed(2)}/box, SKU-07 (18x18x18" Bulk Bin) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-07"]!.toFixed(2)}/box, and SKU-08 (12x12x10" Inner Master) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-08"]!.toFixed(2)}/box.`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "3. Section B — 3-Ply E-Commerce & Mailer Boxes (INR per box, FOR Destination)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `Our high-speed rotary die-cut line prices SKU-09 (10x8x4" Mailer) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-09"]!.toFixed(2)}/box, SKU-10 (8x6x4" Mailer) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-10"]!.toFixed(2)}/box, SKU-11 (12x9x5" Apparel Mailer) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-11"]!.toFixed(2)}/box, and SKU-12 (14x10x4" Flat Shipper) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-12"]!.toFixed(2)}/box. Smaller & retail lines are offered as: SKU-13 (6x4x3" Mini Cosmetic) ₹${VENDOR_3_DECCAN_RATES_INR["SKU-13"]!.toFixed(2)}/box, SKU-14 (16x12x6" Retail Shelf) ₹${VENDOR_3_DECCAN_RATES_INR["SKU-14"]!.toFixed(2)}/box, SKU-15 (9x7x3" Anti-Static) ₹${VENDOR_3_DECCAN_RATES_INR["SKU-15"]!.toFixed(2)}/box, and SKU-16 (11x8x4" Subscription Kit) ₹${VENDOR_3_DECCAN_RATES_INR["SKU-16"]!.toFixed(2)}/box.`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "4. Section C — Partitions, Kraft Pads & Corrugated Rolls (Core Specialty)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `Given our dedicated partition slotting plant, we offer highly aggressive landed pricing: SKU-17 (5-Ply Slotted Partition Grid) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-17"]!.toFixed(2)} per piece, SKU-18 (3-Ply Layer Pad) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-18"]!.toFixed(2)} per pad, SKU-19 (Die-Cut Bottle Cradle) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-19"]!.toFixed(2)} per piece, SKU-20 (2-Ply Wrap Roll 48"x100m) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-20"]!.toFixed(2)} per roll, SKU-21 (Heavy Pallet Top Cap) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-21"]!.toFixed(2)} per piece, SKU-22 (Edge Corner Board) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-22"]!.toFixed(2)} per piece, and SKU-23 (Honeycomb Void-Fill Sheet) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-23"]!.toFixed(2)} per pad.`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "5. Section D — Consumables & Scope Exclusions (27 of 30 Lines Quoted)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `For standard sealing consumables we quote SKU-25 (BOPP Printed Tape 48mmx65m) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-25"]!.toFixed(2)} per roll, SKU-26 (Water-Activated Kraft Tape) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-26"]!.toFixed(2)} per roll, SKU-27 (Virgin PP Strapping Roll) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-27"]!.toFixed(2)} per roll, and SKU-29 (LLDPE Stretch Wrap Film) at ₹${VENDOR_3_DECCAN_RATES_INR["SKU-29"]!.toFixed(2)} per roll.`,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: "IMPORTANT EXCLUSION NOTE: Due to current barrier-coating press allocation, Deccan Box is NOT quoting SKU-24 (VCI Anti-Corrosion Export Liner), SKU-28 (Silica Gel Desiccant Pouch), and SKU-30 (Food-Grade PE-Coated Tray Liner). Total items quoted: 27 of 30.",
          bold: true,
        }),
      ],
    }),
  ];

  const doc = new Document({
    sections: [{ children }],
  });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(OUT_DIR, "deccan-box-proposal.docx"), buf);
}

// 4. VENDOR 4: Angled phone-camera photo (.jpg) of a printed rate card in USD & per-100-pcs / per-case
async function generatePacificRimAngledPhoto() {
  const rowsSvg = RFX_LINE_ITEMS.map((item, idx) => {
    const raw = VENDOR_4_PACIFIC_RAW[item.id];
    const y = 185 + idx * 33;
    const bg = idx % 2 === 0 ? "#faf9f5" : "#f0eee6";
    const escName = item.name.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    return `
      <rect x="44" y="${y - 22}" width="1012" height="31" fill="${bg}" />
      <line x1="44" y1="${y + 9}" x2="1056" y2="${y + 9}" stroke="#cbd5e1" stroke-width="1" />
      <text x="56" y="${y}" font-family="Courier New, monospace" font-size="16" font-weight="bold" fill="#1e293b">${item.id}</text>
      <text x="148" y="${y}" font-family="Arial, sans-serif" font-size="15.5" fill="#1f2937">${escName}</text>
      <text x="640" y="${y}" font-family="Courier New, monospace" font-size="15" fill="#334155">${raw.uomLabel}</text>
      <text x="1038" y="${y}" font-family="Courier New, monospace" font-size="16.5" font-weight="bold" fill="#0f172a" text-anchor="end">$${raw.rawUsd.toFixed(2)} USD</text>
    `;
  }).join("\n");

  const cardSvg = `
  <svg width="1100" height="1320" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="paperShade" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fdfcf8" />
        <stop offset="55%" stop-color="#f5f3ec" />
        <stop offset="100%" stop-color="#e8e4d8" />
      </linearGradient>
      <linearGradient id="phoneShadow" x1="0%" y1="0%" x2="100%" y2="85%">
        <stop offset="0%" stop-color="#000000" stop-opacity="0.0" />
        <stop offset="65%" stop-color="#000000" stop-opacity="0.04" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0.18" />
      </linearGradient>
    </defs>

    <!-- Printed Paper Sheet -->
    <rect x="16" y="16" width="1068" height="1288" rx="4" fill="url(#paperShade)" stroke="#cbd5e1" stroke-width="2" />

    <!-- Header -->
    <text x="48" y="64" font-family="Arial, sans-serif" font-size="25" font-weight="bold" fill="#0f172a">PACIFIC RIM PACKTECH PTE — EXPORT RATE CARD</text>
    <text x="48" y="90" font-family="Arial, sans-serif" font-size="14.5" fill="#475569">Chennai Port Consolidation | Quotes in USD CIF Chennai/Nhava Sheva | Lead Time: 14-18 Working Days</text>
    <text x="48" y="112" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#991b1b">NOTE: Prices in USD per 100 pcs (cartons/liners) or per Case/Roll as stated. LC / 50% Advance. No batch BST COA.</text>
    <line x1="44" y1="126" x2="1056" y2="126" stroke="#334155" stroke-width="2" />

    <!-- Table Header -->
    <rect x="44" y="134" width="1012" height="30" fill="#1e293b" />
    <text x="56" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">SKU</text>
    <text x="148" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">ITEM DESCRIPTION</text>
    <text x="640" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">BILLING UOM</text>
    <text x="1038" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="end">RATE (USD)</text>

    ${rowsSvg}

    <!-- Stamp / Footer -->
    <line x1="44" y1="1195" x2="1056" y2="1195" stroke="#475569" stroke-width="1.5" />
    <text x="48" y="1225" font-family="Courier New, monospace" font-size="14" fill="#334155">VALIDITY: 30 DAYS | FX NOT INCLUDED | CUSTOMS DUTY &amp; PORT HANDLING INCLUDED IN CIF USD</text>
    <text x="48" y="1250" font-family="Courier New, monospace" font-size="13.5" fill="#475569">QUALITY STATUS: ISO 9001 VALID | FSC RENEWAL PENDING | OVERSEAS MILL SPEC SHEET ONLY</text>
    <rect x="815" y="1205" width="225" height="62" rx="6" fill="none" stroke="#1d4ed8" stroke-width="2.5" transform="rotate(-4 925 1236)" />
    <text x="927" y="1232" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8" text-anchor="middle" transform="rotate(-4 925 1236)">PACIFIC RIM PACKTECH</text>
    <text x="927" y="1252" font-family="Courier New, monospace" font-size="11.5" fill="#1d4ed8" text-anchor="middle" transform="rotate(-4 925 1236)">SIGNED: K. NATARAJAN</text>

    <!-- Diagonal phone shadow overlay -->
    <rect x="16" y="16" width="1068" height="1288" fill="url(#phoneShadow)" />
  </svg>`;

  const sheetPng = await sharp(Buffer.from(cardSvg)).png().toBuffer();

  // Place rotated paper onto a warm wooden desk background with slight blur & JPEG phone compression
  const deskBg = await sharp({
    create: {
      width: 1360,
      height: 1580,
      channels: 3,
      background: { r: 162, g: 138, b: 114 },
    },
  })
    .png()
    .toBuffer();

  const rotatedSheet = await sharp(sheetPng)
    .rotate(-6.2, { background: { r: 162, g: 138, b: 114, alpha: 0 } })
    .toBuffer();

  await sharp(deskBg)
    .composite([{ input: rotatedSheet, gravity: "center" }])
    .modulate({ brightness: 0.96, saturation: 0.95 })
    .jpeg({ quality: 84 })
    .toFile(path.join(OUT_DIR, "pacific-rim-ratecard-angled.jpg"));
}

// 5. VENDOR 5: Terse plain-text email (.txt)
async function generateShreeGaneshEmail() {
  const emailText = `From: Rajesh Mehta <rajesh.mehta@shreeganeshboards.com>
To: procurement@verveconsumer.in
Date: Thu, 26 Nov 2026 17:42:10 +0530
Subject: Re: ${INITIAL_RFX.id} - Quick quote from Shree Ganesh Mill & Boards

Hi Team,

Sorry for the delay, mill audit is ongoing so sending quick rates directly here instead of filling the portal sheet:

- ₹42/kg for the 5-ply cartons (lines 1 to 8)
- 38 for the 3-ply boxes (lines 9 to 16)
- Rest of the items (SKU-17 to SKU-30) same as last year rates
- Freight extra at actuals from Vapi (usually works out to ~5.5% blended across your 3 plants)
- Payment terms: Net 15 advance

Quality note: ISO 9001:2015 is active (not FSC certified). Our Bursting Strength (BST) machine is under third-party calibration so batch-level BST COA won't be available for the next 60 days.

Let us know if you want to lock kraft paper capacity for Q1.

Regards,
Rajesh Mehta
Director, Shree Ganesh Mill & Boards (Vapi, GJ)
+91-98250-44102
`;
  fs.writeFileSync(path.join(OUT_DIR, "shree-ganesh-email.txt"), emailText, "utf8");
}

async function main() {
  ensureDir();
  console.log("Generating 5 messy vendor quote artifacts in public/sample-quotes/ ...");
  await generateApexExcel();
  await generateKaveriPdf();
  await generateDeccanDocx();
  await generatePacificRimAngledPhoto();
  await generateShreeGaneshEmail();
  console.log("Done! Files generated:");
  for (const f of fs.readdirSync(OUT_DIR)) {
    const stat = fs.statSync(path.join(OUT_DIR, f));
    console.log(` - ${f} (${(stat.size / 1024).toFixed(1)} KB)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
