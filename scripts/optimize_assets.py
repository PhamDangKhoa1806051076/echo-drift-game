"""Convert heavy PNG sprites in public/assets/ to transparent WebP.

Usage:
    python scripts/optimize_assets.py
"""
from pathlib import Path
from PIL import Image

ASSETS_DIR = Path(__file__).resolve().parent.parent / "public" / "assets"
TARGETS = [
    "enemy_boss.png",
    "enemy_miniboss.png",
    "enemy_bruiser.png",
    "enemy_chaser.png",
    "enemy_shooter.png",
    "enemy_swarm.png",
    "prop_pillar.png",
]

total_before = 0
total_after = 0

for name in TARGETS:
    src = ASSETS_DIR / name
    if not src.exists():
        print(f"skip (missing): {name}")
        continue
    dst = src.with_suffix(".webp")
    with Image.open(src) as img:
        rgba = img.convert("RGBA")
        rgba.save(dst, "WEBP", quality=88, alpha_quality=95, method=6)
    before = src.stat().st_size
    after = dst.stat().st_size
    total_before += before
    total_after += after
    pct = (1 - after / before) * 100
    print(f"{name} -> {dst.name}: {before/1024:.1f} KB -> {after/1024:.1f} KB (-{pct:.1f}%)")

if total_before > 0:
    print(
        f"TOTAL: {total_before/1024:.1f} KB -> {total_after/1024:.1f} KB "
        f"(-{(1 - total_after / total_before)*100:.1f}%)"
    )
