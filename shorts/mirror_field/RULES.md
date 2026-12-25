# RULES.md — `mirror_field`

1. **R1 — User Visual Quality Mandate (Zero Flat Boxes / Zero Stick Cards):**
   - Full custom 3D textured characters (`char3d.ts`): sculpted 3D heads, noses, ears, eyelids, irises, animated lips/teeth, woven cotton/khadi/tweed `fabricPair` garments with `bumpMap`, draped gamcha, twisted pagdi turban, bandi vest, sculpted hands/sandals, and real directional 3D shadows. Zero 2D stick-limb cards.
   - Zero bare flat boxes or untextured fills anywhere in the 5 3D sets: every ground plane, wheat stalk, wood-framed tilted mirror, woven jute charpai, mud-plaster thatch hut, broken barbed-wire fence, crow-topped burlap scarecrow, yellow bulb + hammered tin bell, wild boar, bird, neem tree, and realistic FBM/layered cloud bank carries rich CanvasTexture/PBR relief & rounded geometry.
2. **R2 — Exact 1.70x Louder Hindi Voiceover & Hinglish Captions:**
   - Prepped via `voice_prep.py` at exact `--speed 1.70` (`42.085 s` spoken, padded cleanly to `42.233 s = 1267 f` @ `30 fps`), transcribed with Whisper `medium` across the full duration (`226` words `0.00..42.01 s`), mapped 1-to-1 to Roman Hinglish single-word cards in `Montserrat ExtraBold` at `y = 1344` (`70%` height).
   - Mixed with real CC0 SFX & warm folk acoustic nylon guitar/piano BGM from `rajneeshchaurasiya111-jpg/audio-file` (`--music-lu 20 --duck-db 8 --target -14 --ceiling -1`, post-mix `-14.1 LUFS`, `TP <= -1.5 dBTP`).
3. **R3 — Camera, Contacts & Strict Contract Compliance:**
   - `10` hard cuts (`<= 12`), dynamic word-anchored pushes/glides (`STILL <= 8%`), `fov 76°..96°`, zero faces inside `67–75%` subtitle band, `Math.floor` on frame indexing, `NeutralToneMapping`, `DOF = none`.
   - `checks.ts` validates camera metrics, planted feet (`0 px` slide), hand-to-prop touches (`<= 1 cm`), and character-to-character/prop capsule clearances on all `1267` frames.
4. **R4 — Stop 3 Approval Gate & 20-Shard GitHub Render:**
   - Render Stop 3 set stills (`540x960` + `1080x1920`) across all 5 sets + CIELAB audit + contact sheet on GitHub Actions and wait for explicit user approval BEFORE launching the 20-shard parallel final render (`render-parallel.yml`).
