# V276 — League/cup sports integration

The existing Competition Studio now supports car football, foot tennis and penalties alongside11v11/5v5/Japon Kale. This is an extension of the existing competition and video paths, not a separate competition engine.

## User-visible behaviour

- Car football:1v1–5v5,30–300active seconds (including3minutes), individual roster and kit choices. League allows regulation draws. Cup uses original golden goal; only an unresolved safety cap invokes shared physical penalties.
- Foot tennis:1v1/2v2/3v3, individual roster and kit choices. League firstto5except an immediate4–4draw; cup firstto5with5–4valid. Draws give1point each and actual4/4for/against.
- Penalties: selected goalkeeper and10ordered outfield takers; goalkeeper is last in extended cup rotation. League finishes exactly5kicks each and permits draws, including actual goals for/against. Cup resolves the winner. Previously accepted engine callers remain compatible.
- All modes share fixture draw, home/away order, league table/cup bracket, live provisional standings, fast-flow transitions, season/title history and optional opening/cover settings. Same21speeds1.0–3.0×, portrait9:16and landscape16:9, full movie and independently prepared week/round parts. The last part includes final statistics and celebration, not arbitrary equal-time thirds.
- Covers show real rendered action, real club logos, localised selected competition, mode/team size and optional season/qualification identity. Both orientations download through the existing cover control.

## Shared assets and rendering

Original car engine/camera/arena/driver rig/kit/head/crowd/weather reused. Celebration movement and contact sound were extracted into shared UMD modules with the same behaviour. Champion presentation uses the actual competition champion even when the last match winner differs. Fast flow removes only the post-fulltime celebration tail, preserving all active play and goals. One renderer remains owned by the competition renderer.

Futnet presentation is shared with standalone foot tennis/bowling. Existing scene, footballer identity/skin/head/kit/animation, court/net contact/camera and VideoCore remain authoritative. Selected reserve penalty keeper/taker lineup order is also passed into shared body/head creation. Futnet action labels use the actual last toucher/server for1.5seconds, matching the standalone mode even while the ball is airborne. The champion driver camera also handles a presentation starting at time zero. No models, source roster, protected forecasts or server/private data were changed.

## Validation and evidence

- `competition-sports.cjs`: actual physical car sizes1–5; league/cup schedules and round slicing; actual futnet1/2/3sizes and exact4–4draw; real penalty10kick draw and table; cup winners; chosen roster/kit preservation; champion presentation cannot rewrite results. Includes final close-camera regression for a celebration starting at time zero.
- Initial browser matrix: all three modes prepared and rendered successfully with4teams, series history, live tables, both ratios, covers, finals,21speeds and slot swaps. Its final standalone check initially timed out because the harness omitted the required `home`/`away` query; the app was not changed to mask this. The final delivery harness supplies these query values.
- The first delivery run passed the car MP4 and all car/foot covers, then hit the harness’s default30second orientation/cover wait under software WebGL. The remaining checks were rerun with a240second wait; no render/export behaviour was bypassed.
- Final browser and full-suite results are stored with this report. Actual MP4 excerpts use the UI round-part selection at1.3× and the production VideoCore; only the requested output duration is bounded to0.12seconds after normal part/speed mapping. This checks real encoding, timing and audio integration without adding large test movies to the repository.
- Final evidence images are compressed from actual browser captures, not mockups. JPEG/WebP compression in this report is not the video encoder.

Limits: Chromium/SwiftShader on this Cloud machine is not physical Safari/Windows/mobile certification. Bounded MP4 excerpts are not a full-length render or device-performance certification. A main push does not deploy Hostinger.

## Hostinger update

Upload the ZIP in this folder into `public_html`, extract there and replace matching files while preserving directories. It overlaysV272/V273/V274/V275and retains all existing face/kit/data assets. Open `/build.php` afterward: expect build276and `filesMatch:true`. Then open `/competition.html`. No1.2GBmodel reupload is required.

## Actual screenshots

| Mode | Portrait cover | Landscape cover | Recorded scene |
|---|---|---|---|
| Car football | [9:16](carball-portrait-cover.webp) | [16:9](carball-landscape-cover.webp) | [Play](carball-portrait.webp) / [champion](carball-champion.webp) |
| Foot tennis | [9:16](footvolley-portrait-cover.webp) | [16:9](footvolley-landscape-cover.webp) | [Recorded hitter](footvolley-action.webp) / [champion](footvolley-champion.webp) |

Full general regression:96/96Node/PHPtests PASS (`suite.json`). The final zero-time champion camera, futnet recorded-toucher labels and kit-caption refinements followed the beginning of that long suite; dedicated physical/labels checks and fresh real-browser captures cover these final changes.

## Final MP4 results and software-render limit

Actual UI first-round part at1.3×: car portrait1080×1920and isolated1v1futnet landscape1920×1080both produced8H.264frames at60fps +48kHzmonoAAC. Both decode cleanly and have nonzero measured audio (car−25.882880dB RMS; futnet−52.114840dB RMS). These are0.133333scontainers from a requested0.12sbounded excerpt, not full movies. Original supersampled render quality was preserved. Probe and browser JSON files record the exact scopes.

The mixed2v2futnet browser sequence passed both covers, champion rendering and the actualRaphinha action label, but its MP4 wait reached240seconds on SwiftShader. The isolated1v1test used a600second watchdog and logged every real frame through successful mux/audio verification; the shared export code was unchanged. Larger/full-length/software/mobile render performance is not certified by this bounded transport check.

Final focused penalty/standalone browser (`penalty-standalone-browser.json`): both fixture sides use the selected goalkeeper and first taker;10league kicks; standalone foot tennis and bowling both prepare and render without page errors. The initial identity assertion incorrectly assumed the first selection card was the fixture home side; it was corrected to compare both teams by the drawn fixture IDs, preserving actual home/away order. [Selected keeper scene](penalty-selected-keeper.webp).

Reproduction: `node tests/run-all.cjs`; `node tests/competition-sports.cjs`; `node tests/competition-labels.cjs`. Optional software browser checks: `FIELDS=carball node tests/browser-competition-sports-polish.cjs`, `node tests/browser-competition-sports-export.cjs`, `FIELDS=penalties node tests/browser-competition-delivery.cjs`. Set `PLAYWRIGHT_MODULE` when Playwright is installed elsewhere; `ARTIFACT_DIR` controls the output directory.
