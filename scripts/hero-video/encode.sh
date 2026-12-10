#!/bin/sh
# Encodes ./frames (from render.mjs) into the hero media of the app. Needs ffmpeg and python3 with Pillow.
set -e
MEDIA=../../apps/strategy-lab/public/media
mkdir -p "$MEDIA"
for SIZE in 1080 720; do
  SUFFIX=$([ "$SIZE" = 1080 ] && echo "" || echo "-$SIZE")
  ffmpeg -y -loglevel error -framerate 30 -i frames/f%04d.png -vf "scale=$SIZE:$SIZE:flags=lanczos,format=yuv420p" \
    -c:v libx264 -preset slow -crf 23 -profile:v high -movflags +faststart -an "$MEDIA/hero$SUFFIX.mp4"
  ffmpeg -y -loglevel error -framerate 30 -i frames/f%04d.png -vf "scale=$SIZE:$SIZE:flags=lanczos,format=yuv420p" \
    -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -deadline good -cpu-used 2 -an "$MEDIA/hero$SUFFIX.webm"
done
python3 -c "from PIL import Image; Image.open('frames/f0000.png').resize((1080, 1080), Image.LANCZOS).convert('RGB').save('$MEDIA/hero-poster.webp', quality=80, method=6)"
# Phones: the poster is the largest paint of the home page, so they get a lighter one (srcset in LabHeroVideo).
python3 -c "from PIL import Image; Image.open('frames/f0000.png').resize((720, 720), Image.LANCZOS).convert('RGB').save('$MEDIA/hero-poster-720.webp', quality=75, method=6)"
