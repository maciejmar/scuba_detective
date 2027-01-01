"""Create PNG install icons for the PWA."""

from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
for size in (192, 512):
    k = size / 192
    image = Image.new("RGB", (size, size), "#07364d")
    draw = ImageDraw.Draw(image)
    draw.ellipse((41*k, 40*k, 147*k, 146*k), fill="#0e9fb7", outline="#bcebef", width=round(8*k))
    draw.polygon([(46*k, 111*k), (68*k, 92*k), (95*k, 85*k), (123*k, 93*k), (146*k, 111*k), (146*k, 129*k), (46*k, 129*k)], fill="#062b40")
    draw.ellipse((72*k, 70*k, 88*k, 86*k), fill="#e9fbff")
    draw.ellipse((105*k, 70*k, 121*k, 86*k), fill="#e9fbff")
    draw.arc((76*k, 93*k, 116*k, 116*k), 0, 180, fill="#e9fbff", width=round(6*k))
    image.save(root / f"icon-{size}.png")
