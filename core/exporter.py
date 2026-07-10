"""
core/exporter.py

Handles generation of formatted Word and Excel documents from query results.
"""

from io import BytesIO
from datetime import datetime
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_word_export(query: dict) -> BytesIO:
    """
    Generate a styled Word document containing the query metadata, 
    original question, RAG answer, and source citations.
    """
    doc = Document()
    
    # Adjust page margins
    for section in doc.sections:
        section.top_margin = Pt(72)
        section.bottom_margin = Pt(72)
        section.left_margin = Pt(72)
        section.right_margin = Pt(72)

    # Style colors
    PRIMARY_COLOR = RGBColor(15, 23, 42)      # Slate 900
    SECONDARY_COLOR = RGBColor(59, 130, 246)  # Blue 500
    BODY_COLOR = RGBColor(51, 65, 85)         # Slate 700
    
    # Header Title
    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_run = title_p.add_run("AI Knowledge Assistant")
    title_run.font.name = "Segoe UI"
    title_run.font.size = Pt(22)
    title_run.font.bold = True
    title_run.font.color.rgb = PRIMARY_COLOR
    
    sub_p = doc.add_paragraph()
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_run = sub_p.add_run("Query & Response Grounded Report")
    sub_run.font.name = "Segoe UI"
    sub_run.font.size = Pt(12)
    sub_run.font.italic = True
    sub_run.font.color.rgb = SECONDARY_COLOR

    doc.add_paragraph().add_run("_" * 55).font.color.rgb = RGBColor(226, 232, 240)

    # Section: Metadata details
    meta_heading = doc.add_heading(level=2)
    meta_heading_run = meta_heading.add_run("1. Session Metadata")
    meta_heading_run.font.name = "Segoe UI"
    meta_heading_run.font.size = Pt(14)
    meta_heading_run.font.color.rgb = PRIMARY_COLOR
    
    meta_p = doc.add_paragraph()
    meta_p.paragraph_format.line_spacing = 1.15
    
    # Add labels and values
    labels = [
        ("Query ID: ", query.get("query_id")),
        ("Generated: ", query.get("timestamp")),
        ("LLM Latency: ", f"{query.get('latency_ms')} ms"),
        ("Top Chunk Match: ", f"{round(query.get('top_chunk_score', 0.0) * 100, 2)}% similarity")
    ]
    for label, val in labels:
        run_lbl = meta_p.add_run(label)
        run_lbl.font.bold = True
        run_lbl.font.size = Pt(10.5)
        run_lbl.font.color.rgb = BODY_COLOR
        
        run_val = meta_p.add_run(f"{val}\n")
        run_val.font.size = Pt(10.5)
        run_val.font.color.rgb = BODY_COLOR

    # Section: User Question
    q_heading = doc.add_heading(level=2)
    q_heading_run = q_heading.add_run("2. User Query")
    q_heading_run.font.name = "Segoe UI"
    q_heading_run.font.size = Pt(14)
    q_heading_run.font.color.rgb = PRIMARY_COLOR

    q_p = doc.add_paragraph()
    q_p.paragraph_format.left_indent = Pt(18)
    q_run = q_p.add_run(f"\"{query.get('question')}\"")
    q_run.font.name = "Segoe UI"
    q_run.font.size = Pt(11)
    q_run.font.bold = True
    q_run.font.color.rgb = SECONDARY_COLOR

    # Section: Answer
    a_heading = doc.add_heading(level=2)
    a_heading_run = a_heading.add_run("3. Grounded Answer")
    a_heading_run.font.name = "Segoe UI"
    a_heading_run.font.size = Pt(14)
    a_heading_run.font.color.rgb = PRIMARY_COLOR

    a_p = doc.add_paragraph()
    a_run = a_p.add_run(query.get("answer"))
    a_run.font.name = "Segoe UI"
    a_run.font.size = Pt(11)
    a_run.font.color.rgb = BODY_COLOR
    a_p.paragraph_format.line_spacing = 1.25

    # Section: Sources & Citations
    c_heading = doc.add_heading(level=2)
    c_heading_run = c_heading.add_run("4. Context Citations")
    c_heading_run.font.name = "Segoe UI"
    c_heading_run.font.size = Pt(14)
    c_heading_run.font.color.rgb = PRIMARY_COLOR
    
    citations_data = query.get("citations", [])
    if not citations_data:
        doc.add_paragraph("No source documents were cited for this response.").runs[0].font.color.rgb = BODY_COLOR
    else:
        # Styled Table
        table = doc.add_table(rows=1, cols=3)
        table.style = 'Light Shading Accent 1'
        hdr_cells = table.rows[0].cells
        hdr_cells[0].text = 'Source File'
        hdr_cells[1].text = 'Chunk ID'
        hdr_cells[2].text = 'Score'
        
        # Table Header styling
        for cell in hdr_cells:
            for p in cell.paragraphs:
                for r in p.runs:
                    r.font.name = "Segoe UI"
                    r.font.bold = True
                    r.font.size = Pt(10)
                    r.font.color.rgb = PRIMARY_COLOR
        
        # Populate data rows
        for citation in citations_data:
            row_cells = table.add_row().cells
            row_cells[0].text = str(citation.get("source", "unknown"))
            row_cells[1].text = str(citation.get("chunk_id", "unknown"))
            row_cells[2].text = f"{round(citation.get('score', 0.0) * 100, 1)}%"
            
            # Apply design consistency to table contents
            for cell in row_cells:
                for p in cell.paragraphs:
                    for r in p.runs:
                        r.font.name = "Segoe UI"
                        r.font.size = Pt(9.5)
                        r.font.color.rgb = BODY_COLOR

    # Save document to memory stream
    file_stream = BytesIO()
    doc.save(file_stream)
    file_stream.seek(0)
    return file_stream

def generate_pdf_export(query: dict) -> BytesIO:
    """
    Generate a styled PDF document containing the query metadata, 
    original question, RAG answer, and source citations.
    """
    buffer = BytesIO()
    
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=54,
        leftMargin=54,
        topMargin=54,
        bottomMargin=54
    )
    
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#0F172A'),
        alignment=1
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#3B82F6'),
        alignment=1
    )
    
    h2_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#0F172A'),
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )
    
    body_style = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#334155'),
        spaceAfter=10
    )
    
    question_style = ParagraphStyle(
        'QuestionCustom',
        parent=styles['Normal'],
        fontName='Helvetica-BoldOblique',
        fontSize=10.5,
        leading=14.5,
        textColor=colors.HexColor('#3B82F6'),
        leftIndent=15,
        spaceAfter=10
    )
    
    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=11,
        textColor=colors.white
    )
    
    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#334155')
    )

    story = []
    
    story.append(Paragraph("AI Knowledge Assistant", title_style))
    story.append(Spacer(1, 4))
    story.append(Paragraph("Query & Response Grounded Report", subtitle_style))
    story.append(Spacer(1, 15))
    
    divider = Table([[""]], colWidths=[504], rowHeights=[1])
    divider.setStyle(TableStyle([
        ('LINEABOVE', (0,0), (-1,-1), 1, colors.HexColor('#E2E8F0')),
        ('TOPPADDING', (0,0), (-1,-1), 0),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(divider)
    story.append(Spacer(1, 15))
    
    story.append(Paragraph("1. Session Metadata", h2_style))
    
    latency = f"{query.get('latency_ms')} ms"
    score = f"{round(query.get('top_chunk_score', 0.0) * 100, 2)}% similarity"
    meta_text = (
        f"<b>Query ID:</b> {query.get('query_id')}<br/>"
        f"<b>Generated:</b> {query.get('timestamp')}<br/>"
        f"<b>LLM Latency:</b> {latency}<br/>"
        f"<b>Top Chunk Match:</b> {score}"
    )
    story.append(Paragraph(meta_text, body_style))
    
    story.append(Paragraph("2. User Query", h2_style))
    story.append(Paragraph(f"\"{query.get('question')}\"", question_style))
    
    story.append(Paragraph("3. Grounded Answer", h2_style))
    # Replace newlines with <br/> to display formatted paragraphs
    formatted_answer = query.get("answer").replace('\n', '<br/>')
    story.append(Paragraph(formatted_answer, body_style))
    
    story.append(Paragraph("4. Context Citations", h2_style))
    citations_data = query.get("citations", [])
    
    if not citations_data:
        story.append(Paragraph("No source documents were cited for this response.", body_style))
    else:
        table_data = [[
            Paragraph("Source File", table_header_style),
            Paragraph("Chunk ID", table_header_style),
            Paragraph("Score", table_header_style)
        ]]
        
        for citation in citations_data:
            pct = f"{round(citation.get('score', 0.0) * 100, 1)}%"
            table_data.append([
                Paragraph(str(citation.get("source", "unknown")), table_cell_style),
                Paragraph(str(citation.get("chunk_id", "unknown")), table_cell_style),
                Paragraph(pct, table_cell_style)
            ])
            
        t = Table(table_data, colWidths=[200, 204, 100])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#3B82F6')),
            ('ALIGN', (0,0), (-1,-1), 'LEFT'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 6),
            ('BOTTOMPADDING', (0,0), (-1,-1), 6),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ]))
        story.append(t)
        
    doc.build(story)
    buffer.seek(0)
    return buffer
