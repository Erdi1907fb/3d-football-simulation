# V272 — araba futbolu, düzenlenebilir vuruş sırası ve duran saat

Base: Cloud V271 / `353319f`. Existing car-ball physics contacts, recorded goals, arena/ball scaling, wall driving, boost/jump/dodge, goal replays, sounds and camera choices remain. The physics still decides the score; no goal quota, selected winning seed or teleport rescue was added. Existing real head binaries and player data were not replaced.

## Sürüş ve sıkışma

A driver could reverse while its steering was calculated from its forward bearing; it could also switch forward/reverse at the same angle every frame. Goal targets could keep it in the goal box. V272 uses reverse steering with hysteresis, an explicit exit through the goal mouth, field-clamped planning, progress-based recovery and turn/traction control. A non-attacking teammate is always eligible for last-man coverage; support lanes and aligned approaches let both players participate. Long predicted points inside the goal are not chase targets. Ground/wall speed is bounded without changing goal decisions.

The fixed 30-match matrix is 1v1…5v5 × seeds1…6,60 active seconds, including overtime. Before: longest low-speed goal-area idle49s (2v2 example19.75s); after:0.5s. Final runs:49physical goals,1919contacts across30games, not per-match targets. Additional50matches at120active seconds (1v1/2v2/5v5,seeds101+) measure actual displacement instead of reported speed: longest stationary goal interval0.25s. These are measured regression samples, not a proof for every possible seed. JSON reports are included.

## Kamera, adlar, forma ve kutlama

All three camera choices retain their purpose. The final projection includes the ball and cars in a protected action region, uses the formation bounds as well as the ball, and solves framing continuously rather than jumping in15% zoom steps. Names are shortened and smaller, avoid overlap, and disappear in the close celebration. The temporary whole-car transparency behaviour is removed, so the action does not make the cars disappear.

The actual shared Scene athlete,53-bone full body, kit atlas and identity-checked head runtime replace the independent primitive driver figures. Home/away/third selection applies to both the car palette and the player's full kit; supporters retain their club colours. The winners drift, exit, walk together and celebrate facing their fans, then turn toward the closing camera so their faces and their own supporters can share the shot. The ball is hidden during the final celebration. Only selected drivers' models load; no new model pack was added. Loading/export controls are locked to prevent changes disposing a scene while it is in use; a failed kit load is reported rather than silently exported.

## Vuruş sırası ve Osimhen

Crossbar, free kick and one-on-one shootout expose an editable11-player order, with every squad/bench player including keepers available. Default order still starts with the stronger takers. The order is validated by the engine and continues through11players before cycling. Existing duel/pair rules remain. A shared selector helper exchanges occupied slots: selecting6in3also moves the previous3to6. Penalty orders, the corresponding pair selectors, car drivers and competition outfield/taker selectors share this behaviour; choosing a previously unselected substitute replaces that slot normally.

Victor Osimhen (228296,1998-12-29) already has the correct real head, source `gsnew-2026`. It was verified in the actual crossbar world with the right identity/body; no wrong player's head or duplicate new asset was used. The reported missing head was not reproduced in the verified local run. Browser screenshots and identity report document the tested state.

## Video hızı ve maç saati

Car football now offers1.0–3.0× output speed and a resulting-duration readout. The existing VideoCore scales the same recorded match and sound-event times; changing speed does not generate a new match. The setting is remembered locally.

The engine clock already advances only in `play`. Goal pauses, kickoff positioning and the finale do not consume active match time. Replay HUD now holds the goal's live clock and resulting score throughout the slow-motion clip.3067sampled non-play phase frames in the30-match matrix preserve the clock; replay endpoints must give the same scoreboard. A bounded wall-time guard also leaves room for inactive pauses and the full finale.

## Ücretsiz repo incelemesi

- [RocketSim](https://github.com/ZealanL/RocketSim): MIT C++ simulator; useful for car/ball contacts and prediction, but a full integration would require native/WASM compilation, arena collision assets and adaptation to our variable arenas.
- [RLBot Python example](https://github.com/RLBot/RLBotPythonExample): offline Rocket League bot integration. Reviewed its future-ball targeting and steering example; it requires the original game/framework, so it is not a browser drop-in.
- [Neon Rocket](https://github.com/airope/neon-rocket): browser/WASM car-soccer reference, MIT in its README. Reviewed as an architectural reference, not independently certified by us.

No third-party code or game arena/model files from these repositories were copied into the runtime. The small steering/recovery/presentation changes are original adaptations within the existing deterministic engine, with no new package/large binary dependency.

## Doğrulama sınırı

Full Node/PHP suite: **92/92 PASS** (`full-suite.json`). The final rally-position adjustment was followed by repeated carball rules and30-match recovery/clock tests, plus110driver-versus-car finale separation checks; see the final targeted JSONs. Actual Chromium/SwiftShader browser checks pass1v1/2v2/5v5 ×3camera projection checks, all3kit variants with real heads,5order-selector contexts, and bounded1080p60H.264MP4 excerpts. The same0.6s source excerpt yields36frames/0.6s at1× and18frames/0.3s at2×; both ffmpeg decodes PASS. These excerpt tests are silent; existing shared VideoCore audio-time resampling is retained. [Broadcast](broadcast.png), [high view](high-view.png), [finale](finale.png), [Osimhen in crossbar](osimhen-crossbar.png). Short1080p60MP4 excerpts do not establish full-length match export or physical Safari/phone/GPU performance. Main push is not a Hostinger deployment. No changes to the protected11v11 forecast or player source measurements.
