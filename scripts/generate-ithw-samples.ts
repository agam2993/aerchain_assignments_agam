import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from "docx";
import sharp from "sharp";
import { ITHW_LINE_ITEMS, INITIAL_ITHW_RFX } from "../src/lib/ithw-data";
import {
  ITHW_V1_MERIDIAN_RATES_INR,
  ITHW_V2_SAHYADRI_RATES_INR,
  ITHW_V3_DECCAN_RATES_INR,
  ITHW_V4_APEXGLOBAL_RAW,
} from "../src/lib/ithw-vendor-rates";

const OUT_DIR = path.join(process.cwd(), "public", "sample-quotes-ithw");

function ensureDir() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

// 1. VENDOR 1: Off-template multi-tab Excel (.xlsx)
async function generateMeridianExcel() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Meridian TechSystems Pvt. Ltd.";

  const cover = wb.addWorksheet("Cover & SLA");
  cover.mergeCells("A1:E1");
  cover.getCell("A1").value = "MERIDIAN TECHSYSTEMS — ENTERPRISE IT HARDWARE QUOTE";
  cover.getCell("A1").font = { bold: true, size: 14 };
  cover.addRow([]);
  cover.addRow(["Vendor Quote Ref", "MTS/BLR/2026/409", "RFx Ref", INITIAL_ITHW_RFX.id]);
  cover.addRow(["Account Lead", "Siddharth Kulkarni (Enterprise Sales)", "Email", "siddharth.k@meridiantech.in"]);
  cover.addRow(["Payment Terms", "Net 45 Days from GRN", "Delivery SLA", "4 Working Days (BLR, BOM, GGN)"]);
  cover.addRow(["Certifications", "OEM Platinum MAF (#OEM-IN-88412), BIS CRS, CPCB EPR (#B-29016/2026), ISO 27001"]);
  cover.addRow(["Important Note", "See Tab 'Logistics & Transit Insurance' for +2.5% insured white-glove delivery surcharge."]);
  cover.columns.forEach((c) => {
    c.width = 30;
  });

  const sheet = wb.addWorksheet("BOM Price Schedule");
  sheet.mergeCells("A1:G1");
  sheet.getCell("A1").value = "COMMERCIAL SCHEDULE — EX-WAREHOUSE RATES (EXCLUDING TRANSIT INSURANCE & GST 18%)";
  sheet.getCell("A1").font = { bold: true, size: 12 };
  sheet.mergeCells("A2:G2");
  sheet.getCell("A2").value = "All prices in INR per single RFx standard unit. Tab 3 logistics surcharge (+2.5%) applies separately.";
  sheet.addRow([]);

  const headerRow = sheet.addRow([
    "Meridian Part Code",
    "Buyer SKU Ref",
    "Hardware Configuration",
    "Billing Unit",
    "Est. Annual Vol",
    "Unit Rate Ex-Works (INR)",
    "Extended Ex-Works Value",
  ]);
  headerRow.font = { bold: true };

  ITHW_LINE_ITEMS.forEach((item, idx) => {
    const rate = ITHW_V1_MERIDIAN_RATES_INR[item.id];
    const rowNum = 5 + idx;
    sheet.addRow([
      `MTS-HW-${201 + idx}`,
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
  sheet.getColumn(3).width = 48;
  sheet.getColumn(4).width = 14;
  sheet.getColumn(5).width = 16;
  sheet.getColumn(6).width = 22;
  sheet.getColumn(7).width = 24;

  const logistics = wb.addWorksheet("Logistics & Transit Insurance");
  logistics.addRow(["Staging Hub", "Destination City", "Insured Freight & Staging (%)", "Transit SLA"]);
  logistics.addRow(["Bengaluru Staging", "Bengaluru (KA)", "2.5%", "2 Working Days"]);
  logistics.addRow(["Bhiwandi Staging", "Mumbai (MH)", "2.5%", "3 Working Days"]);
  logistics.addRow(["Gurugram Hub", "Gurugram (HR)", "2.5%", "4 Working Days"]);
  logistics.addRow(["Note", "Uniform 2.5% insured PAN-India transit & Autopilot hash staging applies on all BOM Price Schedule rates."]);
  logistics.columns.forEach((c) => {
    c.width = 28;
  });

  await wb.xlsx.writeFile(path.join(OUT_DIR, "meridian-ithw-quote.xlsx"));
}

// 2. VENDOR 2: Letterhead PDF with buried rebate & BIOS imaging fee footnotes (.pdf)
async function generateSahyadriPdf(): Promise<void> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 40, size: "A4" });
    const outPath = path.join(OUT_DIR, "sahyadri-ithw-quote.pdf");
    const stream = fs.createWriteStream(outPath);
    doc.pipe(stream);

    doc.fontSize(16).font("Helvetica-Bold").text("SAHYADRI ENTERPRISE IT SOLUTIONS PVT. LTD.", { align: "left" });
    doc.fontSize(9).font("Helvetica").text("Unit 12, SEEPZ++ Tech Park, Andheri East, Mumbai 400096 | GSTIN: 27AABCS9104K1Z8");
    doc.text("Email: enterprise@sahyadri-it.in | Contact: Pranav Kulkarni | Date: 21 Nov 2026 | Ref: SEIT/RFX-088");
    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.6);

    doc.fontSize(10).font("Helvetica-Bold").text(`Subject: Commercial Bid for ${INITIAL_ITHW_RFX.id} (${INITIAL_ITHW_RFX.buyerCompany})`);
    doc.fontSize(8.5).font("Helvetica").text("Quoted in INR per RFx standard UOM. Compliance: OEM Gold MAF, BIS CRS & CPCB E-Waste EPR verified, ISO 27001 staging cage. Net 45 Days. Lead time: 3 days Mumbai, 5 days BLR/GGN.");
    doc.moveDown(0.6);

    const drawHeader = () => {
      const y = doc.y;
      doc.font("Helvetica-Bold").fontSize(8);
      doc.text("SKU", 40, y, { width: 48 });
      doc.text("Hardware Item Description", 92, y, { width: 255 });
      doc.text("UOM", 352, y, { width: 65 });
      doc.text("Qty/Yr", 418, y, { width: 55, align: "right" });
      doc.text("Quoted Rate (INR)*", 478, y, { width: 77, align: "right" });
      doc.moveDown(0.4);
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(0.3);
    };

    drawHeader();

    ITHW_LINE_ITEMS.forEach((item, idx) => {
      if (idx === 19) {
        doc.moveDown(0.3);
        doc.font("Helvetica-Oblique").fontSize(7.5).text("*See Page 2 footnotes for applicable annual volume discounts, BIOS imaging fees & insured freight terms.", 40, doc.y, { width: 515 });
        doc.addPage();
        doc.fontSize(9).font("Helvetica-Bold").text("SAHYADRI ENTERPRISE IT SOLUTIONS — COMMERCIAL SCHEDULE (CONT.)");
        doc.moveDown(0.4);
        drawHeader();
      }
      const rate = ITHW_V2_SAHYADRI_RATES_INR[item.id];
      const y = doc.y;
      doc.font("Helvetica").fontSize(8);
      doc.text(item.id, 40, y, { width: 48 });
      doc.text(item.name, 92, y, { width: 255 });
      doc.text(item.standardUom, 352, y, { width: 65 });
      doc.text(item.annualQty.toLocaleString("en-IN"), 418, y, { width: 55, align: "right" });
      doc.text(`INR ${rate.toLocaleString("en-IN")}`, 478, y, { width: 77, align: "right" });
      doc.moveDown(0.42);
    });

    doc.moveDown(0.6);
    doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);
    doc.font("Helvetica-Bold").fontSize(8.5).text("*COMMERCIAL FOOTNOTES & STAGING CONDITIONS (IMPORTANT):", 40, doc.y, { width: 515 });
    doc.moveDown(0.25);
    doc.font("Helvetica").fontSize(8).text(
      "1. Annual Volume Discount (Rebate): A 4.0% volume discount applies retroactively on Lines 1 through 14 (SKU-01 to SKU-14: Compute, Monitors, Docks & Desk Peripherals) upon annual off-take >= INR 2.0 Crore (Verve schedule qualifies).\n" +
      "2. Zero-Touch BIOS Imaging & Asset Tagging Fee: An additional Rs. 1,850 per unit staging charge applies on compute endpoints SKU-01 through SKU-08 (SKU-01, SKU-02, SKU-03, SKU-04, SKU-05, SKU-06, SKU-07, SKU-08).\n" +
      "3. Insured Transit & Freight: Free local delivery in Mumbai; 1.5% blended insured logistics surcharge across Bengaluru & Gurugram deliveries (applied uniformly as +1.5% freight factor).\n" +
      "4. GST: 18% GST extra as applicable. Rates locked for 12 months subject to +/-3% FX collar.",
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
  const r = ITHW_V3_DECCAN_RATES_INR;
  const children: Paragraph[] = [
    new Paragraph({
      text: "DECCAN INFOTECH & PERIPHERALS PVT. LTD.",
      heading: HeadingLevel.HEADING_1,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: "Commercial & Technical Proposal — Ref: DIP/2026/ITHW-088 | Hyderabad | Contact: Kavitha Nair (kavitha@deccaninfotech.in)",
          italics: true,
        }),
      ],
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "1. Executive Summary & OEM Compliance",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: "Deccan Infotech submits our commercial bid for Verve FinTech & Digital Commerce Pvt. Ltd. We hold valid OEM Authorized Reseller MAF letters, BIS CRS registrations, and CPCB E-Waste EPR compliance for all quoted SKUs (Appendix A). Standard delivery SLA is 5 working days in Bengaluru and Mumbai, and 7 working days in Gurugram. Payment terms: Net 45 days from GRN. All rates quoted below are FOR Destination (insured freight included, 0% extra freight), excluding 18% GST.",
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "2. Section A — Laptops & Engineering Workstations (INR per unit, FOR Destination)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `For corporate laptops and workstations, we quote SKU-01 (14" Enterprise Core Ultra 7) at ₹${r["SKU-01"]!.toLocaleString("en-IN")} per unit, SKU-02 (14" Developer Pro 32GB/1TB) at ₹${r["SKU-02"]!.toLocaleString("en-IN")} per unit, and SKU-03 (16" Mobile CAD/ML Workstation) at ₹${r["SKU-03"]!.toLocaleString("en-IN")} per unit. Standard ops and executive endpoints are priced as: SKU-04 (14" Sales & Ops Laptop — NOTE: quoted with 1-Yr Carry-In Depot Warranty instead of 3-Yr NBD Onsite) at ₹${r["SKU-04"]!.toLocaleString("en-IN")}/unit, SKU-05 (13.3" Executive Ultrabook) at ₹${r["SKU-05"]!.toLocaleString("en-IN")}/unit, SKU-06 (Micro/Tiny Desktop) at ₹${r["SKU-06"]!.toLocaleString("en-IN")}/unit, SKU-07 (Engineering Tower Workstation) at ₹${r["SKU-07"]!.toLocaleString("en-IN")}/unit, and SKU-08 (Rugged Warehouse Tablet) at ₹${r["SKU-08"]!.toLocaleString("en-IN")}/unit.`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "3. Section B — Monitors, Docks & Desk Peripherals (INR per unit, FOR Destination)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `Monitors and docks are quoted as: SKU-09 (27" QHD USB-C Monitor) at ₹${r["SKU-09"]!.toLocaleString("en-IN")}/unit, SKU-10 (24" FHD Monitor) at ₹${r["SKU-10"]!.toLocaleString("en-IN")}/unit, SKU-11 (34" Ultrawide Monitor) at ₹${r["SKU-11"]!.toLocaleString("en-IN")}/unit, and SKU-12 (Thunderbolt 4 Universal Dock) at ₹${r["SKU-12"]!.toLocaleString("en-IN")}/unit. Desk peripherals are offered at: SKU-13 (Wireless Keyboard & Mouse Combo) ₹${r["SKU-13"]!.toLocaleString("en-IN")}/unit, SKU-14 (ANC Wireless Headset) ₹${r["SKU-14"]!.toLocaleString("en-IN")}/unit, SKU-15 (4K Desk Webcam) ₹${r["SKU-15"]!.toLocaleString("en-IN")}/unit, and SKU-16 (65W GaN USB-C Adapter) ₹${r["SKU-16"]!.toLocaleString("en-IN")}/unit.`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "4. Section C — Networking, AV & Memory/SSD Upgrades (Core Strength)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      text: `Through our direct Cisco/Logitech/Kingston distribution desk we offer highly competitive landed rates: SKU-17 (Enterprise Wi-Fi 6E AP) at ₹${r["SKU-17"]!.toLocaleString("en-IN")}/unit, SKU-18 (48-Port PoE+ L3 Switch) at ₹${r["SKU-18"]!.toLocaleString("en-IN")}/unit, SKU-19 (24-Port PoE+ Branch Switch) at ₹${r["SKU-19"]!.toLocaleString("en-IN")}/unit, SKU-20 (All-in-One 4K Video Conference Bar) at ₹${r["SKU-20"]!.toLocaleString("en-IN")}/unit, SKU-21 (65" 4K Commercial Display) at ₹${r["SKU-21"]!.toLocaleString("en-IN")}/unit, and SKU-23 (Cat6A Patch Cord Box of 20) at ₹${r["SKU-23"]!.toLocaleString("en-IN")} per box.`,
    }),
    new Paragraph({
      text: `For upgrades and accessories, we quote SKU-24 (1TB PCIe Gen4 NVMe SSD) at ₹${r["SKU-24"]!.toLocaleString("en-IN")}/unit, SKU-25 (16GB DDR5 SO-DIMM) at ₹${r["SKU-25"]!.toLocaleString("en-IN")}/unit, SKU-26 (1kVA Line-Interactive UPS) at ₹${r["SKU-26"]!.toLocaleString("en-IN")}/unit, SKU-28 (14" Magnetic Privacy Filter) at ₹${r["SKU-28"]!.toLocaleString("en-IN")}/unit, and SKU-29 (3-Yr ADP Uplift Pack) at ₹${r["SKU-29"]!.toLocaleString("en-IN")}/unit.`,
    }),
    new Paragraph({ text: "" }),
    new Paragraph({
      text: "5. Scope Exclusions (27 of 30 Lines Quoted)",
      heading: HeadingLevel.HEADING_2,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: "IMPORTANT EXCLUSION NOTE: Deccan Infotech is NOT quoting SKU-22 (10G SFP+ Fiber Transceiver Pack), SKU-27 (3kVA Rackmount Online UPS), and SKU-30 (Hardware FIDO2 Security Key Pack of 10) due to OEM specialty stocking constraints. Total lines quoted: 27 of 30.",
          bold: true,
        }),
      ],
    }),
  ];

  const doc = new Document({ sections: [{ children }] });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(OUT_DIR, "deccan-infotech-proposal.docx"), buf);
}

// 4. VENDOR 4: Angled phone-camera photo (.jpg) in USD & mismatched UOMs (carton of 10, tray of 20, lot of 50)
async function generateApexGlobalAngledPhoto() {
  const rowsSvg = ITHW_LINE_ITEMS.map((item, idx) => {
    const raw = ITHW_V4_APEXGLOBAL_RAW[item.id];
    const y = 185 + idx * 33;
    const bg = idx % 2 === 0 ? "#faf9f5" : "#f0eee6";
    const escName = item.name.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    return `
      <rect x="44" y="${y - 22}" width="1012" height="31" fill="${bg}" />
      <line x1="44" y1="${y + 9}" x2="1056" y2="${y + 9}" stroke="#cbd5e1" stroke-width="1" />
      <text x="56" y="${y}" font-family="Courier New, monospace" font-size="16" font-weight="bold" fill="#1e293b">${item.id}</text>
      <text x="148" y="${y}" font-family="Arial, sans-serif" font-size="15" fill="#1f2937">${escName}</text>
      <text x="640" y="${y}" font-family="Courier New, monospace" font-size="15" fill="#334155">${raw.uomLabel}</text>
      <text x="1038" y="${y}" font-family="Courier New, monospace" font-size="16" font-weight="bold" fill="#0f172a" text-anchor="end">$${raw.rawUsd.toFixed(2)} USD</text>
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

    <rect x="16" y="16" width="1068" height="1288" rx="4" fill="url(#paperShade)" stroke="#cbd5e1" stroke-width="2" />

    <text x="48" y="64" font-family="Arial, sans-serif" font-size="24" font-weight="bold" fill="#0f172a">APEX GLOBAL HARDWARE DIRECT — EXPORT RATE CARD</text>
    <text x="48" y="90" font-family="Arial, sans-serif" font-size="14" fill="#475569">Singapore Bonded Stock | CIF Chennai/BLR in USD | Lead Time: 16-20 Working Days</text>
    <text x="48" y="112" font-family="Arial, sans-serif" font-size="13.5" font-weight="bold" fill="#991b1b">NOTE: Accessories billed per carton (10 units), per tray (20 units), or per lot (50 units). No India OEM MAF / No BIS CRS.</text>
    <line x1="44" y1="126" x2="1056" y2="126" stroke="#334155" stroke-width="2" />

    <rect x="44" y="134" width="1012" height="30" fill="#1e293b" />
    <text x="56" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">SKU</text>
    <text x="148" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">ITEM DESCRIPTION</text>
    <text x="640" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff">BILLING UOM</text>
    <text x="1038" y="155" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#ffffff" text-anchor="end">RATE (USD)</text>

    ${rowsSvg}

    <line x1="44" y1="1195" x2="1056" y2="1195" stroke="#475569" stroke-width="1.5" />
    <text x="48" y="1225" font-family="Courier New, monospace" font-size="13.5" fill="#334155">VALIDITY: 21 DAYS | TERMS: LC / 50% ADVANCE + 50% BL | WARRANTY: CARRY-IN SINGAPORE DEPOT</text>
    <text x="48" y="1250" font-family="Courier New, monospace" font-size="13.5" fill="#475569">COMPLIANCE: CE/FCC ONLY — NO INDIA OEM MAF LETTER, NO BIS CRS / NO CPCB E-WASTE EPR</text>
    <rect x="815" y="1205" width="225" height="62" rx="6" fill="none" stroke="#1d4ed8" stroke-width="2.5" transform="rotate(-4 925 1236)" />
    <text x="927" y="1232" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#1d4ed8" text-anchor="middle" transform="rotate(-4 925 1236)">APEX GLOBAL DIRECT</text>
    <text x="927" y="1252" font-family="Courier New, monospace" font-size="11.5" fill="#1d4ed8" text-anchor="middle" transform="rotate(-4 925 1236)">SIGNED: R. SUBRAMANIAN</text>

    <rect x="16" y="16" width="1068" height="1288" fill="url(#phoneShadow)" />
  </svg>`;

  const sheetPng = await sharp(Buffer.from(cardSvg)).png().toBuffer();
  const deskBg = await sharp({
    create: {
      width: 1360,
      height: 1580,
      channels: 3,
      background: { r: 158, g: 136, b: 112 },
    },
  })
    .png()
    .toBuffer();

  const rotatedSheet = await sharp(sheetPng)
    .rotate(-6.2, { background: { r: 158, g: 136, b: 112, alpha: 0 } })
    .toBuffer();

  await sharp(deskBg)
    .composite([{ input: rotatedSheet, gravity: "center" }])
    .modulate({ brightness: 0.96, saturation: 0.95 })
    .jpeg({ quality: 86 })
    .toFile(path.join(OUT_DIR, "apex-global-ratecard-angled.jpg"));
}

// 5. VENDOR 5: Terse plain-text email (.txt)
async function generateBharatEmail() {
  const emailText = `From: Manish Bansal <manish.bansal@bharatmicrotech.in>
To: it-procurement@vervefintech.in
Date: Thu, 26 Nov 2026 18:10:00 +0530
Subject: Re: ${INITIAL_ITHW_RFX.id} - Quick commercial quote from Bharat MicroTech

Hi Team,

Sending quick pricing directly over email so we make your Friday cutoff:

- Laptops & Workstations (lines 1 to 6): 4% below your last-year rate
- Tower, Tablet, Monitors & Peripherals (lines 7 to 14): ₹1,200 flat off last year per unit
- Rest of the items (SKU-15 to SKU-30): same as last year rates
- Insured freight & transit handling extra at actuals (~3.5% blended across Mumbai/BLR/GGN)
- Payment terms: Net 15 advance

Compliance note: Our OEM Gold MAF letter is currently under annual renewal (cannot attach valid MAF yet) and CPCB EPR renewal is pending. DOA swaps take 7 working days.

Let us know if you'd like to block Q1 stock.

Regards,
Manish Bansal
Director, Bharat MicroTech Distributors (Nehru Place, New Delhi)
+91-98110-77234
`;
  fs.writeFileSync(path.join(OUT_DIR, "bharat-microtech-email.txt"), emailText, "utf8");
}

async function main() {
  ensureDir();
  console.log("Generating 5 messy IT Hardware vendor quote artifacts in public/sample-quotes-ithw/ ...");
  await generateMeridianExcel();
  await generateSahyadriPdf();
  await generateDeccanDocx();
  await generateApexGlobalAngledPhoto();
  await generateBharatEmail();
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
