import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from PIL import Image as PILImage, ImageDraw

def create_circular_avatar(input_path, output_path, size=(250, 250)):
    try:
        im = PILImage.open(input_path).convert("RGBA")
        im = im.resize(size, PILImage.Resampling.LANCZOS)
        
        mask = PILImage.new('L', size, 0)
        draw = ImageDraw.Draw(mask)
        draw.ellipse((0, 0) + size, fill=255)
        
        output = PILImage.new('RGBA', size, (0, 0, 0, 0))
        output.paste(im, (0, 0), mask)
        output.save(output_path, format="PNG")
        return True
    except Exception as e:
        print("Avatar creation error:", e)
        return False

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations()
            super().showPage()
        super().save()

    def draw_page_decorations(self):
        # Draw background sidebar on left
        self.saveState()
        w, h = letter
        sidebar_w = 210
        
        # Left background (Dark Blue)
        self.setFillColor(colors.HexColor('#114B9E'))
        self.rect(0, 0, sidebar_w, h, fill=1, stroke=0)
        
        # Decorative lighter blue curve/accent in sidebar background
        self.setFillColor(colors.HexColor('#1E5FBF'))
        path = self.beginPath()
        path.moveTo(0, 0)
        path.lineTo(sidebar_w, 0)
        path.curveTo(sidebar_w - 40, 150, sidebar_w - 20, 250, sidebar_w, 350)
        path.lineTo(0, 350)
        path.close()
        self.drawPath(path, fill=1, stroke=0)
        
        # Bottom accent line under main column
        self.setStrokeColor(colors.HexColor('#F2AC38'))
        self.setLineWidth(1.5)
        self.line(sidebar_w + 20, 25, w - 20, 25)
        
        # Footer text
        self.setFont("Helvetica-Oblique", 8)
        self.setFillColor(colors.HexColor('#666666'))
        self.drawString(sidebar_w + 20, 14, "Marketing Enthusiast · Full-Stack Developer")
        
        self.restoreState()

def build_pdf(filename):
    avatar_src = os.path.join("public", "assets", "image.png")
    avatar_circ = os.path.join("public", "assets", "avatar_circle.png")
    has_avatar = create_circular_avatar(avatar_src, avatar_circ)
    
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=0,
        rightMargin=0,
        topMargin=0,
        bottomMargin=0
    )
    
    styles = getSampleStyleSheet()
    
    # Styles for Left Sidebar
    sidebar_title = ParagraphStyle(
        'SidebarTitle',
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=21,
        textColor=colors.white,
        alignment=TA_CENTER
    )
    sidebar_sub = ParagraphStyle(
        'SidebarSub',
        fontName='Helvetica-Oblique',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#DCE8FB'),
        alignment=TA_CENTER
    )
    sidebar_head = ParagraphStyle(
        'SidebarHead',
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#F2AC38'),
        spaceBefore=12,
        spaceAfter=4
    )
    sidebar_text = ParagraphStyle(
        'SidebarText',
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.white
    )
    sidebar_chip = ParagraphStyle(
        'SidebarChip',
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9,
        textColor=colors.HexColor('#114B9E'),
        alignment=TA_CENTER
    )
    
    # Styles for Main Right Content
    main_name = ParagraphStyle(
        'MainName',
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=26,
        textColor=colors.HexColor('#114B9E'),
        spaceAfter=2
    )
    main_title = ParagraphStyle(
        'MainTitle',
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=13,
        textColor=colors.HexColor('#D97724'),
        spaceAfter=10
    )
    section_head = ParagraphStyle(
        'SectionHead',
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=14,
        textColor=colors.HexColor('#114B9E'),
        spaceBefore=8,
        spaceAfter=4
    )
    body_style = ParagraphStyle(
        'BodyStyle',
        fontName='Helvetica',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.HexColor('#222222')
    )
    proj_title = ParagraphStyle(
        'ProjTitle',
        fontName='Helvetica-Bold',
        fontSize=9.5,
        leading=12,
        textColor=colors.HexColor('#114B9E')
    )
    proj_badge = ParagraphStyle(
        'ProjBadge',
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9,
        textColor=colors.white,
        alignment=TA_CENTER
    )
    proj_sub = ParagraphStyle(
        'ProjSub',
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor('#D97724')
    )
    bullet_style = ParagraphStyle(
        'BulletStyle',
        fontName='Helvetica',
        fontSize=8.2,
        leading=10.5,
        textColor=colors.HexColor('#333333'),
        leftIndent=8
    )

    # ------------------- Build Left Column Flowables -------------------
    left_flow = []
    left_flow.append(Spacer(1, 20))
    if has_avatar:
        left_flow.append(Image(avatar_circ, width=100, height=100))
        left_flow.append(Spacer(1, 10))
    
    left_flow.append(Paragraph("PREMNATH N", sidebar_title))
    left_flow.append(Spacer(1, 4))
    left_flow.append(Paragraph("Marketing Enthusiast &<br/>Full-Stack Developer", sidebar_sub))
    left_flow.append(Spacer(1, 10))
    
    # Contact
    left_flow.append(Paragraph("CONTACT", sidebar_head))
    left_flow.append(Paragraph("✉ 17prem17@gmail.com", sidebar_text))
    left_flow.append(Paragraph("📞 +91 94454 19686", sidebar_text))
    left_flow.append(Paragraph("📍 Kanchipuram, Tamil Nadu", sidebar_text))
    left_flow.append(Paragraph("🔗 linkedin.com/in/premnath-n", sidebar_text))
    left_flow.append(Paragraph("🌐 premnaths-portfolio.vercel.app", sidebar_text))
    
    # Skills Progress Bars
    left_flow.append(Paragraph("SKILLS", sidebar_head))
    skills = [("Frontend Dev", 0.9), ("Backend & APIs", 0.82), ("Marketing & SEO", 0.85), ("Leadership", 0.88)]
    for s_name, pct in skills:
        left_flow.append(Paragraph(s_name, sidebar_text))
        bar_w = 170
        fill_w = bar_w * pct
        # Create small table representing progress bar
        bar_table = Table([['', '']], colWidths=[fill_w, bar_w - fill_w], rowHeights=[4])
        bar_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (0,0), colors.HexColor('#F2AC38')),
            ('BACKGROUND', (1,0), (1,0), colors.HexColor('#1E5FBF')),
            ('TOPPADDING', (0,0), (-1,-1), 0),
            ('BOTTOMPADDING', (0,0), (-1,-1), 0),
            ('LEFTPADDING', (0,0), (-1,-1), 0),
            ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ]))
        left_flow.append(bar_table)
        left_flow.append(Spacer(1, 4))
        
    # Tools & Stack Badges
    left_flow.append(Paragraph("TOOLS & STACK", sidebar_head))
    tools = ["HTML", "CSS", "JavaScript", "Node.js", "Express", "SQLite", "React", "Git"]
    # Group tools into 3 per row
    tool_rows = []
    row = []
    for t in tools:
        p = Paragraph(t, sidebar_chip)
        t_cell = Table([[p]], colWidths=[52], rowHeights=[14])
        t_cell.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.white),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('TOPPADDING', (0,0), (-1,-1), 2),
            ('BOTTOMPADDING', (0,0), (-1,-1), 2),
            ('LEFTPADDING', (0,0), (-1,-1), 2),
            ('RIGHTPADDING', (0,0), (-1,-1), 2),
            ('ROUNDEDCORNERS', [3,3,3,3])
        ]))
        row.append(t_cell)
        if len(row) == 3:
            tool_rows.append(row)
            row = []
    if row:
        tool_rows.append(row)
    
    t_grid = Table(tool_rows, hAlign='LEFT')
    t_grid.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))
    left_flow.append(t_grid)
    
    # Languages
    left_flow.append(Paragraph("LANGUAGES", sidebar_head))
    lang_row = []
    for l in ["English", "Tamil", "Hindi"]:
        p = Paragraph(l, sidebar_chip)
        l_cell = Table([[p]], colWidths=[52], rowHeights=[14])
        l_cell.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#1E5FBF')),
            ('TEXTCOLOR', (0,0), (-1,-1), colors.white),
            ('TOPPADDING', (0,0), (-1,-1), 2),
            ('BOTTOMPADDING', (0,0), (-1,-1), 2),
            ('LEFTPADDING', (0,0), (-1,-1), 2),
            ('RIGHTPADDING', (0,0), (-1,-1), 2),
        ]))
        lang_row.append(l_cell)
    l_grid = Table([lang_row], hAlign='LEFT')
    l_grid.setStyle(TableStyle([('RIGHTPADDING', (0,0), (-1,-1), 4)]))
    left_flow.append(l_grid)
    
    # Focus Areas
    left_flow.append(Paragraph("FOCUS AREAS", sidebar_head))
    left_flow.append(Paragraph("• Digital marketing", sidebar_text))
    left_flow.append(Paragraph("• Full-stack development", sidebar_text))
    left_flow.append(Paragraph("• Brand storytelling", sidebar_text))

    # ------------------- Build Right Column Flowables -------------------
    right_flow = []
    right_flow.append(Spacer(1, 18))
    right_flow.append(Paragraph("PREMNATH N", main_name))
    right_flow.append(Paragraph("Third-year ECE Student · SIH 2025 Grand Finale Nominee", main_title))
    
    # Gold separator line
    sep = Table([['']], colWidths=[360], rowHeights=[2])
    sep.setStyle(TableStyle([('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F2AC38'))]))
    right_flow.append(sep)
    right_flow.append(Spacer(1, 6))
    
    # Profile
    right_flow.append(Paragraph("🟡 PROFILE", section_head))
    right_flow.append(Paragraph(
        "Third-year Electronics & Communication Engineering student blending marketing strategy with full-stack development. "
        "SIH 2025 Grand Finale nominee and Team Lead of BIOMETRIX. Experienced in leading teams, pitching product stories, "
        "and building end-to-end platforms — from frontend interfaces to Node.js / Express / SQLite backends.",
        body_style
    ))
    
    # Education
    right_flow.append(Paragraph("🟡 EDUCATION", section_head))
    edu_data = [
        [
            Paragraph("<b>B.E. Electronics & Communication Engineering</b><br/><font color='#666666'>Sri Venkateswara College of Engineering (SVCE)</font>", body_style),
            Paragraph("<font color='#D97724'><b>2024 – 2028</b></font><br/><font color='#666666'>CGPA 7.990 · Sem 4 GPA 8.130</font>", ParagraphStyle('R', parent=body_style, alignment=TA_RIGHT))
        ],
        [
            Paragraph("<b>Higher Secondary (Class XII)</b><br/><font color='#666666'>M.L.M. Mamallan Matriculation Higher Secondary School</font>", body_style),
            Paragraph("<font color='#D97724'><b>2024 · 89.5%</b></font>", ParagraphStyle('R', parent=body_style, alignment=TA_RIGHT))
        ],
        [
            Paragraph("<b>Secondary (Class X)</b><br/><font color='#666666'>M.L.M. Mamallan Matriculation Higher Secondary School</font>", body_style),
            Paragraph("<font color='#D97724'><b>2022 · 88.4%</b></font>", ParagraphStyle('R', parent=body_style, alignment=TA_RIGHT))
        ]
    ]
    edu_table = Table(edu_data, colWidths=[250, 110])
    edu_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    right_flow.append(edu_table)
    
    # Projects
    right_flow.append(Paragraph("🟡 PROJECTS", section_head))
    
    def make_badge(text, bg_color):
        p = Paragraph(text, proj_badge)
        b = Table([[p]], colWidths=[64], rowHeights=[13])
        b.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor(bg_color)),
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
            ('TOPPADDING', (0,0), (-1,-1), 1),
            ('BOTTOMPADDING', (0,0), (-1,-1), 1),
            ('LEFTPADDING', (0,0), (-1,-1), 2),
            ('RIGHTPADDING', (0,0), (-1,-1), 2),
        ]))
        return b

    # Project 1
    p1_head = Table([[Paragraph("Oilseed Farmers Digital Market Platform", proj_title), make_badge("SIH 2025", "#114B9E")]], colWidths=[290, 70])
    p1_head.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'MIDDLE'), ('LEFTPADDING', (0,0), (-1,-1), 0)]))
    right_flow.append(p1_head)
    right_flow.append(Paragraph("Team Lead · Frontend — Team BIOMETRIX", proj_sub))
    right_flow.append(Paragraph("• AI-enabled value chain platform for oilseed farmers' self-reliance.", bullet_style))
    right_flow.append(Paragraph("• Pitched the product story to judges; earned a Grand Finale nomination.", bullet_style))
    right_flow.append(Spacer(1, 4))
    
    # Project 2
    p2_head = Table([[Paragraph("Cyber Crime Reporting & Awareness System", proj_title), make_badge("Awareness", "#114B9E")]], colWidths=[290, 70])
    p2_head.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'MIDDLE'), ('LEFTPADDING', (0,0), (-1,-1), 0)]))
    right_flow.append(p2_head)
    right_flow.append(Paragraph("Frontend & Content", proj_sub))
    right_flow.append(Paragraph("• Reporting portal doubling as an awareness campaign, with clear messaging and simple flows.", bullet_style))
    right_flow.append(Spacer(1, 4))
    
    # Project 3
    p3_head = Table([[Paragraph("Face Recognition Attendance Management System", proj_title), make_badge("Academic", "#114B9E")]], colWidths=[290, 70])
    p3_head.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'MIDDLE'), ('LEFTPADDING', (0,0), (-1,-1), 0)]))
    right_flow.append(p3_head)
    right_flow.append(Paragraph("Team Lead · Frontend", proj_sub))
    right_flow.append(Paragraph("• Real-time face recognition automating classroom attendance; contactless check-in flow.", bullet_style))
    right_flow.append(Spacer(1, 4))
    
    # Project 4
    p4_head = Table([[Paragraph("AltCredAI — Alternative Credit Intelligence", proj_title), make_badge("Fintech", "#114B9E")]], colWidths=[290, 70])
    p4_head.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'MIDDLE'), ('LEFTPADDING', (0,0), (-1,-1), 0)]))
    right_flow.append(p4_head)
    right_flow.append(Paragraph("Full-Stack & ML", proj_sub))
    right_flow.append(Paragraph("• AI credit-scoring via UPI transactions & spending patterns, not CIBIL history.", bullet_style))
    right_flow.append(Paragraph("• FastAPI + XGBoost + SHAP explainability; React/Tailwind/Chart.js frontend.", bullet_style))
    right_flow.append(Spacer(1, 6))

    # Achievements
    right_flow.append(Paragraph("🟡 ACHIEVEMENTS", section_head))
    ach_items = [
        "🏆 <b>SIH 2025 Grand Finale nominee</b> — led Team BIOMETRIX (National level).",
        "🥇 <b>First Prize, SVCE Innovates 2026</b> — Oilseed price volatility hedging platform.",
        "🥈 <b>Second Prize, Hypothesis Hub 2026</b> — paper presentation, CIT Chennai.",
        "📄 <b>Published research paper</b> — IRJMETS, Vol. 08, Issue 05 (May 2026)."
    ]
    for ach in ach_items:
        right_flow.append(Paragraph(ach, body_style))
        right_flow.append(Spacer(1, 3))

    # Combine Left & Right columns into main Page Table
    left_table = Table([[item] for item in left_flow], colWidths=[190])
    left_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    
    right_table = Table([[item] for item in right_flow], colWidths=[365])
    right_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    
    page_table = Table([[left_table, right_table]], colWidths=[205, 380])
    page_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('TOPPADDING', (0,0), (-1,-1), 0),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    
    doc.build([page_table], canvasmaker=NumberedCanvas)
    print("Successfully built PDF resume at", filename)

if __name__ == "__main__":
    build_pdf(os.path.join("public", "assets", "Premnath_N_Resume.pdf"))
