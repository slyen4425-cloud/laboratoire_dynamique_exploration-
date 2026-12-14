#!/usr/bin/env python3
"""One-shot, provenance-checked restoration of the 48 defective blue-hero PNGs.
No pose, canvas, ID, saved settings, other model, or runtime alpha policy changes.
Missing RGB cannot be recovered exactly: only the interior matte is reconstructed.
"""
from pathlib import Path
from PIL import Image, ImageDraw
from collections import deque
import hashlib, json, io

ROOT=Path("assets/exploration/actors/official")
HISTORY=Path("src/actors/official-hero-sprite-history-v1.js")
OUT=Path("artifacts/hero-blue-opacity-20261214")
DIRS=("N","NE","E","SE","S","SW","W","NW")
ID="hero.official.01_heros_bleu"
SOURCE_FIRST="e8bdd8260e7a6653b5487e31fa9d1469e66fe876"
def fp(b):
    return [len(b),hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()]
def repair(im):
    w,h=im.size
    src=list(im.getdata())
    mask=[int(p[3]>=32) for p in src]
    offsets=[(dx,dy) for dy in range(-3,4) for dx in range(-3,4) if dx*dx+dy*dy<=9]
    def at(arr,x,y):
        return 0<=x<w and 0<=y<h and arr[y*w+x]
    dil=[int(any(at(mask,x+dx,y+dy) for dx,dy in offsets)) for y in range(h) for x in range(w)]
    closed=[int(all(at(dil,x+dx,y+dy) for dx,dy in offsets)) for y in range(h) for x in range(w)]
    bounds=im.getchannel("A").point(lambda a:255 if a>8 else 0).getbbox()
    assert bounds and w==128 and h==160
    x0,y0,x1,y1=bounds
    # The missing dark neck is larger than the normal edge closing radius.
    # Bridge only vertical gaps between existing head and upper torso pixels
    # inside the central upper silhouette; leave the arms and legs separate.
    for x in range(x0+int((x1-x0)*.20),x1-int((x1-x0)*.20)):
        ys=[y for y in range(y0,y1) if mask[y*w+x]]
        for a,b in zip(ys,ys[1:]):
            if 1<b-a<=12 and a>=y0+(y1-y0)*.16 and b<=y0+(y1-y0)*.54:
                for y in range(a+1,b):
                    closed[y*w+x]=1
    outside=bytearray(w*h); queue=deque()
    def visit(x,y):
        if not (0<=x<w and 0<=y<h): return
        i=y*w+x
        if outside[i] or closed[i]: return
        outside[i]=1;queue.append((x,y))
    for x in range(w): visit(x,0);visit(x,h-1)
    for y in range(h): visit(0,y);visit(w-1,y)
    while queue:
        x,y=queue.popleft()
        for dx,dy in ((-1,0),(1,0),(0,-1),(0,1)): visit(x+dx,y+dy)
    out=list(src); recovered=filled=0
    # Preserve the external anti-aliased boundary and all fully opaque pixels.
    # Only pixels proven to be at least one pixel inside the repaired silhouette
    # may become opaque. Unknown low-alpha RGB is estimated from nearby strong
    # source samples; no other RGB is changed.
    for y in range(max(1,y0),min(h-1,y1)):
        for x in range(max(1,x0),min(w-1,x1)):
            i=y*w+x
            if any(outside[j] for j in (i,i-1,i+1,i-w,i+w)): continue
            r,g,b,a=src[i]
            if a==255: continue
            if a<32:
                accum=[0.,0.,0.]; weight=0.
                for radius in (2,4,7,11):
                    for dy in range(-radius,radius+1):
                        for dx in range(-radius,radius+1):
                            d2=dx*dx+dy*dy
                            xx,yy=x+dx,y+dy
                            if not d2 or d2>radius*radius or not(0<=xx<w and 0<=yy<h): continue
                            q=src[yy*w+xx]
                            if q[3]<160: continue
                            z=1./(d2*d2)
                            weight+=z
                            for c in range(3): accum[c]+=q[c]*z
                    if weight: break
                if not weight: continue
                r,g,b=(round(v/weight*.9) for v in accum)
                filled+=1
            out[i]=(r,g,b,255);recovered+=1
    result=Image.new("RGBA",im.size);result.putdata(out)
    assert result.getchannel("A").point(lambda a:255 if a>8 else 0).getbbox()==bounds
    assert all(new[3]>=old[3] and (old[3]!=255 or new==old) for old,new in zip(src,out))
    assert all(src[y*w+x]==out[y*w+x] for y in range(h) for x in range(w) if not(x0<=x<x1 and y0<=y<y1))
    assert recovered>0 and filled>0
    return result,{"restoredOpacity":recovered,"estimatedMissingRGB":filled,
        "opaqueBefore":sum(p[3]==255 for p in src),"opaqueAfter":sum(p[3]==255 for p in out),"bounds":bounds}

def composite(im):
    bg=Image.new("RGBA",im.size,(76,118,54,255));d=ImageDraw.Draw(bg)
    for y in range(0,im.height,12):
        for x in range(0,im.width,12):
            if (x//12+y//12)%2: d.rectangle((x,y,x+11,y+11),fill=(135,169,85,255))
    bg.alpha_composite(im)
    return bg.convert("RGB")
def main():
    cat=json.loads((ROOT/"catalog.json").read_text())
    hero=next(h for h in cat["heroes"] if h["id"]==ID)
    assert hero["targetHeight"]==30
    text=HISTORY.read_text();marker="export const OFFICIAL_HERO_SPRITE_HISTORY_V1="
    prefix,raw=text.split(marker,1); history=json.loads(raw.strip().removesuffix(";"))
    entry=history[ID]
    paths=[Path(p) for d in DIRS for p in hero["directions"][d]]
    originals=[p.read_bytes() for p in paths]
    assert len(paths)==48 and len(set(paths))==48
    assert fp(originals[0])[1]==SOURCE_FIRST, "Do not reconstruct an already changed model"
    assert [fp(b) for b in originals]==entry["current"], "Unexpected source revision"
    old=entry["current"]; report=[];new=[]; previews=[]
    OUT.mkdir(parents=True,exist_ok=True)
    for i,(p,data) in enumerate(zip(paths,originals)):
        im=Image.open(io.BytesIO(data)).convert("RGBA")
        assert im.size==(128,160)
        repaired,stats=repair(im)
        buf=io.BytesIO();repaired.save(buf,format="PNG",optimize=True)
        blob=buf.getvalue();new.append(blob)
        report.append({"path":str(p),"direction":DIRS[i//6],"frame":i%6,
            "oldFingerprint":fp(data),"newFingerprint":fp(blob),**stats})
        previews.append((composite(im),composite(repaired)))
    # Contact sheets compare ALL eight directions and all six poses, not just
    # a favourable sample. Originals are kept in immutable Git history.
    for k,direction in enumerate(DIRS):
        sheet=Image.new("RGB",(6*128,2*160+24),(32,39,48))
        draw=ImageDraw.Draw(sheet);draw.text((5,3),direction+"  Before / After",fill="white")
        for i in range(6):
            a,b=previews[k*6+i];sheet.paste(a,(i*128,24));sheet.paste(b,(i*128,184))
        sheet.save(OUT/(direction+".png"))
        frames=[previews[k*6+i][1] for i in range(6)]
        frames[0].save(OUT/(direction+".webp"),save_all=True,append_images=frames[1:],
            duration=120,loop=0,lossless=True)
    audit=[]
    for h in cat["heroes"]:
        if h["id"]==ID: continue
        a=[Image.open(p).convert("RGBA").getchannel("A").histogram() for d in DIRS for p in h["directions"][d]]
        audit.append({"id":h["id"],"frames":len(a),"opaquePixels":sum(v[255] for v in a),
            "partialAlphaPixels":sum(sum(v[1:255]) for v in a)})
    (OUT/"report.json").write_text(json.dumps({"hero":ID,"frames":report,
        "otherModelsReadOnly":audit,"limitation":"Missing RGB estimated, no exact original recovery"},indent=2))
    entry["legacy"]=[*entry["legacy"],old];entry["current"]=[fp(b) for b in new]
    for p,data in zip(paths,new): p.write_bytes(data)
    HISTORY.write_text(prefix+marker+json.dumps(history,separators=(",",":"))+";\n")
    print("BLUE_HERO_RESTORATION",len(new),"frames",
        "opacity",sum(r["restoredOpacity"] for r in report),
        "reconstructed_RGB",sum(r["estimatedMissingRGB"] for r in report),
        "bytes_before",sum(map(len,originals)),"bytes_after",sum(map(len,new)))
if __name__=="__main__": main()
