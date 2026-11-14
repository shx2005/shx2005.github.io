#!/usr/bin/env python3
"""Regenerate web previews after adding JPEGs to images/life (requires cwebp)."""
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
encoder = shutil.which('cwebp')
if not encoder:
    raise SystemExit('Install the WebP tools first: brew install webp')

def encode(source, destination, width, quality):
    subprocess.run([encoder, '-quiet', '-mt', '-q', str(quality), '-m', '6',
                    '-resize', str(width), '0', '-metadata', 'none',
                    str(source), '-o', str(destination)], check=True)

for source in sorted((ROOT / 'images/life').glob('*.jpg')):
    for width in (480, 960):
        encode(source, source.with_name(f'{source.stem}-{width}.webp'), width, 78)
encode(ROOT / 'images/android-chrome-512x512.png', ROOT / 'images/profile-256.webp', 256, 82)
