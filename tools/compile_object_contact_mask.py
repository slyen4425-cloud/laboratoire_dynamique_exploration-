"""Compile an explicitly selected source-sprite contact region (not full sprite).
Usage: python tools/compile_object_contact_mask.py sprite.webp --box LEFT TOP RIGHT BOTTOM
Output is an optional ObjectDefinition collision.contactMask JSON value.
The selected image region must correspond to the authored world contact rectangle.
"""
import argparse
import json
from PIL import Image

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sprite")
    parser.add_argument("--box", type=int, nargs=4, required=True)
    parser.add_argument("--cols", type=int, default=32)
    parser.add_argument("--rows", type=int, default=16)
    parser.add_argument("--alpha", type=int, default=128)
    args = parser.parse_args()
    if not (1 <= args.cols <= 64 and 1 <= args.rows <= 64 and 1 <= args.alpha <= 255):
        parser.error("cols/rows must be 1..64 and alpha 1..255")
    with Image.open(args.sprite) as sprite:
        left, top, right, bottom = args.box
        if not (0 <= left < right <= sprite.width and 0 <= top < bottom <= sprite.height):
            parser.error("contact region outside source sprite")
        alpha = sprite.convert("RGBA").getchannel("A").crop(tuple(args.box))
    w, h = alpha.size
    rows = []
    for row in range(args.rows):
        y0, y1 = row*h//args.rows, ((row+1)*h+args.rows-1)//args.rows
        cells = []
        for col in range(args.cols):
            x0, x1 = col*w//args.cols, ((col+1)*w+args.cols-1)//args.cols
            peak = alpha.crop((x0,y0,x1,y1)).getextrema()[1]
            cells.append("1" if peak >= args.alpha else "0")
        rows.append("".join(cells))
    if not any("1" in row for row in rows):
        parser.error("empty contact mask: refusing to silently remove collision")
    print(json.dumps({"rows":rows},separators=(",",":")))

if __name__ == "__main__":
    main()
