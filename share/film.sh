#!/usr/bin/env bash
# Makes share/stoplight-waits.mp4 (for posts) and share/stoplight-waits.gif (for email) from the page served at 127.0.0.1:8791.
set -euo pipefail
cd "$(dirname "$0")"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
pids=(); for w in 0 1 2 3; do node film.mjs "$T" $w 4 & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
ff() { ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$T/f%04d.jpg" "$@"; }
# hold the last frame a moment; yuv420p and faststart so every site can play it
ff -vf "crop=1080:1350:0:0,tpad=stop_mode=clone:stop_duration=1.2,format=gbrp,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 17 -preset slow -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart stoplight-waits.mp4 &
ff -vf "fps=10,scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" -loop 0 "$T/a.gif" &
wait
gifsicle -O3 "$T/a.gif" -o stoplight-waits.gif
