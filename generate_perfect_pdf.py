import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.pdfgen import canvas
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

def draw_bullet(c, x, y, text, font="Helvetica", size=8.5, max_w=340, leading=11):
    c.setFont(font, size)
    c.setFillColor(colors.HexColor('#333333'))
    
    words = text.split(" ")
    lines = []
    curr = ""
    for w in words:
        test = (curr + " " + w).strip()
        if c.stringWidth(test, font, size) <= max_w:
            curr = test
        else:
            lines.append(curr)
            curr = w
    if curr:
        lines.append(curr)
        
    for i, line in enumerate(lines):
        c.drawString(x if i == 0 else x + 10, y - (i * leading), line)
    return y - (len(lines) * leading)

def generate_resume(pdf_path):
    avatar_src = os.path.join("public", "assets", "image.png")
    avatar_circ = os.path.join("public", "assets", "avatar_circle.png")
    has_avatar = create_circular_avatar(avatar_src, avatar_circ)

    # letter size: 612 x 792 pt
    c = canvas.Canvas(pdf_path, pagesize=letter)
    W, H = letter
    sidebar_w = 210

    # ==================== LEFT SIDEBAR BACKGROUND ====================
    # Dark blue background
    c.setFillColor(colors.HexColor('#1350A0'))
    c.rect(0, 0, sidebar_w, H, fill=1, stroke=0)
    
    # Bottom decorative curve
    c.setFillColor(colors.HexColor('#1C5DB5'))
    p = c.beginPath()
    p.moveTo(0, 0)
    p.lineTo(sidebar_w, 0)
    p.curveTo(sidebar_w - 40, 150, sidebar_w - 20, 250, sidebar_w, 350)
    p.lineTo(0, 350)
    p.close()
    c.drawPath(p, fill=1, stroke=0)

    # Decorative top arc background under avatar
    c.setFillColor(colors.HexColor('#1C5DB5'))
    c.circle(sidebar_w / 2, 700, 70, fill=1, stroke=0)

    # Avatar image
    if has_avatar:
        c.drawImage(avatar_circ, (sidebar_w - 95)/2, 650, width=95, height=95, mask='auto')

    # ==================== LEFT SIDEBAR CONTENT ====================
    # Name
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(sidebar_w / 2, 620, "PREMNATH N")

    # Subtitle
    c.setFont("Helvetica-Oblique", 8.5)
    c.setFillColor(colors.HexColor('#DCE8FB'))
    c.drawCentredString(sidebar_w / 2, 606, "Marketing Enthusiast &")
    c.drawCentredString(sidebar_w / 2, 594, "Full-Stack Developer")

    def draw_sidebar_heading(y, title):
        c.setFillColor(colors.HexColor('#F2AC38'))
        c.circle(20, y + 3, 3, fill=1, stroke=0)
        c.setFont("Helvetica-Bold", 10)
        c.setFillColor(colors.HexColor('#F2AC38'))
        c.drawString(28, y, title)
        return y - 16

    # --- CONTACT ---
    curr_y = draw_sidebar_heading(568, "CONTACT")
    c.setFont("Helvetica", 8)
    c.setFillColor(colors.white)
    contacts = [
        "✉  17prem17@gmail.com",
        "📞  +91 94454 19686",
        "📍  Kanchipuram, Tamil Nadu",
        "🔗  linkedin.com/in/premnath-n",
        "🌐  premnaths-portfolio.vercel.app"
    ]
    for item in contacts:
        c.drawString(20, curr_y, item)
        curr_y -= 13

    # --- SKILLS ---
    curr_y = draw_sidebar_heading(curr_y - 6, "SKILLS")
    skills = [("Frontend Dev", 0.90), ("Backend & APIs", 0.82), ("Marketing & SEO", 0.85), ("Leadership", 0.88)]
    for name, pct in skills:
        c.setFont("Helvetica", 8)
        c.setFillColor(colors.white)
        c.drawString(20, curr_y, name)
        curr_y -= 8
        
        # Bar background
        c.setFillColor(colors.HexColor('#1C5DB5'))
        c.roundRect(20, curr_y, 170, 5, 2, fill=1, stroke=0)
        # Bar fill
        c.setFillColor(colors.HexColor('#F2AC38'))
        c.roundRect(20, curr_y, 170 * pct, 5, 2, fill=1, stroke=0)
        curr_y -= 11

    # --- TOOLS & STACK ---
    curr_y = draw_sidebar_heading(curr_y - 6, "TOOLS & STACK")
    tools = [
        ["HTML", "CSS", "JavaScript"],
        ["Node.js", "Express", "SQLite"],
        ["React", "Git"]
    ]
    for row in tools:
        rx = 20
        for t in row:
            tw = c.stringWidth(t, "Helvetica-Bold", 7.5) + 12
            c.setFillColor(colors.white)
            c.roundRect(rx, curr_y - 2, tw, 13, 3, fill=1, stroke=0)
            c.setFillColor(colors.HexColor('#1350A0'))
            c.setFont("Helvetica-Bold", 7.5)
            c.drawString(rx + 6, curr_y + 1, t)
            rx += tw + 4
        curr_y -= 17

    # --- LANGUAGES ---
    curr_y = draw_sidebar_heading(curr_y - 2, "LANGUAGES")
    langs = ["English", "Tamil", "Hindi"]
    lx = 20
    for l in langs:
        lw = c.stringWidth(l, "Helvetica-Bold", 7.5) + 12
        c.setFillColor(colors.HexColor('#1C5DB5'))
        c.roundRect(lx, curr_y - 2, lw, 13, 3, fill=1, stroke=0)
        c.setFillColor(colors.white)
        c.setFont("Helvetica-Bold", 7.5)
        c.drawString(lx + 6, curr_y + 1, l)
        lx += lw + 5
    curr_y -= 22

    # --- FOCUS AREAS ---
    curr_y = draw_sidebar_heading(curr_y, "FOCUS AREAS")
    c.setFont("Helvetica", 8)
    c.setFillColor(colors.white)
    focuses = ["• Digital marketing", "• Full-stack development", "• Brand storytelling"]
    for f in focuses:
        c.drawString(20, curr_y, f)
        curr_y -= 13


    # ==================== RIGHT MAIN CONTENT ====================
    rx = 230
    ry = 745

    # Main Header
    c.setFillColor(colors.HexColor('#1350A0'))
    c.setFont("Helvetica-Bold", 24)
    c.drawString(rx, ry, "PREMNATH N")
    
    ry -= 16
    c.setFillColor(colors.HexColor('#D97724'))
    c.setFont("Helvetica-Bold", 10.5)
    c.drawString(rx, ry, "Third-year ECE Student · SIH 2025 Grand Finale Nominee")
    
    ry -= 8
    c.setStrokeColor(colors.HexColor('#F2AC38'))
    c.setLineWidth(1.5)
    c.line(rx, ry, W - 25, ry)
    ry -= 18

    def draw_main_heading(y, title):
        c.setFillColor(colors.HexColor('#F2AC38'))
        c.circle(rx + 4, y + 3, 3.5, fill=1, stroke=0)
        c.setFont("Helvetica-Bold", 11)
        c.setFillColor(colors.HexColor('#1350A0'))
        c.drawString(rx + 12, y, title)
        return y - 14

    # --- PROFILE ---
    ry = draw_main_heading(ry, "PROFILE")
    profile_text = (
        "Third-year Electronics & Communication Engineering student blending marketing strategy with "
        "full-stack development. SIH 2025 Grand Finale nominee and Team Lead of BIOMETRIX. Experienced "
        "in leading teams, pitching product stories, and building end-to-end platforms — from frontend "
        "interfaces to Node.js / Express / SQLite backends."
    )
    ry = draw_bullet(c, rx, ry, profile_text, max_w=355, size=8.5, leading=11.5) - 10

    # --- EDUCATION ---
    ry = draw_main_heading(ry, "EDUCATION")
    
    # SVCE
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "B.E. Electronics & Communication Engineering")
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawRightString(W - 25, ry, "2024 – 2028")
    ry -= 11
    
    c.setFont("Helvetica", 8)
    c.setFillColor(colors.HexColor('#555555'))
    c.drawString(rx, ry, "Sri Venkateswara College of Engineering (SVCE)")
    c.drawRightString(W - 25, ry, "CGPA 7.990 · Sem 4 GPA 8.130")
    ry -= 16

    # Class XII
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "Higher Secondary (Class XII)")
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawRightString(W - 25, ry, "2024 · 89.5%")
    ry -= 11
    
    c.setFont("Helvetica", 8)
    c.setFillColor(colors.HexColor('#555555'))
    c.drawString(rx, ry, "M.L.M. Mamallan Matriculation Higher Secondary School")
    ry -= 16

    # Class X
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "Secondary (Class X)")
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawRightString(W - 25, ry, "2022 · 88.4%")
    ry -= 11
    
    c.setFont("Helvetica", 8)
    c.setFillColor(colors.HexColor('#555555'))
    c.drawString(rx, ry, "M.L.M. Mamallan Matriculation Higher Secondary School")
    ry -= 18

    # --- PROJECTS ---
    ry = draw_main_heading(ry, "PROJECTS")

    def draw_badge(right_x, y, text):
        tw = c.stringWidth(text, "Helvetica-Bold", 7.5) + 12
        bx = right_x - tw
        c.setFillColor(colors.HexColor('#1350A0'))
        c.roundRect(bx, y - 2, tw, 12, 3, fill=1, stroke=0)
        c.setFillColor(colors.white)
        c.setFont("Helvetica-Bold", 7.5)
        c.drawString(bx + 6, y + 1, text)

    # Project 1
    c.setFont("Helvetica-Bold", 9.5)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "Oilseed Farmers Digital Market Platform")
    draw_badge(W - 25, ry, "SIH 2025")
    ry -= 11
    c.setFont("Helvetica-Bold", 8.5)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawString(rx, ry, "Team Lead · Frontend — Team BIOMETRIX")
    ry -= 11
    ry = draw_bullet(c, rx, ry, "• AI-enabled value chain platform for oilseed farmers' self-reliance.", max_w=355)
    ry = draw_bullet(c, rx, ry, "• Pitched the product story to judges; earned a Grand Finale nomination.", max_w=355) - 8

    # Project 2
    c.setFont("Helvetica-Bold", 9.5)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "Cyber Crime Reporting & Awareness System")
    draw_badge(W - 25, ry, "Awareness")
    ry -= 11
    c.setFont("Helvetica-Bold", 8.5)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawString(rx, ry, "Frontend & Content")
    ry -= 11
    ry = draw_bullet(c, rx, ry, "• Reporting portal doubling as an awareness campaign, with clear messaging and simple flows.", max_w=355) - 8

    # Project 3
    c.setFont("Helvetica-Bold", 9.5)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "Face Recognition Attendance Management System")
    draw_badge(W - 25, ry, "Academic")
    ry -= 11
    c.setFont("Helvetica-Bold", 8.5)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawString(rx, ry, "Team Lead · Frontend")
    ry -= 11
    ry = draw_bullet(c, rx, ry, "• Real-time face recognition automating classroom attendance; contactless check-in flow.", max_w=355) - 8

    # Project 4
    c.setFont("Helvetica-Bold", 9.5)
    c.setFillColor(colors.HexColor('#1350A0'))
    c.drawString(rx, ry, "AltCredAI — Alternative Credit Intelligence")
    draw_badge(W - 25, ry, "Fintech")
    ry -= 11
    c.setFont("Helvetica-Bold", 8.5)
    c.setFillColor(colors.HexColor('#D97724'))
    c.drawString(rx, ry, "Full-Stack & ML")
    ry -= 11
    ry = draw_bullet(c, rx, ry, "• AI credit-scoring via UPI transactions & spending patterns, not CIBIL history.", max_w=355)
    ry = draw_bullet(c, rx, ry, "• FastAPI + XGBoost + SHAP explainability; React/Tailwind/Chart.js frontend.", max_w=355) - 14

    # --- ACHIEVEMENTS ---
    ry = draw_main_heading(ry, "ACHIEVEMENTS")
    achievements = [
        "🏆  SIH 2025 Grand Finale nominee — led Team BIOMETRIX (National level).",
        "🥇  First Prize, SVCE Innovates 2026 — Oilseed price volatility hedging platform.",
        "🥈  Second Prize, Hypothesis Hub 2026 — paper presentation, CIT Chennai.",
        "📄  Published research paper — IRJMETS, Vol. 08, Issue 05 (May 2026)."
    ]
    for ach in achievements:
        c.setFont("Helvetica", 8.5)
        c.setFillColor(colors.HexColor('#222222'))
        c.drawString(rx, ry, ach)
        ry -= 13

    # Bottom footer line
    c.setStrokeColor(colors.HexColor('#F2AC38'))
    c.setLineWidth(1)
    c.line(rx, 22, W - 25, 22)
    
    c.setFont("Helvetica-Oblique", 8)
    c.setFillColor(colors.HexColor('#777777'))
    c.drawString(rx, 12, "Marketing Enthusiast · Full-Stack Developer")

    c.save()
    print("Successfully generated canvas PDF resume at", pdf_path)

if __name__ == "__main__":
    pdf_out = os.path.join("public", "assets", "Premnath_N_Resume.pdf")
    generate_resume(pdf_out)
