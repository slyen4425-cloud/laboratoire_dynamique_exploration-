"""Offline decoding only: pool canonical sprite alpha to the common 64x64 grid.
Reads one JSON array from stdin and emits one array to stdout. No asset writes.
"""
import json
import sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SIZE = 64
def decode(item):
    path = (ROOT / item["path"]).resolve()
    if not path.is_relative_to(ROOT / "assets"):
        raise ValueError(f"Outside assets: {path}")
    with Image.open(path) as image:
        alpha = image.convert("RGBA").getchannel("A")
        width, height = image.size
        animation = item.get("animation")
        fw, fh = (animation["frameWidth"], animation["frameHeight"]) if animation else (width, height)
        count = animation["frames"] if animation else 1
        columns = animation["columns"] if animation else 1
        grid = [0] * (SIZE * SIZE)
        for i in range(count):
            sx, sy = i % columns * fw, i // columns * fh
            if sx + fw > width or sy + fh > height:
                raise ValueError(f"Invalid frame bounds: {path}")
            for y in range(SIZE):
                y0, y1 = sy + y * fh // SIZE, sy + ((y + 1) * fh + SIZE - 1) // SIZE
                for x in range(SIZE):
                    index = y * SIZE + x
                    if grid[index]:
                        continue
                    x0, x1 = sx + x * fw // SIZE, sx + ((x + 1) * fw + SIZE - 1) // SIZE
                    if alpha.crop((x0, y0, x1, y1)).getextrema()[1] >= 128:
                        grid[index] = 1
        return {"id": item["id"], "grid": "".join(map(str, grid))}

def main():
    result = []
    for item in json.load(sys.stdin):
        try:
            result.append(decode(item))
        except Exception as error:
            result.append({"id": item["id"], "error": str(error)})
    json.dump(result, sys.stdout, separators=(",", ":"))

if __name__ == "__main__":
    main()
