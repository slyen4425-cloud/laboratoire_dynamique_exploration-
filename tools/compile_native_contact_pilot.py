"""Produce reviewable contact geometry from the actual approved sprite files.
No source images are copied or modified. Bounds select the physical base,
not the full visual sprite, in source pixels; Sculpt uses a bottom anchor.
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
# Pilot authoring zones; inspect these on the native scene before activation.
PILOT = [
    ("object.rock.gray.round_boulder.01",
     "assets/exploration/objects/rocks/rock_gray_round_boulder_01.webp", (45, 270, 340, 365)),
    ("object.tree.forest.spruce_tall.01",
     "assets/exploration/objects/trees/tree_forest_spruce_tall_01.webp", (150, 310, 235, 382)),
]

def main():
    profiles = {}
    for asset_id, rel, box in PILOT:
        path = ROOT / rel
        with Image.open(path) as im:
            w, h = im.size
            if (w, h) != (384, 384):
                raise ValueError(f"{asset_id}: source size changed; recalibrate contact bounds")
        left, top, right, bottom = box
        mask = json.loads(subprocess.check_output([
            sys.executable, str(ROOT / "tools/compile_object_contact_mask.py"),
            str(path), "--box", *map(str, box), "--cols", "24", "--rows", "16",
        ], text=True))
        if not any("0" in row for row in mask["rows"]):
            raise ValueError(f"{asset_id}: selected contact is fully opaque; review the bounds")
        profiles[asset_id] = {
            "widthRatio": (right-left)/w,
            "heightRatio": (bottom-top)/h,
            "offsetX": ((right+left)/2)/w-.5,
            "offsetY": ((bottom+top)/2)/h-1,
            "contactMask": mask,
        }
    print(json.dumps(profiles, separators=(",", ":")))

if __name__ == "__main__":
    main()
