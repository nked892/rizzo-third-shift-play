# The Rizzo
### Third Shift

First-person, found-footage, in-browser horror. You're the 3rd-shift maintenance engineer at the Rizzo Center
in Chapel Hill, working Christmas Eve. Clock in at the loading dock, close two work orders in McLean, then get sent over
to the old DuBose house. Something is standing in the hall. And something in the sewing room is singing.
At 6:51 on Christmas morning you hand your radio and keys to Dee at the front desk, and the power goes out on the walk back.
Get the lights back on, clock out at 7, and walk out into Christmas morning.

## Run it
```
# from the folder that holds index.html (the play build or the source tree; no build step)
npx serve -l 8123 .
```
Open http://localhost:8123/ in Chrome. Click to start (captures the mouse). Headphones recommended.
Everything is local: no network, no API keys. (Three.js is vendored in `vendor/`.)

## Controls
WASD move · mouse look · SHIFT run · E use / HOLD E for repairs · SPACE blink (hold to keep eyes shut) · F flashlight · ESC pause
Q or RIGHT MOUSE (hold, next to a closed door): peek through the crack. 173 can't move while you see it through the gap; E throws the door open.

## The shift
1. 10:58 PM, Christmas Eve, loading dock. Clint, the chief engineer, is waiting at the time clock, smoking, and he is not happy:
   he's been here since six and had to cover second shift. He hands off the building, grumbles, and walks out the employee-lot door.
   Once he's gone, clock in at the time clock (hold E).
2. Maintenance office just inside the dock: take the radio + flashlight. Dee (night audit) radios in two tickets.
3. WO-4471: McLean guest pantry ice machine leak: pull the panel, clear the drain, mop.
4. WO-4472: Stair B landing light: grab a ballast from the shop shelf, drop the lens, swap the ballast.
5. Dee: the DuBose Suite rang the desk, but nobody's booked. Get the DuBose key from the shop key cabinet.
6. McLean hall → terrace → DuBose side door. Something is on the stair-hall balcony. Check the suite. Power drops.
7. The statue only moves when unobserved. Reset the breaker in the butler's pantry; get back across the terrace into McLean.
8. 2:41 AM, Christmas. You come to in the shop (you sat down "a minute"). WO-4473: low-temp alarm in the DuBose sewing room (back hall, behind the front stair). Somebody humming on the house line.
9. Sewing room: the singing stops when you walk in. Ice cold (frost, breath, muffled sound). Open the radiator valve. A brief cry, far off. Then voices from the bar next door.
10. The bar is empty: a glass, a pulled-out stool. Doors slam behind you; the bar door bangs open. The statue is in the room when you turn around.
    Slip past it into the back hall (the linen closet there is a hide spot: shut the door and it pounds, then backs off; hold Q / right mouse to peek).
11. Back to McLean with it following. WO-4474: Room 117 PTAC (no heat): pull the cover, clean the filter, reset. Shut doors buy time.
12. 117 has heat. Dee asks you to come up to the front desk. 6:51 AM, Dec 25: the lobby (off the west end of McLean hall).
    Dee is at the night-audit station. Turn in your radio (radio tray) and your keys (key drop) — hold E on each. Merry Christmas, both ways.
13. The second you step out of the lobby into McLean hall the whole building loses power. The lobby doors swing shut and lock behind you.
    No radio, nobody to call. 173 is in the hall, the lights surge and flicker, doors bang open and shut on their own, and the lullaby is back.
14. Get to the shop (still unlocked): EMPLOYEES ONLY door → service corridor → dock → maintenance office. Shut the shop door — it can't get through.
    In the dark it only freezes when your flashlight or a flickering light is on it.
15. Reset MDP-1, the McLean main breaker on the shop's east wall (hold E: pump the charging handle, then push CLOSE). Lights, hum, silence. It's 7. Not the end yet.
16. Clock out at the dock time clock (hold E; the swipe only takes now, not earlier in the night). The dock goes completely dark,
    your flashlight dies, and the lullaby starts again. No statue this time. Just the dark and the humming.
17. The employee-lot door unlocks and Chris, the day-shift engineering supervisor, comes in with a flashlight (tall, short black hair, oatmeal cardigan
    over his work shirt, "Chris" name patch). The power comes back. He says you look pale as a sheet, tells you to go home and get some sleep, mentions something
    on the radio about a containment breach at a research lab out in Triangle Park ("probably a bunch of hoopla"), and wishes you a Merry Christmas.
18. Walk out the employee-lot door into the parking lot. Frost on the windshields, the sodium lights clicking off, birds. Look east and watch the sun come up
    over the trees. End of shift.
Checkpoints: power-out (A), breaker (B), after the slam in the bar (E), back in McLean for WO-4474 (F), the blackout just outside the lobby
(G: retries the chase, not the conversation), and clock-out after MDP-1 (H: dock lit, clock-out objective). Restart shift reloads (Clint plays again).

## Night two (Christmas night)
Finish night one and the title (and the end card) offer **Night 2**. Same building, same job, a full shift: 10:58 PM Dec 25 to 7 AM Dec 26.
1. 10:58 PM, loading dock. Clock in, grab the radio. Dee has three guest calls before midnight.
2. WO-4481: Room 117 toilet clogged to the rim. Plunger from the shop (by the wet vac); hold E to plunge, then flush to test.
3. 12:52 AM. WO-4482: the DuBose Suite TV is all snow. Check the cable box, switch the input to HDMI 2, tighten the loose coax.
   Picture's back... then it goes to snow on its own and hums at you.
4. Lady DuBose's portrait hangs over the library fireplace. Her eyes follow you. Look away and she isn't quite where she was.
5. 2:47 AM. WO-4483: no hot water in 117. Dee buzzes open MECH 1, the boiler room off the dock's west wall (by the time clock).
   Low-water cutoff tripped: open the feedwater valve, press RESET, the burner lights... and the bulb pops.
6. 4:16 AM. WO-4484: low temp in the DuBose library, damper left open. The painting is empty. Close the damper and she steps out:
   she drifts slowly while you watch her and quickly when you don't. Back out of the house and shut a door on her. (Checkpoint N2D.)
7. 6:57 AM. Clock out at 7 (checkpoint N2H). Clint comes in through the lot door, still sore about the double, and he is not ready for any
   stories: go home, get some rest. Walk out into the lot. End card: Tape 2.
No 173 on night two. Lady DuBose's portrait is an original procedural painting generated in code (`src/portrait.js`); no photo is used.

## Credits / licensing
- SCP-173 concept from the SCP Wiki (https://scp-wiki.wikidot.com/scp-173), CC BY-SA 3.0. Fan work.
- The statue here is an original design (not the original sculpture). All geometry, pattern textures (canvas-generated) and
  sounds (WebAudio-synthesized, plus Dee's generated radio voice) are original and created in code. No assets from any other game.
- Realistic pass: surface textures (brick, wood, plaster, carpet/paper fibre, concrete, asphalt...) and the reflection HDRI are CC0 from
  Poly Haven and ambientCG; every asset and link is listed in `CREDITS.md`. Graphics quality (Low / Medium / High) is auto-detected and
  can be changed on the title screen (saved in localStorage; `?q=low|medium|high` overrides).
- Real 3D models: furniture and fixtures (armchairs, dining chairs, bar stools, nightstands, consoles, chandeliers, hanging lanterns,
  potted plants, lamp posts, wall packs, condensers, dock lights) are CC0 Poly Haven models, meshopt + WebP compressed in `models/1k` (High) and
  `models/512` (Low / Medium); the old primitives stay as invisible colliders, so gameplay is unchanged. `?nomodels` falls back to the primitives.
  Drive-in trees are generated at load by ez-tree (MIT) with CC0 bark and original leaf cards. SCP-173 and the portrait stay original geometry.
  First load is about 10 MB (Low), 12 MB (Medium) or 30 MB (High).
- Night-one opening: a skippable drive in from Meadowmont Lane (divided boulevard, entrance sign, brick gatehouse) up DuBose Home Lane past the
  big lot, Loudermilk Hall (left), the DuBose Home, then McLean Hall (left) and the hotel's south portico and east wing, round to the loading dock (`src/drive.js`). Layout from the Rizzo
  Center directions / property map, aerial and street-level survey; DuBose details from its National Register nomination. The dock location
  is unconfirmed: `DOCKS` in `src/drive.js` holds two candidates (`?dock=a` hotel north service area, default; `?dock=b` stable yard). `?nodrive` skips it.
- Dee's voice: synthetic, generated offline with Piper TTS (voice `en_US-kristin-medium`, trained on public-domain LibriVox
  audio). Radio lines are radio-processed; her in-person lines at the front desk use a light room treatment instead (no radio hiss).
  Not a recording or clone of any real person. Files in `audio/dee/` (d* = radio, l* = in person), map in `src/dee-lines.js`.
  Dee in the lobby is a stylized figure built from simple shapes, not a likeness of anyone.
- Clint's voice: synthetic, generated offline with Piper TTS (voice `en_US-joe-medium`, CC0 dataset), with a light in-person dock-room
  treatment (not radio). Not a recording or clone of any real person. Files in `audio/clint/`, map in `src/clint-lines.js`.
  Clint on the dock is a stylized figure built from simple shapes (heavyset, bald, blue short-sleeve work shirt, black pants, cigarette), not a likeness.
- Chris's voice: synthetic, generated offline with Piper TTS (voice `en_US-john-medium`, public-domain LibriVox dataset), pitched down 4 semitones
  (formant-preserving) for a deep grumble, with an in-person dock-room treatment (not radio). Not a recording or clone of any real person.
  Files in `audio/chris/`, map in `src/chris-lines.js`. Chris is a stylized figure built from simple shapes, not a likeness.
- DuBose showpiece (Medium / High): the DuBose interiors are an original Blender-built model with Cycles-baked lightmaps + AO and
  per-room reflection probes (`src/showpiece.js`, assets in `showpiece/`). Baked light follows each room's lamps, so blackouts and the
  haunt flicker still play; the flashlight stays dynamic. Low and `?noshowpiece` use the original DuBose geometry. Gameplay is unchanged.
- Immersion: surface footsteps (wood, marble, carpet, tile, concrete, asphalt, brick), room ambience beds (guest HVAC, the old house
  settling and radiator ticks, boiler rumble out back, wind outside) with positional one-shots, head bob + idle breathing sway (HEAD BOB
  toggle on the title / pause screens), spring-hinged doors that latch when shut, and a stuttering flashlight under 20 % battery.
- The Rizzo Center is a real place; layout is a compressed, inspired-by interpretation. Not affiliated or endorsed.
- Three.js (MIT), see vendor/THREE-LICENSE.

## Dev
- `node shoot.mjs "http://localhost:8123/?shots" '<json>'`: screenshots from given positions.
- `node walk.mjs`: headless end-to-end test of the whole shift (Clint → clock-in → WOs → DuBose → death/retry → breaker → sewing room haunt → slam → death/retry E → hide/peek → McLean WO-4474 → death/retry F → 6:51 front desk → radio + keys → blackout → death/retry G → chase → MDP-1 → clock-out (early clock-out refused) → blackout + humming → Chris → walk out into the sunrise → end card).
- `node clint-test.mjs`: focused test of the 10:58 opening (Clint on the dock, clock-in held, grumble, exit through the lot door, clock-in opens, 7/7 takes voiced). `SHOTS=1` writes `screenshots/clint-*.png`.
- `node ending-test.mjs`: focused test of the 6:51 ending (desk state, turn-in, Merry Christmas, blackout threshold, no answer from Dee, flicker + song, fair-bot run, MDP-1 is not the end, clock-out, full blackout + humming, Chris (look, 7/7 voiced lines), lot door, sunrise, end card, checkpoint G retries). `SHOTS=1` writes `screenshots/ending-*.png`. `URL=` picks the server.
- `node drive-test.mjs`: the drive-in opening plays from the title button (captions, HUD hidden), hands off to Clint on the dock, ignores input in the first second, skips on any key / click after that; restarts skip it.
- `node audit-dump.mjs /tmp/a.json [night]` + `python3 audit-check.py /tmp/a.json`: prop-placement audit (`?audit`).
- `node voice-fallback-test.mjs`: every mp3 404s: radio lines squelch; Clint, Dee in person and Chris show subtitles only, with no radio hiss and no soft-lock.
- Night one: Lady DuBose's haunt is audio + atmosphere only: an original synthesized hummed lullaby (not any existing song/carol), a single short distant cry, cold, an empty bar, slamming doors. Nothing is shown. The same lullaby follows 173 during the 6:51 blackout, and plays once more in the dark after you clock out.
- Night two voices (`audio/n2/`, map in `src/n2-lines.js`): Dee = Piper `en_US-kristin-medium` (radio-processed), Clint = Piper `en_US-joe-medium` (in person). Synthetic; not recordings or clones of anyone. Lady DuBose's hum is an original synthesized tune.
