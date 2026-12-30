# Typical faces (V453)

Faces for players nobody has a picture of (`assets/faces/blend/00-31.webp`). Each is the mean of nine portraits of similar complexion, so it is nobody's likeness.

1. `lay.cjs` lays every portrait on the same eyes, nose, mouth and chin (`player-faces.js` `preparePortrait`) in a browser.
2. `blend.py` picks calm, evenly lit, front-facing portraits and averages them: four complexions, five clean-shaven and three bearded each. It also writes the skin and beard values used in the `BLEND` table of `player-faces.js`.
3. `finish.py` clears the forehead shadow and draws clean irises and lids.

Paths at the top of the scripts point to a working folder and have to be set first.
