"""Optional diagram regeneration; requires Pillow, not required for the app."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from math import atan2, cos, sin, pi

out=Path(__file__).parent
img=Image.new("RGB",(1500,900),"#f5f7fb")
d=ImageDraw.Draw(img)
fonts="/usr/share/fonts/truetype/dejavu/"
def font(n,b=False): return ImageFont.truetype(fonts+("DejaVuSans-Bold.ttf" if b else "DejaVuSans.ttf"),n)
def text(x,y,t,n=23,b=False,c="#17233f",a="la"): d.text((x,y),t,font=font(n,b),fill=c,anchor=a)
def box(rect,fill,stroke="#d5dbe6",radius=19): d.rounded_rectangle(rect,radius,fill=fill,outline=stroke,width=2)
def line(a,b,color="#667792",arrow=True,both=False):
    d.line([a,b],fill=color,width=4)
    def tip(start,end):
        ang=atan2(end[1]-start[1],end[0]-start[0]);l=13
        d.polygon([end,(end[0]-l*cos(ang-pi/6),end[1]-l*sin(ang-pi/6)),(end[0]-l*cos(ang+pi/6),end[1]-l*sin(ang+pi/6))],fill=color)
    if arrow:tip(a,b)
    if both:tip(b,a)
def node(rect,title,subtitle,fill="#fff",stroke="#d5dbe6"):
    box(rect,fill,stroke);x=(rect[0]+rect[2])/2
    text(x,rect[1]+29,title,24,True,a="ma")
    for i,s in enumerate(subtitle):text(x,rect[1]+67+28*i,s,19,c="#52627c",a="ma")
text(55,44,"CloudWise",40,True);text(55,99,"Cloud service model and cost advisor · planned cloud architecture",22,c="#65738b")
box((55,167,361,381),"#eae7ff","#a99af8")
text(208,188,"USER",18,True,"#6052df","ma")
node((74,229,342,353),"Web browser",["Workload inputs","Charts · PDF · guest"],"#fff","#dcd5ff")
box((433,167,1442,552),"#eeecff","#b5aaf7")
text(468,188,"VERCEL HOBBY",18,True,"#6052df");text(1408,188,"PUBLIC CLOUD · PaaS",18,True,"#6052df","ra")
node((467,229,755,381),"Frontend",["Static HTML/CSS/JS","Responsive dashboard"])
node((804,229,1090,381),"REST API",["Node.js functions","Estimate · scenarios","Health · config"])
node((1139,229,1410,381),"Engine",["Decision rules","Cost · auto-scaling","Mixed plan"])
line((342,302),(467,302),both=True);text(405,268,"HTTPS",17,c="#65738b",a="ma")
line((755,302),(804,302),both=True)
line((1090,302),(1139,302),both=True)
text(467,416,"Validated JSON in; calculated results out.",19,c="#52627c")
text(467,450,"Stateless compute;",19,True,c="#52627c")
text(467,480,"No scenario data is persisted in",19,c="#52627c")
text(467,507,"server memory or disk.",19,c="#52627c")
box((433,617,1442,784),"#e6f7f0","#91ccb8")
text(468,637,"SUPABASE FREE",18,True,"#087e64");text(1408,637,"MANAGED POSTGRESQL · PaaS",18,True,"#087e64","ra")
box((665,670,1167,762),"#fff","#a9dac8");text(916,684,"scenarios table",24,True,a="ma");text(916,721,"UUID · owner hash · workload JSON · created time",18,c="#52627c",a="ma")
line((947,381),(947,670),both=True)
# White background labels placed to the right of the connector, not on it.
box((980,421,1381,489),"#fff","#d5dbe6",10);text(1180,432,"HTTPS / PostgREST",18,True,a="ma");text(1180,461,"Server-only credential",17,c="#52627c",a="ma")
box((55,430,361,784),"#fff","#d5dbe6")
text(76,455,"DEVELOPMENT",18,True,"#6052df")
text(76,495,"Local Node server",23,True)
text(76,534,"Uses the same API",18,c="#52627c")
text(76,562,"handlers and engine.",18,c="#52627c")
text(76,611,"Local JSON file",23,True)
text(76,650,"Dev-only persistence.",18,c="#52627c")
text(76,678,"Cloud uses Supabase.",18,c="#52627c")
d.line((55,822,1442,822),fill="#d5dbe6",width=2)
text(55,843,"All ABES prices are fictional. No simulated VM is actually provisioned or billed.",20,c="#52627c")
img.save(out/"architecture.png")
img.save(out/"architecture.pdf","PDF",resolution=150)
