# Strato Rush

A single-player arcade flight game. The first gate is straight ahead, then the course bends through a channel. Fly through twelve gates in order. Missing one adds five seconds and lines up another attempt. Drone Hunt times twelve moving targets. Free Flight removes objectives. The flight deck switches biomes and weather. Switching worlds resets the run.

## Rendering plan

Three.js draws a local grid of terrain with four detail levels. The route carves a low corridor through ridged noise. Vertex altitude, slope and noise set rock, grass and snow coverage. The water shader moves two scales of generated texture. Cloud banks use overlapping camera-facing sprites baked from density samples. Wind moves the banks and affects lateral motion. A simulated weather cycle controls coverage, fog, precipitation and lighting.

## Performance and next tests

The 60 FPS goal allows 16.7 ms per frame. Adaptive mode scales the drawing buffer and reduces cloud layers under load. Flight updates subdivide long frames. Test a full run on desktop and mobile GPUs in each weather preset, comparing CPU and GPU times and the slowest 1% of frames. Prioritise instancing cloud particles and gates, then move tile generation to a worker if tile boundaries cause spikes. Test a half-resolution volumetric ray marcher with temporal accumulation on high-end GPUs before replacing the current cloud approximation.

## Phase two

Gate Race uses three course-following pilots with different speeds, lanes and passing rhythms. Rank compares longitudinal progress. The five-second miss penalty also advances the opponents. Run `node verify.mjs` to check gate alignment in every world.

The hangar stores paint and airframe preferences in this browser. Swift balances speed and response, Comet favours acceleration and speed, and Kite turns fastest. Turning adds drag, banking costs lift and diving adds speed. Boost needs 27% charge to restart after depletion. C toggles a first-person view with an instrument overlay.

High quality marches up to 32 samples through a noisy 3D cloud layer in the sky shader. Adaptive starts with 14 and switches to baked billboards below 76% resolution. The sky pass does not composite clouds over opaque terrain. Trees and buildings are instanced per tile and decorative. Collision uses terrain and sea level. The 60 FPS target remains unverified.

## Phase three

Landing Challenge starts on final approach to Runway 36 in each biome. Pitch assistance targets a point 170 metres beyond the threshold. Use A/D to trim lateral drift, G to deploy gear and B to brake after touchdown. A successful stop earns 120 credits. Free Flight also supports manual landings at the same strip south of spawn. The tower and buildings are scenery only. The game uses simplified handling intended for entertainment.

Finish a gate race for 140 to 260 credits depending on rank or a drone hunt for 220. In Hangar, Fleet upgrades has three levels per category costing 100, 200 and 300 credits. A level adds 5% boost speed, 5% turn rate or 10% recharge rate. Progress is local to the current browser and site.

The cockpit renders in a second 3D pass with instrument texture updates when telemetry changes. A raycast on the three switches handles direct interaction. The weather cycle uses simulation time. Time of day can cycle or stay fixed at day, sunset or night. Storms include visual lightning and delayed synthesized thunder when audio is enabled.

## Phase four

The Championship button starts a separate three-event season. Island Arrival and Ember Patrol award up to 100 points each based on elapsed time. Frost Grand Prix awards 100, 85, 70 or 55 points based on placement. Finishing an event unlocks the next one. Resetting a completed season retains the all-time finish count, aircraft condition and upgrades. Standalone flights do not advance the series.

Each aircraft has separate condition. Drone contact costs 20%, clipping a gate costs 15% and a crash costs 35%. Damage reduces boost speed and recharge. Repair in the hangar between flights at no credit cost.

A seeded waterfront district west of the course has building collisions, roads, 110 animated vehicles and nighttime lights. The roads and traffic are decorative. General terrain streams from a module worker, with a synchronous initial patch and main-thread fallback. Four billboard batches handle near clouds. Adaptive settings reduce visibility ranges, lighting and surface detail under load. The lightweight fallback omits celestial details and volumetric sky sampling. Use High to retain those effects.

Run node verify.mjs to verify progression, airframe condition, tile seams, runway checks and rival paths. Hardware GPU profiling is still needed for the 60 FPS target.

## Phase five

Cargo Routes offers three airport pairs. The second runway is 5.4 km north of the first in each world. A second waterfront district connects by bridge to the original district. Bridge traffic is decorative. Runway starts follow a marked taxi curve at a speed controlled by the player. Hold Shift or the touch power control and pull up at 170 km/h. In flight, heading and altitude assistance help follow the delivery corridor. Use G to retract gear after liftoff and deploy it for final approach. B applies brakes after touchdown. A missed destination ends the assignment.

Each successful delivery rotates that route's assignment. Bonus conditions are full hull, staying below 30 degrees of bank, and meeting an aircraft-specific time limit. The delivery log tracks personal bests and earnings in local browser storage. Cargo is independent of Championship progress.

The showroom reuses the game renderer and aircraft geometry. Drag to orbit and scroll to zoom. Paint and aircraft selection use the same persistent settings as Hangar. The water shader combines animated normal layers, reflections and sun glitter. Terrain uses slope-sensitive texture coordinates and multiple noise frequencies. These remain procedural renderings. The simplified adaptive fallback uses fewer texture samples.

## Phase 6 · Rendering performance

The sky has a separate resolution budget. Gate meshes share batched geometry, rain runs in one GPU batch, and cockpit gauges draw directly on the overlay. Settings includes an optional frame monitor. Pause to inspect frame time, draw calls and triangles.

### Storm benchmark

Chrome ANGLE NVIDIA L40S-2Q, 1363 × 936 viewport, 40% internal scale, Kestrel Isles, Kite, chase camera. One six-second sample per case after 2.2 seconds of warmup. Simulation advanced by 1/60 s per rendered frame. FPS uses wall time. The chase test preceded the final cockpit overlay change.

| Mode | FPS before → after | JS ms before → after | Draw calls | Triangles |
| --- | --- | --- | --- | --- |
| Free Flight | 5.1 → 7.1 | 2.4 → 1.4 | 32 → 33 | 19,826 → 13,530 |
| Gate Race | 4.0 → 6.0 | 1.9 → 1.4 | 89 → 40 | 28,482 → 22,042 |

The 60 FPS goal remains open. With WebGL drawing disabled the preview ran at 9.2 FPS before and 7.4 FPS after, so this environment limits the comparison. Repeat on physical desktop and mobile GPUs with longer runs and capture the 95th percentile frame time, including camera switches and chunk boundaries.

## Phase 7

Smooth, Responsive and Cinematic use exponential quaternion tracking in aircraft-relative space. Cockpit view stays aligned to the aircraft. The arcade model integrates roll and pitch rates with speed-dependent authority, thrust lag, turn drag and separate flight path pitch. Patrols use bounded acceleration and velocity with wind drift and lean.

The worker prioritizes nearby tiles and generates a 13 × 13 grid outside the central 5 × 5 region. Shared edge anchors match the 49 × 49 grid. Volumetric sky rendering blends jittered samples using rotational reprojection and rejects stale frames. Balanced runs at 88% scale. The optional FPS monitor adds GPU timing on supported browsers in the pause screen.

Run node verify.mjs for simulation regressions. Test a sustained race on physical hardware before claiming 60 FPS. A short adaptive preview sample showed 6.5 FPS at 40% scale and 30 ms GPU time.

## Phase 8 · Fleet

The 17 supplied models replace the three previous player aircraft. The visual selector uses plan views generated from the same meshes. Hangar supports drag, wheel zoom, original paint and four tints. The previous three hull slots map to the first three aircraft. Use Settings for repairs. The selected aircraft and paint persist locally.

Imported meshes use a common orientation, arcade scale, simplified geometry, regenerated normals and compressed base colour textures. Other source material maps and source animations are omitted. The 3 helicopters animate their main blades. B toggles hover in Free Flight, Drone Hunt and Gate Race. W and S control vertical motion and A and D turn. Cargo and landing keep the shared runway rules. The cockpit and damage system are shared. Stats are game balancing values.

The fleet binary format uses gzip around a JSON header line and one record per material group. Each record contains signed 16-bit XYZ at 3000 units per metre, half-float UVs, 32-bit triangle indices and an optional WebP payload. The header stores vertex and index counts, image byte length, linear colour and rotor pivot. AI proxy files contain raw signed 16-bit triangle positions. Run node verify.mjs to check payloads and simulation.

## Phase 9 · South Africa

Choose the flight area above the mode selector. Cape Town opens by default. South African regions offer Free Flight and Helicopter Rescue. The three original procedural worlds keep their courses, championships, runways and cargo jobs. A map-edge warning appears before an automatic turn inward.

Each region uses a 513 × 513 signed elevation grid over 16.2 km, a 4096 × 4096 shaded land-use and road texture, and instanced buildings simplified to oriented footprints. Elevation and road data are packaged snapshots. Heights absent from OSM are estimated. See dist/za/credits.html for attribution, extract dates, coordinate frames and database links. The geographic layers load on demand.

Q and E adjust the fixed-wing speed governor in Free Flight. The model uses a density-dependent lift ceiling, gravity, induced drag, power lag, bank-dependent turn rate and auto-trim. Course modes retain boosted steering. Shared panel geometry has class-dependent frames, gauges and flight readouts. Engine sounds are synthesized. Wing animation uses estimated trailing edges. Real aircraft flight envelopes, exact interiors and full six-degree-of-freedom dynamics are outside this approximation.

The helicopter rescue mode selects the MD 500 if needed. Fly to the pickup, press B at the hover prompt and use W/S to settle between 12 and 68 m above the target surface. Stay within 85 m at under 5 m/s for three seconds. Press B to depart and repeat at the destination for 350 credits. Tests cover each straight route's clearance at the initial flight height, hover gating, grid decoding, aircraft dynamics and previous mission regressions. End-to-end performance at 60 FPS still needs physical-device validation.

## Phase 10 · Airport approaches

Select Cape Town International, O.R. Tambo or Wonderboom in the area menu. Switch from Free Flight to Land using the mode arrows. G deploys gear, A/D correct the assisted approach and B brakes after touchdown. Stopping on the strip earns 120 credits. The guided approach is a game mechanic shared across the fleet.

Six regions now use 1620 × 1620 Sentinel-2 surface textures, OSM-based groves, and 650 road segments per region with simulated traffic. Groves use instancing and distance thinning. Traffic updates at reduced rates, and terrain and building LOD changes are checked after 60 m of movement or a graphics tier change. Static maps are snapshots. Live weather requests the selected South African region centre from Open-Meteo every 15 minutes. Unavailable or stale reports fall back to simulated weather and retry after two minutes.

## Hangar and flight instruments

The lobby uses a fixed hangar illustration based on the supplied menu art. The aircraft specification card and 3D showroom reflect the equipped aircraft. Rank advances every five finishes. Flight records are stored locally.

C cycles cockpit, unobstructed first person and chase view. H toggles the HUD. Camera preferences persist on this device. The cockpit and clear view share a flight display. The yellow diamond on the moving map marks the current objective or a nearby landmark. The lower strip tracks progress in races and rescues, approach distance when landing at a mapped airport, and boost in free flight.

The cockpit renderer caches the frame and console for each active aircraft and screen size. Live gauges and the flight display are drawn independently of WebGL resolution. The 17 layouts are stylised interpretations for gameplay. They are not exact cockpit replicas.
