# Gojek Ricks Clips — paket render GitHub Actions
Aset biner (voice.m4a (AAC 128k dari voice.wav Orus), world-shot1..7.png) disimpan sebagai .b64 di assets/
karena konektor GitHub hanya bisa push file teks UTF-8; workflow men-decode-nya
sebelum render. Render: python3 work/render_frames.py (1080x1920, 30fps, 69 dtk,
2070 frame) lalu ffmpeg encode + loudnorm 2-pass -14 LUFS.
Workflow: .github/workflows/render-gojek.yml (dipasang terpisah lewat browser;
salinan lokal ada di work/render-gojek.yml di proyek asal, tidak ikut terpush
sebagai workflow aktif dari paket ini).
