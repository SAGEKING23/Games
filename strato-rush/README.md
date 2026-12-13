# Strato Rush

[Play Strato Rush](https://strato-rush.vercel.app/) · [Credits](dist/client/za/credits.html)

This Three.js flight game features 17 aircraft, six South African flight areas, gate races, cargo deliveries and helicopter rescues. Live weather uses Open-Meteo and falls back to simulated conditions.

## Missions and progression

Open Missions on the main menu to select Cadet, Pilot or Ace and fly Sky Survey, Cloud Ladder, Courier Dash or Switchback. The game saves difficulty, 12 collectible badges and flight records in the current browser.

The hangar previews the fleet in 3D. In flight, switch views with C and adjust fixed-wing power with Q and E in free flight and missions. Volumetric clouds scale with graphics quality. Select the map, livery, weather and time of day before launch.

## Local flight

Open a terminal in this directory. Use Node 24.

```sh
node verify.mjs
node verify-arena.mjs
node verify-online.mjs
node verify-pilot.mjs
node dist/client/lan.cjs
```

Open http://localhost:8080 in a WebGL 2 browser. The verification suite checks the fleet, terrain, routes, landing scenarios and weather fallback.

## Controls

Use W and S for pitch, A and D for turns and C for cockpit view. Select an airport and cycle to Land for an assisted approach. Press G to lower the gear and B to brake after touchdown.

## Multiplayer and cloud saves

Host a LAN session with the command above or share an online invite through the multiplayer menu. Online matches use PeerJS. LAN saves stay on the device.

For Vercel, use strato-rush as the project root. The build serves dist/client and routes profile and presence requests through api/bridge.js to the original game service. That service runs dist/server/index.js with a D1 database bound as DB and the migration in drizzle. Its host supplies trusted ChatGPT identity headers. ChatGPT players continue on the original host. For Google sign-in, register each production origin in Google Cloud. No OAuth secret is required.
