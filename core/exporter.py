"""
core/exporter.py

Handles generation of formatted Word and Excel documents from query results.
"""

from io import BytesIO
from datetime import datetime
from docx import Document
from docx.shared import Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side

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

def generate_excel_export(query: dict) -> BytesIO:
    """
    Generate a styled Excel workbook containing the query metadata, response summary, and citations.
    """
    wb = Workbook()
    
    # Sheet 1: Query Details
    ws1 = wb.active
    ws1.title = "Query Details"
    ws1.views.sheetView[0].showGridLines = True
    
    # Stylings
    font_title = Font(name="Segoe UI", size=16, bold=True, color="0F172A")
    font_header = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
    font_bold = Font(name="Segoe UI", size=10, bold=True, color="334155")
    font_regular = Font(name="Segoe UI", size=10, color="334155")
    
    fill_header = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid") # Blue 500
    fill_zebra = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")  # Slate 50
    
    border_side = Side(border_style="thin", color="E2E8F0")
    cell_border = Border(left=border_side, right=border_side, top=border_side, bottom=border_side)
    
    # Set Title Block
    ws1["A1"] = "RAG Assistant Query Summary"
    ws1["A1"].font = font_title
    ws1.merge_cells("A1:C1")
    ws1.row_dimensions[1].height = 35
    ws1.cell(row=1, column=1).alignment = Alignment(vertical="center")

    # Table Header
    ws1["A3"] = "Metric / Field"
    ws1["B3"] = "Value"
    ws1["A3"].font = font_header
    ws1["A3"].fill = fill_header
    ws1["B3"].font = font_header
    ws1["B3"].fill = fill_header
    ws1.row_dimensions[3].height = 24
    
    details = [
        ("Query ID", query.get("query_id")),
        ("Timestamp", query.get("timestamp")),
        ("Latency (ms)", query.get("latency_ms")),
        ("Question", query.get("question")),
        ("Answer", query.get("answer")),
        ("Citations Count", query.get("citation_count")),
        ("Top Match Score", query.get("top_chunk_score")),
    ]

    row_idx = 4
    for label, val in details:
        cell_lbl = ws1.cell(row=row_idx, column=1, value=label)
        cell_lbl.font = font_bold
        cell_lbl.border = cell_border
        
        cell_val = ws1.cell(row=row_idx, column=2, value=val)
        cell_val.font = font_regular
        cell_val.border = cell_border
        
        # Zebra formatting
        if row_idx % 2 == 0:
            cell_lbl.fill = fill_zebra
            cell_val.fill = fill_zebra
        
        # Alignments
        if label in ["Question", "Answer"]:
            cell_val.alignment = Alignment(wrap_text=True, vertical="top")
        else:
            cell_val.alignment = Alignment(vertical="center")
            
        row_idx += 1
        
        # Add word-wrap to rows
    
    ws1.column_dimensions["A"].width = 20
    ws1.column_dimensions["B"].width = 75

    # Sheet 2: Citations List
    ws2 = wb.create_sheet(title="Citations List")
    ws2.views.sheetView[0].showGridLines = True
    
    ws2["A1"] = "Retrieved Source Chunks"
    ws2["A1"].font = font_title
    ws2.merge_cells("A1:C1")
    ws2.row_dimensions[1].height = 35
    ws2.cell(row=1, column=1).alignment = Alignment(vertical="center")
    
    # Headers
    ws2["A3"] = "Source Document"
    ws2["B3"] = "Chunk ID"
    ws2["C3"] = "Cosine Similarity Score"
    
    for col in ["A", "B", "C"]:
        cell = ws2[f"{col}3"]
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="center", vertical="center")
        
    ws2.row_dimensions[3].height = 24

    citations_list = query.get("citations", [])
    c_row_idx = 4
    for citation in citations_list:
        c1 = ws2.cell(row=c_row_idx, column=1, value=citation.get("source"))
        c2 = ws2.cell(row=c_row_idx, column=2, value=citation.get("chunk_id"))
        c3 = ws2.cell(row=c_row_idx, column=3, value=citation.get("score"))
        
        for c in [c1, c2, c3]:
            c.font = font_regular
            c.border = cell_border
            if c_row_idx % 2 == 0:
                c.fill = fill_zebra
        
        c3.alignment = Alignment(horizontal="right")
        c_row_idx += 1
        
    ws2.column_dimensions["A"].width = 30
    ws2.column_dimensions["B"].width = 30
    ws2.column_dimensions["C"].width = 25

    # Write workbook to memory stream
    file_stream = BytesIO()
    wb.save(file_stream)
    file_stream.seek(0)
    return file_stream
