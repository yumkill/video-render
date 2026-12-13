#!/usr/bin/env python3
"""Komposit still storyboard: dunia Three.js + Bimo bean-head (Pillow) + caption.
Pola contoh Pisa. Ink dunia tidak menyentuh karakter (karakter di atas dunia)."""
import math, os, textwrap
from PIL import Image, ImageDraw, ImageFont
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1080, 1920
OUT=(32,22,40,255); SKIN=(232,184,138,255); SKIN_D=(217,160,111,255)
HAIR=(26,26,26,255); JACKET=(30,158,74,255); JACKET_D=(23,128,59,255)
PANTS=(58,63,74,255); SHOE=(34,34,34,255)
FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

def thick(d,pts,w,color):
    d.line(pts,fill=color,width=int(w),joint="curve")
    for x,y in pts:
        r=w/2; d.ellipse([x-r,y-r,x+r,y+r],fill=color)

def draw_bimo(img,x,feet,u,pose):
    layer=Image.new("RGBA",img.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    d.ellipse([x-.62*u,feet-.10*u,x+.62*u,feet+.08*u],fill=(0,0,0,95))
    seated = pose in ("sit","ride")
    hip_y = feet-(0.95*u if seated else 1.55*u)
    sh_y  = hip_y-0.90*u
    head_cy = sh_y-0.50*u
    lw=max(10,int(.16*u))
    # motor under rider (beat 3)
    if pose=="ride":
        for wx in (x-1.15*u,x+1.25*u):
            d.ellipse([wx-.42*u,feet-.84*u,wx+.42*u,feet],fill=OUT)
            d.ellipse([wx-.34*u,feet-.76*u,wx+.34*u,feet-.08*u],fill=(28,28,32,255))
            d.ellipse([wx-.13*u,feet-.55*u,wx+.13*u,feet-.29*u],fill=(200,204,210,255))
        thick(d,[(x-1.15*u,feet-.42*u),(x-.2*u,feet-.95*u),(x+.75*u,feet-.80*u),(x+1.25*u,feet-.42*u)],lw+16,OUT)
        thick(d,[(x-1.15*u,feet-.42*u),(x-.2*u,feet-.95*u),(x+.75*u,feet-.80*u),(x+1.25*u,feet-.42*u)],lw+4,JACKET)
        d.rounded_rectangle([x-.75*u,feet-1.12*u,x+.25*u,feet-.88*u],radius=8,fill=OUT)
        d.rounded_rectangle([x-.70*u,feet-1.08*u,x+.20*u,feet-.92*u],radius=6,fill=(36,36,42,255))
        thick(d,[(x+.95*u,feet-1.55*u),(x+1.25*u,feet-.42*u)],lw,OUT)  # fork
    if pose=="sit":
        d.rounded_rectangle([x-.85*u,hip_y+.02*u,x+.95*u,hip_y+.22*u],radius=10,fill=OUT)
        d.rounded_rectangle([x-.80*u,hip_y+.05*u,x+.90*u,hip_y+.19*u],radius=8,fill=(138,106,66,255))
    if pose=="ride":  # generic passenger behind driver
        px,py=x-.62*u,sh_y-.62*u
        d.rounded_rectangle([px-.34*u,py+.42*u,px+.34*u,hip_y+.05*u],radius=int(.14*u),fill=OUT)
        d.rounded_rectangle([px-.29*u,py+.47*u,px+.29*u,hip_y],radius=int(.11*u),fill=(232,168,60,255))
        d.ellipse([px-.40*u,py-.44*u,px+.40*u,py+.44*u],fill=OUT)
        d.ellipse([px-.35*u,py-.39*u,px+.35*u,py+.39*u],fill=SKIN)
        d.pieslice([px-.40*u,py-.52*u,px+.40*u,py+.30*u],180,360,fill=OUT)
        d.pieslice([px-.36*u,py-.48*u,px+.36*u,py+.26*u],180,360,fill=(232,168,60,255))
        for ex in (px-.14*u,px+.14*u):
            d.ellipse([ex-6,py-6,ex+6,py+6],fill=(10,10,10,255))
    # legs
    if pose=="sit":
        legs=[[(x-.14*u,hip_y),(x+.42*u,hip_y+.08*u),(x+.42*u,feet)],
              [(x+.10*u,hip_y),(x+.62*u,hip_y+.10*u),(x+.62*u,feet)]]
        feet_pts=[(x+.42*u,feet),(x+.62*u,feet)]
    elif pose=="ride":
        legs=[[(x-.10*u,hip_y),(x+.45*u,hip_y+.35*u),(x+.30*u,feet-.55*u)],
              [(x+.14*u,hip_y),(x+.62*u,hip_y+.38*u),(x+.48*u,feet-.55*u)]]
        feet_pts=[(x+.30*u,feet-.55*u),(x+.48*u,feet-.55*u)]
    else:
        legs=[[(x-.13*u,hip_y),(x-.22*u,feet)],[(x+.13*u,hip_y),(x+.22*u,feet)]]
        feet_pts=[(x-.22*u,feet),(x+.22*u,feet)]
    for leg in legs:
        thick(d,leg,lw+12,OUT); thick(d,leg,lw,PANTS)
    for fx,fy in feet_pts:
        d.ellipse([fx-.16*u,fy-.12*u,fx+.16*u,fy+.02*u],fill=OUT)
        d.ellipse([fx-.13*u,fy-.10*u,fx+.13*u,fy],fill=SHOE)
    # torso jacket two-tone
    d.rounded_rectangle([x-.44*u,sh_y,x+.44*u,hip_y+.12*u],radius=int(.18*u),fill=OUT)
    d.rounded_rectangle([x-.38*u,sh_y+5,x+.38*u,hip_y+.06*u],radius=int(.15*u),fill=JACKET)
    d.rectangle([x+.06*u,sh_y+6,x+.38*u-4,hip_y+.02*u],fill=JACKET_D)
    d.rectangle([x-.04*u,sh_y+8,x+.04*u,hip_y],fill=(245,239,228,255))  # zipper, no logo
    # arms (jacket sleeves)
    if pose=="point":
        arms=[[(x+.38*u,sh_y+.15*u),(x+.66*u,sh_y-.30*u),(x+.92*u,sh_y-.88*u)],
              [(x-.38*u,sh_y+.15*u),(x-.50*u,sh_y+.72*u)]]
    elif pose=="open":
        arms=[[(x-.38*u,sh_y+.15*u),(x-.78*u,sh_y-.52*u)],
              [(x+.38*u,sh_y+.15*u),(x+.78*u,sh_y-.52*u)]]
    elif pose=="wave":
        arms=[[(x-.38*u,sh_y+.15*u),(x-.52*u,sh_y+.72*u)],
              [(x+.38*u,sh_y+.15*u),(x+.72*u,sh_y-.45*u),(x+.88*u,sh_y-1.0*u)]]
    elif pose=="phone":
        arms=[[(x+.38*u,sh_y+.15*u),(x+.62*u,sh_y-.05*u),(x+.52*u,head_cy+.18*u)],
              [(x-.38*u,sh_y+.15*u),(x-.50*u,sh_y+.72*u)]]
    elif pose=="ride":
        arms=[[(x+.34*u,sh_y+.15*u),(x+.78*u,sh_y+.42*u),(x+1.02*u,feet-1.52*u)],
              [(x-.30*u,sh_y+.15*u),(x+.55*u,sh_y+.55*u),(x+.92*u,feet-1.50*u)]]
    elif pose=="sit":
        arms=[[(x+.38*u,sh_y+.15*u),(x+.55*u,hip_y+.05*u)],
              [(x-.38*u,sh_y+.15*u),(x-.52*u,hip_y+.05*u)]]
    else:
        arms=[[(x+.38*u,sh_y+.15*u),(x+.52*u,sh_y+.72*u)],
              [(x-.38*u,sh_y+.15*u),(x-.52*u,sh_y+.72*u)]]
    for arm in arms:
        thick(d,arm,lw+12,OUT); thick(d,arm,lw,JACKET)
        hx,hy=arm[-1]; r=lw*.62
        d.ellipse([hx-r,hy-r,hx+r,hy+r],fill=OUT)
        d.ellipse([hx-r+4,hy-r+4,hx+r-4,hy+r-4],fill=SKIN)
    if pose=="phone":
        d.rounded_rectangle([x+.40*u,head_cy-.28*u,x+.68*u,head_cy+.30*u],radius=10,fill=OUT)
        d.rounded_rectangle([x+.44*u,head_cy-.24*u,x+.64*u,head_cy+.26*u],radius=8,fill=(200,60,46,255))
    # bean head
    hx0,hy0=x-.465*u,head_cy-.5*u; hx1,hy1=x+.465*u,head_cy+.5*u
    d.ellipse([hx0-6,hy0-6,hx1+6,hy1+6],fill=OUT)
    d.ellipse([hx0,hy0,hx1,hy1],fill=SKIN)
    d.pieslice([hx0,hy0,hx1,hy1],270,90,fill=SKIN_D)
    if pose=="ride":  # generic green helmet, no logo
        d.pieslice([hx0-.06*u,hy0-.14*u,hx1+.06*u,hy1+.02*u],180,360,fill=OUT)
        d.pieslice([hx0-.02*u,hy0-.10*u,hx1+.02*u,hy1-.02*u],180,360,fill=JACKET)
        d.rectangle([hx0-.06*u,head_cy-.16*u,hx1+.06*u,head_cy-.04*u],fill=JACKET_D)
    else:
        d.pieslice([hx0,hy0,hx1,hy1],180,360,fill=HAIR)
        d.arc([hx0,hy0,hx1,hy1],180,360,fill=OUT,width=6)
    eye_y=head_cy-.02*u; r=max(4,int(.045*u))
    for ex in (x-.17*u,x+.17*u):
        d.ellipse([ex-r,eye_y-r,ex+r,eye_y+r],fill=(10,10,10,255))
    d.arc([x-.16*u,head_cy+.10*u,x+.16*u,head_cy+.34*u],15,165,fill=OUT,width=5)
    img.alpha_composite(layer)

def caption(img,text):
    d=ImageDraw.Draw(img,"RGBA")
    font=ImageFont.truetype(FONT,56)
    lines=textwrap.wrap(text,width=26)[:3]
    lh=72; bh=lh*len(lines)+44; y0=H-bh-70
    d.rounded_rectangle([60,y0,W-60,y0+bh],radius=36,fill=(16,14,24,215))
    for i,ln in enumerate(lines):
        tw=d.textlength(ln,font=font)
        d.text(((W-tw)/2,y0+22+i*lh),ln,font=font,fill=(255,244,190,255))

SHOTS=[
 (1,"sit",400,1470,185,"Dulu, naik ojek itu tebak-tebakan."),
 (2,"phone",320,1500,185,"Tahun 2010... satu call center dan 20 pengemudi."),
 (3,"ride",430,1520,185,"...tiap hari naik ojek menembus macet..."),
 (4,"point",265,1500,180,"Januari 2015, pesan ojek pindah ke aplikasi."),
 (5,"open",430,1500,185,"Twist-nya? ...tumbuh jadi super-app!"),
 (6,"point",360,1500,185,"Tahun 2016, unicorn pertama Indonesia."),
 (7,"wave",430,1500,185,"Kamu pertama kali naik Gojek tahun berapa?"),
]
for n,pose,x,feet,u,cap in SHOTS:
    im=Image.open(os.path.join(BASE,f"stills/world-shot{n}.png")).convert("RGBA")
    draw_bimo(im,x,feet,u,pose)
    caption(im,cap)
    out=os.path.join(BASE,f"stills/beat{n}.png")
    im.convert("RGB").save(out)
    print(out)
# key still = beat 1
Image.open(os.path.join(BASE,"stills/beat1.png")).save(os.path.join(BASE,"stills/key-still.png"))
# contact sheet 7 beat: 4 kolom x 2 baris, label beat
tw,th=360,640
sheet=Image.new("RGB",(tw*4+50,th*2+90),(24,22,32))
d=ImageDraw.Draw(sheet); font=ImageFont.truetype(FONT,34)
labels=["1 HOOK","2 2010","3 MACET","4 APLIKASI 2015","5 TWIST","6 UNICORN","7 PAYOFF+CTA"]
for i in range(7):
    im=Image.open(os.path.join(BASE,f"stills/beat{i+1}.png")).resize((tw,th),Image.LANCZOS)
    cx,cy=10+(i%4)*(tw+10),40+(i//4)*(th+40)
    sheet.paste(im,(cx,cy)); d.text((cx+8,cy-36),labels[i],font=font,fill=(255,244,190))
sheet.save(os.path.join(BASE,"stills/contact-sheet.jpg"),quality=90)
print("contact sheet done",sheet.size)
