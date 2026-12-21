# Blocky Friendship Shorts — render GitHub Actions

Jalur render untuk skill `blocky-friendship-shorts` (komedi bisu blocky
15-30 detik, tanpa narasi/caption, musuh jadi teman), karena render Blender
lokal di VM Ayana terlalu lambat (EEVEE software-GL, ~39 dtk/frame di 360x640).

## Cara kerja

Workflow `.github/workflows/render-blocky-friendship.yml`:

1. **prepare** — clone Town Story Engine
   (github.com/CocajolaOffical/town-story-engine) di commit `709befb`
   (versi yang dites pembuat skill), pasang `engine-addon/` dari folder ini,
   salin scene dari `scenes/` (kalau ada), bake scene untuk menghitung total
   frame, lalu bagi rentang frame ke part paralel (`scripts/matrix.py`).
2. **render** (matrix) — tiap runner clone engine + pasang addon yang sama,
   unduh Blender 5.3.0 Linux (mirror halifax, di-cache), render potongan
   frame-nya dengan `bounce/run.py --no-captions`, encode part MP4 bisu.
3. **assemble** — concat part, buat suara SFX (`kd_sound.py`, khusus scene
   `knight_dragon`; scene lain bisu sampai ada pembuat suaranya sendiri),
   mux, QA ffprobe, unggah ke release `blocky-friendship-render`.

Push ke `blocky-friendship/**` menjalankan uji kecil bawaan:
scene `knight_dragon`, frame 1-24, 360x640, 4 part.

## Render penuh / episode baru

Jalankan workflow manual (Actions → Render Blocky Friendship → Run workflow):

- `scene`: nama scene tanpa `.py` (contoh `knight_dragon`; episode baru
  taruh file-nya di `scenes/<nama>.py` lalu push)
- `res`: `360x640` preview, `540x960`, atau `1080x1920` final
- `frames`: `all` untuk penuh, atau rentang `a-b` untuk uji
- `parts`: jumlah part paralel (final 1080x1920 disarankan 20)
- `quality`: `preview` atau `final`

Hasil: artifact workflow + asset di release `blocky-friendship-render`
dengan nama `<scene>-<res>.mp4` (uji rentang sebagian: `<scene>-test.mp4`).

Lisensi: skill + addon MIT (lihat `engine-addon/NOTICE.md`); Town Story
Engine MIT. Tidak berafiliasi dengan Roblox.
