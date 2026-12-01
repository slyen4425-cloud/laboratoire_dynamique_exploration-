"""Materialize verified city sources. Only explicit repeat profiles create derived tiles."""
import hashlib
import json
import struct
import zipfile
from pathlib import Path
from prepare_repeat_tile_v1 import make_tile

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT / "scripts/city-assets-20261130.json").read_text())
archives = {}
for key, source in manifest["sources"].items():
    raw = (ROOT / source["file"]).read_bytes()
    blob = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
    if blob != source["gitBlob"]:
        raise ValueError(f"Archive source non conforme: {key}")
    archives[key] = zipfile.ZipFile(ROOT / source["file"])
    if archives[key].testzip() is not None:
        raise ValueError(f"Archive corrompue: {key}")
seen = set()
prepared = []
for entry in manifest["files"]:
    dest = ROOT / entry["dest"]
    if dest in seen or not dest.is_relative_to(ROOT / "assets/exploration"):
        raise ValueError(f"Destination incorrecte: {dest}")
    seen.add(dest)
    data = archives[entry["archive"]].read(entry["source"])
    if prep := entry.get("preparation"):
        if prep["profile"] != "opaque-periodic-v1" or entry["w"] != entry["h"]:
            raise ValueError(f"Unsupported repeat profile: {dest}")
        data = make_tile(archives[entry["archive"]].read(prep["source"]), size=entry["w"],
                         radius=prep["radius"], lighting_strength=prep["lightingStrength"], margin=prep["margin"])
    if dest.suffix == ".png":
        if data[:8] != b"\x89PNG\r\n\x1a\n" or data[25] != 6:
            raise ValueError(f"PNG RGBA attendu: {dest}")
        if struct.unpack(">II", data[16:24]) != (entry["w"], entry["h"]):
            raise ValueError(f"Dimensions invalides: {dest}")
    elif data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        raise ValueError(f"WebP attendu: {dest}")
    if dest.exists() and dest.read_bytes() != data:
        raise ValueError(f"Refus d'écraser: {dest}")
    prepared.append((dest, data))
for dest, data in prepared:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        dest.write_bytes(data)
for archive in archives.values():
    archive.close()
print(f"Ville : {len(prepared)} assets matérialisés, dont {sum(bool(e.get('preparation')) for e in manifest['files'])} tuiles dérivées ({sum(len(d) for _, d in prepared)} octets)")
