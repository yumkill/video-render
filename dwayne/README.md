# Dwayne — render package (GitHub Actions)

"In This Town, My Pet Is a Rock" — vertical short 1080x1920, 30 fps,
67.69 s = 2,031 frames, rendered frame-by-frame from Three.js in headless
Chromium (Beckett Ai Roblox Shorts kit), voice-over already mixed.

## Contents
- `film.js` — engine + 33 retimed shots (self-contained except `data.js`)
- `film.html` — canvas shell + import map (three from `node_modules`)
- `data.js` — word/chunk caption timing + loudness envelope (real VO)
- `film-render.js` — renderer CLI; `part <name> <f0> <f1>` renders frames
  `[f0, f1)` to `parts/<name>.mp4`. Without `CHROME_PATH` it uses
  Playwright's bundled Chromium.
- `package.json` / `package-lock.json` — three 0.170.0, playwright 1.63.0,
  @fontsource/inter 5.1.0
- `assets/mix.m4a.b64` — final audio mix (AAC 192k, -14 LUFS), base64
  because the connector push is UTF-8 only. Decode before muxing:
  `base64 -d assets/mix.m4a.b64 > mix.m4a`

## Render (what the workflow does)
23 matrix jobs, part i renders frames f0 = i*90 to f1 = min((i+1)*90, 2031)
(part 0: 0-90, part 22: 1980-2031). Parts are concatenated with
ffmpeg concat demuxer `-c copy`, then muxed with the decoded mix into
`out/dwayne-rock-pet.mp4`.

Local equivalent:
    npm ci
    npx playwright install --only-shell chromium
    node film-render.js part p00 0 90
