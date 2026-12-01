# Rebuild public/downloads/user-manual.pdf from docs/USER_MANUAL.md: python3 scripts/build-manual-pdf.py
import re, subprocess
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, ListFlowable, ListItem, PageBreak
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
f=lambda q: subprocess.check_output(["fc-match","-f","%{file}",q],text=True).strip()
pdfmetrics.registerFont(TTFont("D",f("DejaVu Sans"))); pdfmetrics.registerFont(TTFont("DB",f("DejaVu Sans:bold"))); pdfmetrics.registerFont(TTFont("DM",f("DejaVu Sans Mono")))
from reportlab.pdfbase.pdfmetrics import registerFontFamily
registerFontFamily("D",normal="D",bold="DB",italic="D",boldItalic="DB")
navy=colors.HexColor("#1e3a5f")
ss=getSampleStyleSheet()
body=ParagraphStyle("b",parent=ss["Normal"],fontName="D",fontSize=10,leading=14)
h1=ParagraphStyle("h1",fontName="DB",fontSize=22,leading=28,textColor=navy,spaceAfter=12)
h2=ParagraphStyle("h2",fontName="DB",fontSize=15,leading=20,textColor=navy,spaceBefore=6,spaceAfter=6)
h3=ParagraphStyle("h3",fontName="DB",fontSize=11.5,leading=16,spaceBefore=8,spaceAfter=3)
def inl(t):
    t=t.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
    t=re.sub(r"\*\*(.+?)\*\*",r"<b>\1</b>",t)
    return re.sub(r"`(.+?)`",r'<font name="DM" color="#7a2e0e">\1</font>',t)
out=[];items=[];first=True
def flush():
    global items
    if items: out.append(ListFlowable([ListItem(Paragraph(inl(i),body),leftIndent=12) for i in items],bulletType="bullet",start="•",leftIndent=14)); out.append(Spacer(1,4)); items=[]
for line in open("docs/USER_MANUAL.md",encoding="utf-8").read().split("\n"):
    if line.startswith("- "): items.append(line[2:]); continue
    flush()
    if line.startswith("# "): out.append(Paragraph(inl(line[2:]),h1))
    elif line.startswith("## "):
        if not first: out.append(PageBreak()) if line.startswith("## Part") else None
        first=False; out.append(Paragraph(inl(line[3:]),h2))
    elif line.startswith("### "): out.append(Paragraph(inl(line[4:]),h3))
    elif line.strip(): out.append(Paragraph(inl(line),body)); out.append(Spacer(1,4))
flush()
def foot(c,d):
    c.setFont("D",8); c.setFillColor(colors.grey); c.drawString(0.75*inch,0.5*inch,"End-Panel Sign Studio — User Manual"); c.drawRightString(7.75*inch,0.5*inch,f"Page {d.page}")
SimpleDocTemplate("public/downloads/user-manual.pdf",pagesize=letter,leftMargin=0.75*inch,rightMargin=0.75*inch,topMargin=0.75*inch,bottomMargin=0.8*inch,title="End-Panel Sign Studio — User Manual").build(out,onFirstPage=foot,onLaterPages=foot)
