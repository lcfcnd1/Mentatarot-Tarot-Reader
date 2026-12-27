
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math
W,H=1200,630
base=Image.new("RGB",(W,H),(14,21,19))
# radial glow
glow=Image.new("RGB",(W,H),(14,21,19))
gd=ImageDraw.Draw(glow)
for i in range(60,0,-1):
    r=i*9
    t=i/60
    col=(int(14+(31-14)*(1-t)*1.0), int(21+(83-21)*(1-t)), int(19+(68-19)*(1-t)))
    gd.ellipse([860-r,315-r,860+r,315+r],fill=col)
glow=glow.filter(ImageFilter.GaussianBlur(40))
base=Image.blend(base,glow,0.9)
d=ImageDraw.Draw(base)
# subtle border frame
d.rounded_rectangle([24,24,W-25,H-25],radius=28,outline=(63,73,69),width=2)
d.rounded_rectangle([32,32,W-33,H-33],radius=24,outline=(31,83,68),width=1)

cg="/usr/share/fonts/truetype/sand-box/google/Cormorant Garamond/CormorantGaramond-VariableFont_wght.ttf"
dm="/usr/share/fonts/truetype/sand-box/google/DM Sans/DMSans-VariableFont_opsz,wght.ttf"
def font(p,size,weight):
    f=ImageFont.truetype(p,size)
    try:
        axes=f.get_variation_axes()
        vals=[]
        for a in axes:
            n=a["name"].decode() if isinstance(a["name"],bytes) else a["name"]
            vals.append(weight if "Weight" in n else a["default"])
        f.set_variation_by_axes(vals)
    except Exception as e:
        print("var",e)
    return f
title=font(cg,118,600)
tag=font(dm,34,500)
small=font(dm,24,500)
url=font(dm,24,400)

x=84
lbl="TAROT RIDER-WAITE"
d.text((x+22,150),lbl,font=small,fill=(230,199,126))
lw=d.textlength(lbl,font=small)
for cx in (x+7, x+22+lw+16):
    cy=166
    d.polygon([(cx,cy-7),(cx+5,cy),(cx,cy+7),(cx-5,cy)],fill=(230,199,126))
d.text((x,196),"MentaTarot",font=title,fill=(143,216,190))
d.line([(x+4,350),(x+300,350)],fill=(230,199,126),width=2)
d.text((x,378),"Lecturas de tarot Rider-Waite",font=tag,fill=(222,228,224))
d.text((x,424),"personalizadas para vos",font=tag,fill=(222,228,224))
d.text((x,520),"tarot.mentatarot.top",font=url,fill=(191,201,195))

def card(path,h):
    im=Image.open(path).convert("RGB")
    w=round(im.width*h/im.height)
    im=im.resize((w,h),Image.LANCZOS)
    # rounded corners + gold-ish border
    mask=Image.new("L",im.size,0)
    ImageDraw.Draw(mask).rounded_rectangle([0,0,w-1,h-1],radius=14,fill=255)
    framed=Image.new("RGB",im.size,(245,240,228))
    framed.paste(im,(0,0))
    ImageDraw.Draw(framed).rounded_rectangle([0,0,w-1,h-1],radius=14,outline=(230,199,126),width=4)
    return framed,mask

def paste_rot(canvas,img,mask,center,angle):
    pad=80
    big=Image.new("RGBA",(img.width+pad*2,img.height+pad*2),(0,0,0,0))
    sh=Image.new("RGBA",big.size,(0,0,0,0))
    ImageDraw.Draw(sh).rounded_rectangle([pad+6,pad+14,pad+img.width+6,pad+img.height+14],radius=14,fill=(0,0,0,170))
    sh=sh.filter(ImageFilter.GaussianBlur(16))
    layer=Image.new("RGBA",img.size)
    layer.paste(img,(0,0)); layer.putalpha(mask)
    big.alpha_composite(sh)
    big.alpha_composite(layer,(pad,pad))
    big=big.rotate(angle,resample=Image.BICUBIC,expand=True)
    canvas.paste(big,(int(center[0]-big.width/2),int(center[1]-big.height/2)),big)

c1=card("public/cards/major-17.webp",360)  # La Estrella
c2=card("public/cards/major-19.webp",360)  # El Sol
c3=card("public/cards/major-01.webp",360)  # El Mago
paste_rot(base,*c1,(770,330),14)
paste_rot(base,*c3,(1060,330),-14)
paste_rot(base,*c2,(915,315),0)
base.save("public/og-image.png",optimize=True,compress_level=9)
import os
print(base.size, os.path.getsize("public/og-image.png"))
