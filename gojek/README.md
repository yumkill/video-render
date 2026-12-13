# Gojek Ricks Clips — Fase 1 (still + storyboard + VO)

Status: Fase 1 selesai, menunggu persetujuan Ihsan. Belum render penuh.
Render penuh nanti memakai GitHub Actions (repo `video-render`, workflow
sedang disiapkan di chat utama) — tidak dijalankan di fase ini.

## Isi proyek
- `script.md` — naskah padat 139 kata, tabel 7 beat, fakta, naskah asli referensi
- `character-sheet.md` — Bimo, driver ojek generik (tanpa logo asli)
- `work/voice.wav` — VO Gemini TTS Orus, terukur 67,09 detik (ffprobe)
- `work/vo.txt` — teks VO persis
- `work/phrases.json` + `work/caption-data.js` — timing 14 frasa / 7 beat,
  metode jangkar jeda sunyi + interpolasi kata (estimasi, bukan Whisper)
- `work/scene.html` — dunia Three.js Jakarta 7 shot (?shot=1..7)
- `work/three.module.js` + `work/three.core.js` — Three.js lokal (keduanya wajib)
- `work/shoot.mjs` — screenshot still via Chrome headless shell (CDP)
- `work/compose_stills.py` — komposit Bimo + caption di atas still dunia
- `work/align_phrases.py` — pembuat phrases.json/caption-data.js
- `stills/key-still.png` — still kunci (beat 1 hook + caption)
- `stills/beat1..7.png`, `stills/world-shot1..7.png`, `stills/contact-sheet.jpg`

## Cara reproduksi still (lokal)
```bash
cd ~/workspace/shorts/gojek-ricks-clips/work
python3 -m http.server 8931 --bind 127.0.0.1   # terminal terpisah
cd ~/workspace/shorts/gojek-ricks-clips
for i in 1 2 3 4 5 6 7; do node work/shoot.mjs $i stills/world-shot$i.png; done
python3 work/compose_stills.py
```
Catatan: scene.html harus disajikan via http (module Three.js kena CORS di
file://), dan three.core.js wajib ada di samping three.module.js.

## Rencana render penuh (GitHub Actions, repo video-render)
Pola contoh Pisa: still Three.js per beat + karakter Pillow per frame +
camera flight crop/zoom/pan + caption bakar + mix VO/musik, target -14 LUFS.
Belum ada script render penuh di proyek ini (sengaja, Fase 1 berhenti dulu);
script itu dibuat setelah Ihsan menyetujui still/storyboard/VO.

Perintah render yang direncanakan di runner (setelah script dibuat):
```bash
python3 work/render_frames.py        # frame 1080x1920 per beat dari phrases.json
ffmpeg -framerate 30 -i frames/f%04d.jpg -i work/voice.wav \
  -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest out/gojek-ricks-clips.mp4
# lalu loudnorm 2-pass ke -14 LUFS + bakar caption dari caption-data.js
```

Dependensi runner: Python 3 + Pillow, Node 20+ (shoot.mjs), Chrome/Chromium
headless (untuk still dunia; atau unggah stills/world-shot*.png jadi dan
lewati langkah ini), ffmpeg. Font caption: DejaVuSans-Bold (paket
fonts-dejavu-core di Ubuntu) atau unggah file font sendiri.

File input yang perlu diunggah ke repo video-render:
- script.md, character-sheet.md, README.md
- work/voice.wav, work/vo.txt, work/phrases.json, work/caption-data.js
- work/scene.html, work/three.module.js, work/three.core.js
- work/shoot.mjs, work/compose_stills.py, work/align_phrases.py
- stills/world-shot1..7.png (supaya runner tidak wajib render Three.js ulang)
- script render penuh + workflow .yml (dibuat di fase berikutnya)
Tidak perlu: kredensial apa pun (VO sudah jadi), folder proyek lain.

Estimasi render penuh: ~69 detik video (VO 67,09 + lead/tail) = ~2.070 frame
30 fps komposit Pillow (pola Pisa 756 frame selesai dalam hitungan menit
lokal) + encode ffmpeg — perkiraan kasar 5-15 menit di runner GitHub
Actions, belum teruji di jalur itu.
