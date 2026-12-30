# Supporter sheets (V453)
The people in the stands are flat pictures that turn towards the camera. `bake.js` draws them from our own full-body rig, `pack.py` joins the parts.

1. Open an 11v11 studio page and evaluate `bake.js` in it six times, with `ROW_` replaced by 0…5 (one supporter type each). It returns the colour and the mask sheet as PNG data URLs.
2. Save them as `color0.png … color5.png` and `mask0.png … mask5.png` in one directory.
3. `python3 tools/crowd-bake/pack.py <that directory> assets/crowd`

Sheet: 6 types × 3 view angles down, 18 poses across, 128×192 pixels a cell. Mask: red = club cloth, green = skin, blue = hair, red+blue = club scarf.
The faces are drawn (those of a match official in our rig), never a player's or a real person's.
