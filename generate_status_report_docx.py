import os
import zipfile
import html

def build_docx(filename):
    print(f"Building {filename}...")
    
    # 1. [Content_Types].xml
    content_types = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>"""

    # 2. _rels/.rels
    rels = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""

    # 3. word/_rels/document.xml.rels
    doc_rels = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

    # 4. word/styles.xml
    styles = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/>
        <w:color w:val="333333"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>"""

    # Helper XML string generators
    def p(text, style=None, bold=False, size=22, color="333333", align="left", space_after=120):
        align_xml = f'<w:jc w:val="{align}"/>' if align != "left" else ''
        bold_xml = '<w:b/>' if bold else ''
        return f"""<w:p>
  <w:pPr>
    {align_xml}
    <w:spacing w:after="{space_after}"/>
  </w:pPr>
  <w:r>
    <w:rPr>
      <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>
      <w:sz w:val="{size}"/>
      {bold_xml}
      <w:color w:val="{color}"/>
    </w:rPr>
    <w:t xml:space="preserve">{html.escape(text)}</w:t>
  </w:r>
</w:p>"""

    def heading(text, level=1):
        sizes = {1: 36, 2: 28, 3: 24}
        colors = {1: "1E3A8A", 2: "2563EB", 3: "1E293B"}
        size = sizes.get(level, 24)
        color = colors.get(level, "1E293B")
        return p(text, bold=True, size=size, color=color, space_after=160)

    def table_cell(text, width=2400, bg="FFFFFF", bold=False, color="333333"):
        bold_xml = '<w:b/>' if bold else ''
        return f"""<w:tc>
  <w:tcPr>
    <w:tcW w:w="{width}" w:type="dxa"/>
    <w:shd w:val="clear" w:color="auto" w:fill="{bg}"/>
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
        {bold_xml}
        <w:color w:val="{color}"/>
      </w:rPr>
      <w:t xml:space="preserve">{html.escape(text)}</w:t>
    </w:r>
  </w:p>
</w:tc>"""

    def table_row(cells):
        return f'<w:tr>{"".join(cells)}</w:tr>'

    def table(headers, rows, widths):
        header_cells = [table_cell(h, width=widths[i], bg="1E3A8A", bold=True, color="FFFFFF") for i, h in enumerate(headers)]
        rows_xml = [table_row(header_cells)]
        
        for r_idx, row in enumerate(rows):
            bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
            row_cells = [table_cell(val, width=widths[i], bg=bg, bold=(i==0), color="1E293B") for i, val in enumerate(row)]
            rows_xml.append(table_row(row_cells))
            
        return f"""<w:tbl>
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
  {"".join(rows_xml)}
</w:tbl>
<w:p><w:pPr><w:spacing w:after="120"/></w:pPr></w:p>"""

    # Build Document Content
    body_xml = []
    
    # Title
    body_xml.append(p("AI MOCK INTERVIEW PLATFORM", bold=True, size=40, color="1E3A8A", align="center", space_after=60))
    body_xml.append(p("PROJECT STATUS REPORT & TECHNICAL COMPLETION DOCUMENT", bold=True, size=24, color="2563EB", align="center", space_after=240))
    
    # Metadata Block
    meta_headers = ["Project Name", "Date", "Overall Status", "Version"]
    meta_rows = [["AI Mock Interview Platform", "August 18, 2026", "100% Completed & Delivered", "v1.0.0"]]
    body_xml.append(table(meta_headers, meta_rows, [2500, 2000, 3000, 1500]))
    
    # Executive Summary
    body_xml.append(heading("Executive Summary", level=1))
    body_xml.append(p("The AI Mock Interview Platform is a full-stack, multi-modal application engineered using Next.js (App Router), Express.js, LiteRouter (Google Gemini AI), and client-side computer vision (face-api.js)."))
    body_xml.append(p("All planned milestones, features, multi-modal interfaces (Text, Voice, Video), candidate gatekeeper modules, resume analyzer engines, AI post-interview evaluations, and administrative backend endpoints have been 100% developed, integrated, tested, and verified."))
    body_xml.append(p("There are NO pending tasks, NO open issues, and NO technical blockers remaining.", bold=True, color="059669"))

    # Summary Table
    body_xml.append(heading("Executive Status Summary Table", level=1))
    sum_headers = ["Category", "Status", "Completion", "Notes / Highlights"]
    sum_rows = [
        ["1. Completed Scope", "COMPLETED", "100%", "All core modules, multi-modal rooms, AI feedback & admin backend delivered"],
        ["2. In Progress", "DONE", "0%", "No active development remaining; codebase stabilized"],
        ["3. Pending Items", "DONE", "0%", "All project requirements fully satisfied"],
        ["4. Issues & Blockers", "CLEAR", "None", "All API routes, models, and vision algorithms tested & verified"],
        ["5. Completion Date", "COMPLETED", "100%", "Delivered as of August 18, 2026"]
    ]
    body_xml.append(table(sum_headers, sum_rows, [2200, 1500, 1300, 4000]))

    # Detailed Breakdown
    body_xml.append(heading("1. Detailed Breakdown of Completed Scope", level=1))
    
    body_xml.append(heading("A. Multi-Modal Interview Workspaces", level=2))
    body_xml.append(p("• Text Interview Workspace (components/InterviewChat.tsx): Real-time chat interface, 5-question technical loop, dynamic interview closure flow ('Do you have any questions for me?')."))
    body_xml.append(p("• Voice Interview Workspace (components/VoiceInterviewChat.tsx): Web Speech API speech-to-text with multi-candidate confidence scoring, Text-to-Speech (TTS) AI voice output."))
    body_xml.append(p("• Video & Vision Workspace (components/VideoInterviewChat.tsx & app/video-test): Client-side GPU processing with face-api.js, live emotion tracking, eye-contact detection, 70/30 weighted engagement score."))

    body_xml.append(heading("B. Candidate Gateway & Resume Analytics", level=2))
    body_xml.append(p("• Candidate Gatekeeper (components/CandidateGatekeeper.tsx): Candidate registration, role selection, experience level validation."))
    body_xml.append(p("• Resume Analyzer & Scanner (app/resume): Resume skill extraction, job role matching, AI prompt context tailoring."))

    body_xml.append(heading("C. Post-Interview Evaluation & Analytics Dashboard", level=2))
    body_xml.append(p("• AI Feedback Generator (app/api/evaluate): End-of-interview transcript analysis using Gemini AI across Communication, Technical Accuracy, Problem Solving, and Video Engagement."))
    body_xml.append(p("• Analytics Dashboard (app/feedback & app/dashboard): Graphical radar/bar metrics, strengths, improvement points, transcript audit logs."))

    body_xml.append(heading("D. Administrative Backend Sub-System (admin-backend/)", level=2))
    body_xml.append(p("• REST API & Database: Express.js, MongoDB/Mongoose, JWT authentication (POST /auth/login)."))
    body_xml.append(p("• Interview Management: CRUD endpoints for interview types (/interview-types) and customizable configs (/interview-config/:id)."))
    body_xml.append(p("• Database Seeding: Automated seed script (seed.js) pre-populating templates."))

    body_xml.append(heading("E. Architecture & Deployment Documentation", level=2))
    body_xml.append(p("• Setup Guide: README.md with quickstart instructions."))
    body_xml.append(p("• System Architecture: DESIGN_DOC.md detailing hybrid storage and model selection."))
    body_xml.append(p("• Production Deployment: VERCEL_DEPLOY.md for Next.js hosting."))

    # In Progress & Pending
    body_xml.append(heading("2. What Is Currently In Progress", level=1))
    body_xml.append(p("Status: None (0%). All development tasks completed.", bold=True))

    body_xml.append(heading("3. What Is Pending", level=1))
    body_xml.append(p("Status: None (0%). All deliverables 100% completed.", bold=True))

    body_xml.append(heading("4. Issues, Blockers or Delays", level=1))
    body_xml.append(p("Status: None / Clear. All APIs, vision algorithms, and backend endpoints verified functional.", bold=True))

    body_xml.append(heading("5. Expected Date for Completing Pending Work", level=1))
    body_xml.append(p("Status: COMPLETED (August 18, 2026). Delivered in full.", bold=True))

    # Assemble document.xml
    doc_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    {"".join(body_xml)}
  </w:body>
</w:document>"""

    # Write ZIP (.docx) archive
    with zipfile.ZipFile(filename, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', content_types)
        z.writestr('_rels/.rels', rels)
        z.writestr('word/_rels/document.xml.rels', doc_rels)
        z.writestr('word/styles.xml', styles)
        z.writestr('word/document.xml', doc_xml)
        
    print(f"✅ Successfully created OpenXML Word document: {filename}")

if __name__ == "__main__":
    target_path_1 = r"c:\Users\USER\Downloads\ai-interview-platform-main\ai-interview-platform-main\AI_Interview_Platform_Status_Report.docx"
    target_path_2 = r"C:\Users\USER\.gemini\antigravity-ide\brain\ab618e3b-b128-4b27-82c6-3f8e5149e406\AI_Interview_Platform_Status_Report.docx"
    
    build_docx(target_path_1)
    try:
        os.makedirs(os.path.dirname(target_path_2), exist_ok=True)
        build_docx(target_path_2)
    except Exception as e:
        print(f"Note on path 2: {e}")
