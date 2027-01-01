"""Extract the project's owned raster art into web-ready files.

Usage: python tools/migrate_assets.py PATH_TO_UNITY_PROJECT
"""

from __future__ import annotations

import shutil
import struct
import sys
from pathlib import Path

from PIL import Image


OUT = Path(__file__).resolve().parents[1] / "assets"


def packbits(data: bytes, expected: int) -> bytes:
    result = bytearray()
    pos = 0
    while pos < len(data):
        code = data[pos]
        pos += 1
        if code <= 127:
            count = code + 1
            result.extend(data[pos : pos + count])
            pos += count
        elif code >= 129:
            count = 257 - code
            result.extend(data[pos : pos + 1] * count)
            pos += 1
    if len(result) != expected:
        raise ValueError(f"PSB row decoded to {len(result)} bytes, expected {expected}")
    return bytes(result)


def read_psb_composite(path: Path) -> Image.Image:
    data = path.read_bytes()
    if data[:4] != b"8BPS" or struct.unpack_from(">H", data, 4)[0] != 2:
        raise ValueError("Expected a Photoshop Large Document (PSB)")
    channels, height, width, depth, mode = struct.unpack_from(">HIIHH", data, 12)
    if depth != 8 or mode != 4 or channels != 5:
        raise ValueError(f"Unsupported PSB channels/depth/mode: {channels}/{depth}/{mode}")
    pos = 26
    color_len = struct.unpack_from(">I", data, pos)[0]
    pos += 4 + color_len
    resource_len = struct.unpack_from(">I", data, pos)[0]
    pos += 4 + resource_len
    layers_len = struct.unpack_from(">Q", data, pos)[0]
    pos += 8 + layers_len
    compression = struct.unpack_from(">H", data, pos)[0]
    pos += 2
    if compression != 1:
        raise ValueError(f"Unsupported PSB compression: {compression}")
    row_count = channels * height
    lengths = struct.unpack_from(f">{row_count}I", data, pos)
    pos += 4 * row_count
    planes = [bytearray() for _ in range(channels)]
    for channel in range(channels):
        for row in range(height):
            length = lengths[channel * height + row]
            planes[channel].extend(packbits(data[pos : pos + length], width))
            pos += length
    cmyk = Image.merge("CMYK", [Image.frombytes("L", (width, height), bytes(p)) for p in planes[:4]])
    rgb = cmyk.convert("RGB")
    alpha = Image.frombytes("L", (width, height), bytes(planes[4]))
    rgb.putalpha(alpha)
    return rgb


def crop_item(sheet: Image.Image, box: tuple[int, int, int, int], name: str) -> None:
    item = sheet.crop(box)
    # The source sheet uses opaque white around the painted objects.
    pixels = item.load()
    for y in range(item.height):
        for x in range(item.width):
            r, g, b, a = pixels[x, y]
            light = min(r, g, b)
            if light > 245:
                pixels[x, y] = (r, g, b, 0)
            elif light > 220:
                pixels[x, y] = (r, g, b, int(a * (245 - light) / 25))
    item.save(OUT / f"{name}.png")


def main(source: Path) -> None:
    art = source / "Assets" / "Art"
    OUT.mkdir(parents=True, exist_ok=True)
    backgrounds = art / "Backgrounds"
    shutil.copyfile(backgrounds / "scene_home.png", OUT / "reef.png")
    shutil.copyfile(backgrounds / "scene-home2.png", OUT / "deep.png")
    shutil.copyfile(backgrounds / "shipWreck.png", OUT / "wreck.png")
    diver = read_psb_composite(art / "Sprites" / "Hero" / "scuba_dive-3.0.psb")
    bounds = diver.getbbox()
    if bounds is None:
        raise ValueError("PSB composite contains no visible diver")
    diver.crop(bounds).save(OUT / "diver.png")
    sheet = Image.open(art / "Sprites" / "iIems" / "items7.png").convert("RGBA")
    crop_item(sheet, (65, 27, 419, 281), "tube")
    crop_item(sheet, (569, 5, 958, 315), "scroll")
    crop_item(sheet, (141, 309, 378, 617), "compass")
    crop_item(sheet, (556, 313, 907, 595), "key")
    print(f"Migrated art to {OUT}; diver dimensions: {diver.size}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
