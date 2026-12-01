# V277 — Ayak Basketbolu / Foot Basketball

`footbasket.html` is a new standalone Fun Arena mode and a weekly analysed-match tab. It reuses existing footballers, real-head lookup/fallbacks, kits, football animation/contact IK, BallAero, weather, ResultCard, device/speed controls and VideoCore. No new model pack or external dependency.

## Controls and turn format

| Players per side | Automatic attempts per player | Attempts per side |
|---|---:|---:|
|1|5|5|
|2|2|4|
|3|2|6|
|4|1|4|
|5|1|5|

Team squads or independent players from any installed club, national squad, star/icon/legend list are selectable. Keeper/bench/unavailable entries remain selectable and labelled. Choose shirt numbers, kit club and home/away/third variant. Arrow buttons reorder shooters. Attempts per player can be changed to1–5.

Short/about4.8m, long/about7.5m or mixed distances;2/3points by distance or1per basket; automatic/chip/instep technique. In mixed pairs, each player receives one short and one long attempt. Fixed chip/instep selections are honoured. Equal totals draw. The format is a football shooting challenge, not a claim of an official competitive foot-basketball rulebook.

Clear/rain/snow; three camera views; portrait1080×1920and landscape1920×1080;21video speeds1.0–3.0×; device profile, sound and cancellation. Editable scenario code and **New scenario** button preserve chosen players/attributes and sample a new physical attempt sequence. A different score is possible, not guaranteed.

## Physics, appearance and data

Shared BallAero advances at240Hz. The basketball opening is45cm; rim top3.05m, backboard bottom2.90m, backboard1.8×1.05m. Sphere/torus, board, padded support and finite fence contacts are recorded. A basket requires a downward passage through the opening followed by the entire ball clearing the rim before any ground bounce. A rebound back out does not score. Airborne balls beyond a fence are not teleported inside. Wet/snow surface response comes from the existing aero module.

Available footballer control/passing/finishing and role/rating priors shape aiming error. Targets are chosen once and simulated; outcomes/winners are never searched or forced. Bank aiming uses a mirrored target with board restitution. The final30seed/240attempt physical matrix recorded122baskets,16bank attempts/7bank baskets and39rim-assisted baskets. These are observations, not quotas.

Outdoor rubber court with procedural grain, painted lines/key, two hoops/glass boards/flexible rope nets, fences, benches/light poles and the existing football crowd/sky. Active shooter name, attempt count, real contact/point feedback, score and next shooter. Actual winner gathering/celebration and shared logo/competition result screen preserve side order. The HUD uses its own reusable CPU Canvas layer to keep lettering clean when composited with WebGL.

Original short rim/board impacts; existing game kick and crowd audio, silent ambient buffer. No added room/fan loop. Weekly fixtures pass home/away IDs, current XI/bench, competition identity and language through the existing extras path. DuelAnalysis explicitly labels this as an uncalibrated entertainment model. Scenario changes do not alter the participant analysis signature or the original weekly payload. Source roster/private data and11v11forecasts were not edited.

## Verification stages

- `suite.json`:97/97general Node/PHPchecks passed. The new mode's final bank aim/full-ball clearance/dimension refinements and HUD isolation followed the start of that long suite; `physical-rules.json`, `shot-matrix.json` and latest bank captures cover those final changes separately.
- `browser-matrix.json`: six camera×orientation views, all1–5participant selectors,10actual selected actors in a five-player snow scene, mixed Messi/Ronaldo singles, kit selection,21speeds,TR/EN and standalone foot tennis/bowling compatibility. No page errors.
- `weekly-contact-export.json`: weekly XI import; row reordering; a selected natural goalkeeper wearing custom77and an away kit; measured shared contact IK error0; actual new code with unchanged analysis and unchanged weekly-source hash; live audio and actual1.3×UI MP4. The report stores the source digest rather than duplicate squad payloads.
- `mp4-probe.json`: bounded0.065s source excerpt becomes3H.264frames at60fps after1.3×resampling,1080×1920plus48kHzAAC; container0.064s due audio padding. Decode and nonzero audio passed (−36.179108dB RMS). The code/player pipeline and original export supersampling were used. This transport check preceded final bank/dimension/HUD presentation polish; those have fresh physics and latest real scene captures.
- `final-bank-browser.json`: final actualYunus Akgün bank shot, board contact then full downward basket; score changes only after clearance. Final Turkish lettering checked visually.

Limits: Chromium/SwiftShader is not physical Windows/Safari/mobile certification. A bounded MP4 is not full-length movie or device-performance certification. Main push does not deploy Hostinger.

## Actual screenshots

[Final basket](basket-portrait.webp) · [Bank contact](bank-contact.webp) · [Landscape](basket-landscape.webp) · [Five shooters in snow](five-snow.webp) · [Kick contact in rain](contact-rain.webp) · [Result](winner.webp)

The screenshots are compressed WebP copies of actual browser renders; they do not represent MP4 compression settings.

## Hostinger overlay

Upload the ZIP in this folder to `public_html`, extract there and replace matching files, preserving directories. Existing face/kit/data assets stay in place. The overlay supportsV272–V276and contains code only. Check `/build.php`: build277and `filesMatch:true`. Open `/footbasket.html`, Fun Arena or the new weekly match tab. No full model upload is needed.
