# Credits — third-party assets (realistic pass)

All surface textures and the lighting HDRI below are **CC0 1.0 (public domain)**. They were downloaded at 1K, then
resized / repacked locally (albedo `_c.jpg`, OpenGL normal `_n.jpg`, ARM = AO·roughness·metal `_r.jpg`) into `tex/1k/` and `tex/512/`.
Carpet, wallpaper and stripe *patterns* are original designs drawn in code and laid over the CC0 fibre / paper detail.

## Poly Haven — https://polyhaven.com (CC0 1.0, https://polyhaven.com/license)
| file in tex/ | Poly Haven asset |
|---|---|
| oakfloor | wood_floor — https://polyhaven.com/a/wood_floor (plank floors: lobby, DuBose rooms) |
| marble | marble_01 — https://polyhaven.com/a/marble_01 |
| pine | kitchen_wood — https://polyhaven.com/a/kitchen_wood |
| mahogany | rosewood_veneer1 — https://polyhaven.com/a/rosewood_veneer1 |
| darkwood | dark_wood — https://polyhaven.com/a/dark_wood |
| brick | red_brick_03 — https://polyhaven.com/a/red_brick_03 |
| concrete | concrete_floor_worn_001 — https://polyhaven.com/a/concrete_floor_worn_001 |
| cmu | concrete_block_wall — https://polyhaven.com/a/concrete_block_wall |
| vct | interior_tiles — https://polyhaven.com/a/interior_tiles |
| bathtile | long_white_tiles — https://polyhaven.com/a/long_white_tiles |
| plate | metal_plate — https://polyhaven.com/a/metal_plate |
| rust | rusty_metal_02 — https://polyhaven.com/a/rusty_metal_02 |
| asphalt | asphalt_02 — https://polyhaven.com/a/asphalt_02 |
| pavers | rectangular_paving — https://polyhaven.com/a/rectangular_paving |
| leather | brown_leather — https://polyhaven.com/a/brown_leather |
| plaster | painted_plaster_wall — https://polyhaven.com/a/painted_plaster_wall |
| ceiling | white_plaster_02 — https://polyhaven.com/a/white_plaster_02 |
| ceiltile | ceiling_interior — https://polyhaven.com/a/ceiling_interior (T-bar grid added) |
| wornwood | wood_floor_worn — https://polyhaven.com/a/wood_floor_worn |
| paintconc | painted_concrete — https://polyhaven.com/a/painted_concrete (stains filtered out for guest-side trim) |
| slate | roof_slates_02 — https://polyhaven.com/a/roof_slates_02 (drive-in roofs) |
| grass | leafy_grass — https://polyhaven.com/a/leafy_grass (drive-in lawns) |
| leaves | brown_mud_leaves_01 — https://polyhaven.com/a/brown_mud_leaves_01 (drive-in woods) |
| env/hotel_room_1k.hdr | hotel_room HDRI — https://polyhaven.com/a/hotel_room |

## ambientCG — https://ambientcg.com (CC0 1.0, https://docs.ambientcg.com/license/)
| file in tex/ | ambientCG asset |
|---|---|
| carpet_hall | Carpet013 — https://ambientcg.com/view?id=Carpet013 (detail under an original burgundy/gold lattice) |
| carpet_room | Carpet012 — https://ambientcg.com/view?id=Carpet012 (detail under an original navy/gold trellis) |
| damask | Wallpaper001A — https://ambientcg.com/view?id=Wallpaper001A (detail under an original cream damask) |
| stripe | Wallpaper002A — https://ambientcg.com/view?id=Wallpaper002A (detail under an original blue/white dining-room stripe) |
| fabric | Fabric023 — https://ambientcg.com/view?id=Fabric023 |

## 3D models — Poly Haven (CC0 1.0, https://polyhaven.com/license)
Downloaded as glTF at 1K, then re-packed locally with gltf-transform (meshopt geometry compression, WebP textures):
`models/1k/` (High: textures 1024 px, mesh simplified to ~60 %) and `models/512/` (Low / Medium: 512 px, ~30 %), plus `models/lod/` (street_lamp_01, security_light, exterior_aircon_unit simplified to ~8 % for
the instanced drive-in copies). Some are tinted in code. Low quality loads only the larger pieces.
| file in models/ | Poly Haven asset | used for |
|---|---|---|
| ArmChair_01.glb | ArmChair_01 — https://polyhaven.com/a/ArmChair_01 | lobby / McLean wing-back armchairs (tinted navy, tan leather) |
| dining_chair_02.glb | dining_chair_02 — https://polyhaven.com/a/dining_chair_02 | dining + bar chairs |
| ClassicNightstand_01.glb | ClassicNightstand_01 — https://polyhaven.com/a/ClassicNightstand_01 | suite + room 117 nightstands |
| ClassicConsole_01.glb | ClassicConsole_01 — https://polyhaven.com/a/ClassicConsole_01 | dining sideboard, corridor consoles |
| bar_chair_round_01.glb | bar_chair_round_01 — https://polyhaven.com/a/bar_chair_round_01 | bar stools |
| Chandelier_01.glb | Chandelier_01 — https://polyhaven.com/a/Chandelier_01 | shaded brass chandeliers |
| lantern_chandelier_01.glb | lantern_chandelier_01 — https://polyhaven.com/a/lantern_chandelier_01 | DuBose hanging glass lanterns |
| potted_plant_02.glb | potted_plant_02 — https://polyhaven.com/a/potted_plant_02 | lobby / corridor potted plants |
| street_lamp_01.glb | street_lamp_01 — https://polyhaven.com/a/street_lamp_01 | terrace + drive-in colonial lamp posts (instanced on the drive) |
| security_light.glb | security_light — https://polyhaven.com/a/security_light | drive-in wall packs on the buildings (instanced) |
| exterior_aircon_unit.glb | exterior_aircon_unit — https://polyhaven.com/a/exterior_aircon_unit | condensers behind the drive-in buildings (instanced) |
| flood_lights.glb | flood_lights — https://polyhaven.com/a/flood_lights | loading-dock flood lights |
| industrial_wall_lamp.glb | industrial_wall_lamp — https://polyhaven.com/a/industrial_wall_lamp | loading-dock caged wall lamps |
| worn_metal_rack.glb | worn_metal_rack — https://polyhaven.com/a/worn_metal_rack | loading-dock rack (back of house) |
| tex/*/barkoak | bark_brown_02 — https://polyhaven.com/a/bark_brown_02 (texture) | drive-in hardwood bark |
| tex/*/barkpine | pine_bark — https://polyhaven.com/a/pine_bark (texture) | drive-in loblolly bark |

## Trees
- Tree geometry is generated in the browser by **ez-tree** by Daniel Greenheck (MIT, https://github.com/dgreenheck/ez-tree), vendored in
  `vendor/ez-tree/` with its LICENSE (small local edits: import extensions, 32-bit indices, texture/preset loaders stubbed out).
  Species parameters (loblolly pine, bare winter oaks, southern magnolia, boxwood/holly) are original.
- Leaf / needle cards are original art drawn in code (canvas); no leaf textures are downloaded.

SCP-173 and the DuBose portrait remain original geometry; no ripped or commercial models are used.

## DuBose showpiece (Blender-built interiors)
- `showpiece/dubose.glb`: the enfilade hall, library, dining room, stair hall, back hall and sewing room shells and their period detail
  (mouldings, panelling, coffered ceiling, mantels, stair and balusters, windows, drapes, radiators, books, frames, candlesticks) are
  **original geometry** generated by our own headless Blender script (`tools/showpiece/` in the source repo). No photographs or
  reference images are embedded. Compressed with gltf-transform (meshopt, MIT).
- `showpiece/lm_*` / `ao_*`: lightmaps and ambient occlusion baked by us with Blender Cycles from that geometry (original).
- `showpiece/kpine_*` (knotty-pine V-groove panelling) is derived by us from the CC0 Poly Haven pine set listed above (contrast, amber
  varnish, procedural knots and grooves); `showpiece/nero_c.jpg` (black marble) is fully procedural. Both are released CC0.
- Surfaces otherwise reuse the CC0 texture sets above. Footsteps, room ambience, door latches and creaks are synthesised in code (WebAudio).

## Code
- Three.js r187 and its examples/jsm post-processing, HDR loader, GLTFLoader, BufferGeometryUtils / SkeletonUtils and the meshoptimizer decoder (MIT), vendored in `vendor/` (`vendor/THREE-LICENSE`, `vendor/addons/LICENSE`).

## Everything else
- SCP-173 concept from the SCP Wiki (https://scp-wiki.wikidot.com/scp-173), CC BY-SA 3.0. Fan work. The statue is an original design.
- The Rizzo Center is a real place; this game is an unofficial fan tribute and is not affiliated with or endorsed by it.
  Buildings, campus and rooms are original geometry modelled after public descriptions and photos (National Register nomination for
  Meadowmont / the DuBose Home, the Rizzo Center property map and directions). No photographs are used as textures or images in the game.
