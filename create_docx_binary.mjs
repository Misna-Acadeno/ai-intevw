import fs from 'fs';
import zlib from 'zlib';
import path from 'path';

// Helper for CRC32
function crc32(buf) {
  let crc = ~0;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (~crc) >>> 0;
}

// Simple ZIP Builder
function createZip(files) {
  const localHeaders = [];
  const centralDirs = [];
  let offset = 0;

  for (const file of files) {
    const filenameBuf = Buffer.from(file.name, 'utf-8');
    const uncompressed = Buffer.from(file.content, 'utf-8');
    const compressed = zlib.deflateRawSync(uncompressed);
    const crc = crc32(uncompressed);

    // Local file header (30 bytes + name + payload)
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); // signature
    header.writeUInt16LE(20, 4); // ver
    header.writeUInt16LE(0, 6); // flags
    header.writeUInt16LE(8, 8); // compression = deflate
    header.writeUInt16LE(0, 10); // mod time
    header.writeUInt16LE(0, 12); // mod date
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(uncompressed.length, 22);
    header.writeUInt16LE(filenameBuf.length, 26);
    header.writeUInt16LE(0, 28);

    const localRecord = Buffer.concat([header, filenameBuf, compressed]);
    localHeaders.push(localRecord);

    // Central Directory header (46 bytes + name)
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0); // signature
    cd.writeUInt16LE(20, 4); // ver made by
    cd.writeUInt16LE(20, 6); // ver needed
    cd.writeUInt16LE(0, 8); // flags
    cd.writeUInt16LE(8, 10); // compression
    cd.writeUInt16LE(0, 12); // mod time
    cd.writeUInt16LE(0, 14); // mod date
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(compressed.length, 20);
    cd.writeUInt32LE(uncompressed.length, 24);
    cd.writeUInt16LE(filenameBuf.length, 28);
    cd.writeUInt16LE(0, 30); // extra len
    cd.writeUInt16LE(0, 32); // comment len
    cd.writeUInt16LE(0, 34); // disk start
    cd.writeUInt16LE(0, 36); // int attr
    cd.writeUInt32LE(0, 38); // ext attr
    cd.writeUInt32LE(offset, 42); // local header offset

    const cdRecord = Buffer.concat([cd, filenameBuf]);
    centralDirs.push(cdRecord);

    offset += localRecord.length;
  }

  const cdBuffer = Buffer.concat(centralDirs);
  const cdOffset = offset;
  const cdSize = cdBuffer.length;

  // End of Central Directory (22 bytes)
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // signature
  eocd.writeUInt16LE(0, 4); // disk num
  eocd.writeUInt16LE(0, 6); // cd disk num
  eocd.writeUInt16LE(files.length, 8); // cd entries on disk
  eocd.writeUInt16LE(files.length, 10); // total cd entries
  eocd.writeUInt32LE(cdSize, 12); // cd size
  eocd.writeUInt32LE(cdOffset, 16); // cd offset
  eocd.writeUInt16LE(0, 20); // comment len

  return Buffer.concat([...localHeaders, cdBuffer, eocd]);
}

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
        <w:sz w:val="22"/>
        <w:color w:val="333333"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>`;

function p(text, bold=false, size=22, color="333333", align="left", spaceAfter=120) {
  const alignXml = align !== "left" ? `<w:jc w:val="${align}"/>` : '';
  const boldXml = bold ? '<w:b/>' : '';
  return `<w:p>
  <w:pPr>
    ${alignXml}
    <w:spacing w:after="${spaceAfter}"/>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
      <w:sz w:val="${size}"/>
      ${boldXml}
      <w:color w:val="${color}"/>
    </w:rPr>
    <w:t xml:space="preserve">${escapeXml(text)}</w:t>
  </w:r>
</w:p>`;
}

function heading(text, level=1) {
  const sizes = {1: 36, 2: 28, 3: 24};
  const colors = {1: "1E3A8A", 2: "2563EB", 3: "1E293B"};
  return p(text, true, sizes[level]||24, colors[level]||"1E293B", "left", 160);
}

function tableCell(text, width=2400, bg="FFFFFF", bold=false, color="333333") {
  const boldXml = bold ? '<w:b/>' : '';
  return `<w:tc>
  <w:tcPr>
    <w:tcW w:w="${width}" w:type="dxa"/>
    <w:shd w:val="clear" w:color="auto" w:fill="${bg}"/>
    <w:tcMar>
      <w:top w:w="120" w:type="dxa"/>
      <w:left w:w="160" w:type="dxa"/>
      <w:bottom w:w="120" w:type="dxa"/>
      <w:right w:w="160" w:type="dxa"/>
    </w:tcMar>
  </w:tcPr>
  <w:p>
    <w:pPr><w:spacing w:after="0"/></w:pPr>
    <w:r>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
        <w:sz w:val="20"/>
        ${boldXml}
        <w:color w:val="${color}"/>
      </w:rPr>
      <w:t xml:space="preserve">${escapeXml(text)}</w:t>
    </w:r>
  </w:p>
</w:tc>`;
}

function table(headers, rows, widths) {
  const headerCells = headers.map((h, i) => tableCell(h, widths[i], "1E3A8A", true, "FFFFFF"));
  const rowsXml = [`<w:tr>${headerCells.join('')}</w:tr>`];
  
  rows.forEach((row, rIdx) => {
    const bg = rIdx % 2 === 1 ? "F8FAFC" : "FFFFFF";
    const cells = row.map((val, i) => tableCell(val, widths[i], bg, i===0, "1E293B"));
    rowsXml.push(`<w:tr>${cells.join('')}</w:tr>`);
  });

  return `<w:tbl>
  <w:tblPr>
    <w:tblW w:w="0" w:type="auto"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:left w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:right w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>
    </w:tblBorders>
  </w:tblPr>
  ${rowsXml.join('')}
</w:tbl>
<w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>`;
}

const bodyXml = [
  p("AI MOCK INTERVIEW PLATFORM", true, 40, "1E3A8A", "center", 60),
  p("PROJECT STATUS REPORT & TECHNICAL COMPLETION DOCUMENT", true, 24, "2563EB", "center", 240),
  table(["Project Name", "Date", "Overall Status", "Version"], [["AI Mock Interview Platform", "August 18, 2026", "100% Completed & Delivered", "v1.0.0"]], [2500, 2000, 3000, 1500]),
  heading("Executive Summary", 1),
  p("The AI Mock Interview Platform is a full-stack, multi-modal application engineered using Next.js (App Router), Express.js, LiteRouter (Google Gemini AI), and client-side computer vision (face-api.js)."),
  p("All planned milestones, features, multi-modal interfaces (Text, Voice, Video), candidate gatekeeper modules, resume analyzer engines, AI post-interview evaluations, and administrative backend endpoints have been 100% developed, integrated, tested, and verified."),
  p("There are NO pending tasks, NO open issues, and NO technical blockers remaining.", true, 22, "059669"),
  heading("Executive Status Summary Table", 1),
  table(["Category", "Status", "Completion", "Notes / Highlights"], [
    ["1. Completed Scope", "COMPLETED", "100%", "All core modules, multi-modal rooms, AI feedback & admin backend delivered"],
    ["2. In Progress", "DONE", "0%", "No active development remaining; codebase stabilized"],
    ["3. Pending Items", "DONE", "0%", "All project requirements fully satisfied"],
    ["4. Issues & Blockers", "CLEAR", "None", "All API routes, models, and vision algorithms tested & verified"],
    ["5. Completion Date", "COMPLETED", "100%", "Delivered as of August 18, 2026"]
  ], [2200, 1500, 1300, 4000]),
  heading("1. Detailed Breakdown of Completed Scope", 1),
  heading("A. Multi-Modal Interview Workspaces", 2),
  p("• Text Interview Workspace (components/InterviewChat.tsx): Real-time chat interface, 5-question technical loop, dynamic interview closure flow ('Do you have any questions for me?')."),
  p("• Voice Interview Workspace (components/VoiceInterviewChat.tsx): Web Speech API speech-to-text with multi-candidate confidence scoring, Text-to-Speech (TTS) AI voice output."),
  p("• Video & Vision Workspace (components/VideoInterviewChat.tsx & app/video-test): Client-side GPU processing with face-api.js, live emotion tracking, eye-contact detection, 70/30 weighted engagement score."),
  heading("B. Candidate Gateway & Resume Analytics", 2),
  p("• Candidate Gatekeeper (components/CandidateGatekeeper.tsx): Candidate registration, role selection, experience level validation."),
  p("• Resume Analyzer & Scanner (app/resume): Resume skill extraction, job role matching, AI prompt context tailoring."),
  heading("C. Post-Interview Evaluation & Analytics Dashboard", 2),
  p("• AI Feedback Generator (app/api/evaluate): End-of-interview transcript analysis using Gemini AI across Communication, Technical Accuracy, Problem Solving, and Video Engagement."),
  p("• Analytics Dashboard (app/feedback & app/dashboard): Graphical radar/bar metrics, strengths, improvement points, transcript audit logs."),
  heading("D. Administrative Backend Sub-System (admin-backend/)", 2),
  p("• REST API & Database: Express.js, MongoDB/Mongoose, JWT authentication (POST /auth/login)."),
  p("• Interview Management: CRUD endpoints for interview types (/interview-types) and customizable configs (/interview-config/:id)."),
  p("• Database Seeding: Automated seed script (seed.js) pre-populating templates."),
  heading("E. Architecture & Deployment Documentation", 2),
  p("• Setup Guide: README.md with quickstart instructions."),
  p("• System Architecture: DESIGN_DOC.md detailing hybrid storage and model selection."),
  p("• Production Deployment: VERCEL_DEPLOY.md for Next.js hosting."),
  heading("2. What Is Currently In Progress", 1),
  p("Status: None (0%). All development tasks completed.", true),
  heading("3. What Is Pending", 1),
  p("Status: None (0%). All deliverables 100% completed.", true),
  heading("4. Issues, Blockers or Delays", 1),
  p("Status: None / Clear. All APIs, vision algorithms, and backend endpoints verified functional.", true),
  heading("5. Expected Date for Completing Pending Work", 1),
  p("Status: COMPLETED (August 18, 2026). Delivered in full.", true)
];

const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml.join('')}
  </w:body>
</w:document>`;

const files = [
  { name: '[Content_Types].xml', content: contentTypes },
  { name: '_rels/.rels', content: rels },
  { name: 'word/_rels/document.xml.rels', content: docRels },
  { name: 'word/styles.xml', content: styles },
  { name: 'word/document.xml', content: docXml }
];

const zipBuffer = createZip(files);

const targetPaths = [
  path.resolve('c:/Users/USER/Downloads/ai-interview-platform-main/ai-interview-platform-main/AI_Interview_Platform_Status_Report.docx'),
  path.resolve('C:/Users/USER/.gemini/antigravity-ide/brain/ab618e3b-b128-4b27-82c6-3f8e5149e406/AI_Interview_Platform_Status_Report.docx')
];

for (const targetPath of targetPaths) {
  try {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, zipBuffer);
    console.log(`✅ Created OpenXML .docx at: ${targetPath}`);
  } catch (err) {
    console.error(`Error writing to ${targetPath}:`, err.message);
  }
}
