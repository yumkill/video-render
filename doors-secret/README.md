# In This World, Doors Hides a Secret Nobody Found

Paket render GitHub Actions untuk video Shorts vertikal 1080x1920, 30 fps,
durasi 43,67 detik (1.310 frame), gaya In This Town Roblox story
(blocky 3D reka ulang dengan kode, bukan footage/aset asli game Doors).

## Cara render

Workflow `.github/workflows/render-doors-secret.yml` terpicu oleh push ke
folder `doors-secret/**` atau dijalankan manual lewat workflow_dispatch.
Render dibagi 15 part paralel (maks 90 frame per part, total tepat
0..1310 frame), lalu job assemble menggabungkan part, men-decode
`assets/mix.m4a.b64`, me-mux audio, menjalankan QA
(ffprobe/blackdetect/loudnorm ukur), dan mengunggah hasil
`out/doors-secret.mp4` sebagai artifact serta ke release
`doors-secret-render`.

Audio mix: voiceover Inggris Orus + ambience horor sintetis,
sekitar -14 LUFS. Caption kata demi kata terbakar di video dari `data.js`.
