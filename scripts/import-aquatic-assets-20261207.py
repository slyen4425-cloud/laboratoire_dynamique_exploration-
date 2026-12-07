"""Materialize the exact approved aquatic PNGs; retain archive only in source Git."""
import hashlib
import json
import struct
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / "src/assets/aquatic-object-pack-v1.js").read_text()
manifest = json.loads(source.split("export const AQUATIC_PACK = Object.freeze(", 1)[1].split(");\n", 1)[0])
raw = (ROOT / manifest["source"]).read_bytes()
blob = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
if blob != manifest["gitBlob"]:
    raise ValueError("Archive aquatique non conforme")
prepared = []
with zipfile.ZipFile(ROOT / manifest["source"]) as archive:
    expected = {entry["source"] for entry in manifest["files"]}
    actual = [entry.filename for entry in archive.infolist() if not entry.is_dir()]
    if len(expected) != 50 or len(actual) != 50 or set(actual) != expected or archive.testzip() is not None:
        raise ValueError("Inventaire ou intégrité des 50 PNG non conforme")
    for entry in manifest["files"]:
        dest = ROOT / "assets/exploration/objects/aquatic" / entry["source"]
        if not dest.resolve().is_relative_to((ROOT / "assets/exploration/objects/aquatic").resolve()):
            raise ValueError("Destination hors bibliothèque")
        data = archive.read(entry["source"])
        if data[:8] != b"\x89PNG\r\n\x1a\n" or data[25] != 6 or struct.unpack(">II", data[16:24]) != (entry["w"], entry["h"]):
            raise ValueError(f"PNG RGBA non conforme: {entry['source']}")
        if dest.exists() and dest.read_bytes() != data:
            raise ValueError(f"Refus d'écraser: {dest}")
        prepared.append((dest, data))
for dest, data in prepared:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        dest.write_bytes(data)
print(f"Aquatiques : {len(prepared)} PNG natifs, {sum(len(data) for _, data in prepared)} octets")
