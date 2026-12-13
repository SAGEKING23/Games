# Strato Rush

[Play Strato Rush](https://strato-rush.vercel.app/) · [Credits](dist/za/credits.html)

This Three.js flight game features 17 aircraft, six South African flight areas, gate races, cargo deliveries and helicopter rescues. Live weather uses Open-Meteo and falls back to simulated conditions.

## Missions and progression

Open Missions on the main menu to select Cadet, Pilot or Ace and fly Sky Survey, Cloud Ladder, Courier Dash or Switchback. The game saves difficulty, 12 collectible badges and flight records in the current browser.

The hangar previews the fleet in 3D. In flight, switch views with C and adjust fixed-wing power with Q and E in free flight and missions. Volumetric clouds scale with graphics quality. Select the map, livery, weather and time of day before launch.

## Local flight

Open a terminal in this directory. Use Node 24 and Python 3.

```sh
node verify.mjs
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080 in a WebGL 2 browser. The verification suite checks the fleet, terrain, routes, landing scenarios and weather fallback.

## Controls

Use W and S for pitch, A and D for turns and C for cockpit view. Select an airport and cycle to Land for an assisted approach. Press G to lower the gear and B to brake after touchdown.
