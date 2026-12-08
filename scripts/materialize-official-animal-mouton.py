#!/usr/bin/env python3
"""Approved reference -> one Exploration runtime PNG catalog. Never add source ZIP or previews."""
import io,json,hashlib,zipfile,sys,urllib.request
from pathlib import Path
from PIL import Image,ImageChops,ImageOps

SOURCE="https://raw.githubusercontent.com/slyen4425-cloud/GenSrpg_labo_combat_dynamique/278c28923920fe777ae190570b4ca928eac5a211/atelier-animations/styles/quadrupede/GensRPG_reference_quadrupede_mouton%20%281%29.zip"
SHA="52a4138a5c1cba9a42e228661be2f6ed7fcc8dedcc4cec95e7ab01b5b372fc8d"
ROOT=Path("assets/exploration/actors/animals")
MAPPING=dict(N="N",NE="NE",E="E",SE="SE",S="S",SW="SO",W="O",NW="NO")
COUNTS={d:5 for d in MAPPING}

def check(ok,why):
    if not ok: raise ValueError(why)
def digest(data):
    return hashlib.sha256(data).hexdigest()
def catalog_verify():
    data=json.loads((ROOT/"catalog.json").read_text())
    check(data["schema"]=="exploration-official-animal-catalog-v1" and data["version"]==1,"Schema")
    items=[x for x in data["animals"] if x["slug"]=="mouton"]
    check(len(items)==1,"Mouton must be unique")
    item=items[0]
    check(item["fps"]==8 and item["frameSize"]==[512,512] and item["source"]["sha256"]==SHA,"Provenance")
    images={}
    for d,count in COUNTS.items():
        check(len(item["directions"][d])==count,"Direction "+d)
        images[d]=[]
        for i,path in enumerate(item["directions"][d],1):
            check(path==f"{ROOT.as_posix()}/mouton/{d}/{i:02}.png","Asset path")
            raw=Path(path).read_bytes()
            check(digest(raw)==item["hashes"][path],"Asset SHA "+path)
            im=Image.open(io.BytesIO(raw))
            check(im.mode=="RGBA" and im.size==(512,512),"PNG "+path)
            b=im.getchannel("A").getbbox()
            check(b and min(b[0],b[1],512-b[2],512-b[3])>=42,"Margin "+path)
            images[d].append(im.copy())
    for d,s in dict(SW="SE",W="E").items():
        for a,b in zip(images[d],images[s]):
            check(ImageChops.difference(a,ImageOps.mirror(b)).getbbox(alpha_only=False) is None,"Mirror "+d)
    check(len(list((ROOT/"mouton").rglob("*.png")))==40,"40 unique PNG paths")
    print("PASS: official animal Mouton, 40 exact PNG, 8 directions, 8 FPS, no regenerated frames")

if "--verify-only" not in sys.argv:
    data=json.loads((ROOT/"catalog.json").read_text())
    check(any(a["slug"]=="poule" for a in data["animals"]), "Existing Poule missing")
    if any(a["slug"]=="mouton" for a in data["animals"]):
        catalog_verify()
        sys.exit(0)
    if len(sys.argv)>1: raw=Path(sys.argv[1]).read_bytes()
    else:
        with urllib.request.urlopen(SOURCE,timeout=60) as response: raw=response.read(20*1024*1024)
    check(digest(raw)==SHA,"Invalid approved ZIP")
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        prefix="quadrupede/references/mouton/"
        manifest=json.loads(z.read(prefix+"manifest.json"))
        check(manifest["artisticApproval"]=="2026-12-07" and manifest["totalFrames"]==40 and manifest["frameMs"]==125,"Wrong reference")
        sha_by_file={a["file"]:a["sha256"] for a in manifest["assets"]}
        item=dict(slug="mouton",name="Mouton",category="Quadrupèdes",fps=8,targetHeight=36,frameSize=[512,512],
                  directions={},hashes={},source=dict(url=SOURCE,sha256=SHA,approval="2026-12-04"))
        for d,source in MAPPING.items():
            item["directions"][d]=[]
            for i in range(1,COUNTS[d]+1):
                name=f"{source}/{i:02}.png"
                content=z.read(prefix+name)
                check(digest(content)==sha_by_file[name],"Reference SHA")
                dest=ROOT/"mouton"/d/f"{i:02}.png"
                dest.parent.mkdir(parents=True,exist_ok=True)
                check(not dest.exists() or dest.read_bytes()==content,"Cannot overwrite "+str(dest))
                dest.write_bytes(content)
                path=dest.as_posix()
                item["directions"][d].append(path);item["hashes"][path]=digest(content)
        data["animals"].append(item)
        (ROOT/"catalog.json").write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
catalog_verify()
