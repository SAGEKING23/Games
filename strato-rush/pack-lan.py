from zipfile import ZipFile,ZIP_DEFLATED
from pathlib import Path
import sys
with ZipFile(sys.argv[1],'w',compression=ZIP_DEFLATED,compresslevel=3) as z:
 for p in Path('dist/client').rglob('*'):
  if p.is_file():z.write(p,p.relative_to('dist/client'))
 z.writestr('Start-LAN.cmd','@echo off\r\ncd /d "%~dp0"\r\nwhere node >nul 2>&1 || (echo Install Node.js 22 or newer first. & pause & exit /b 1)\r\nnode lan.cjs\r\npause\r\n')
 z.writestr('START-HERE.txt',"""STRATO RUSH    /    LOCAL MULTIPLAYER
Kestrel Isles · Battle and Dogfight

1. Extract the whole ZIP on one computer. Install Node.js 22 or later from
   https://nodejs.org/ beforehand. No npm install or internet is needed to play.
2. On Windows double-click Start-LAN.cmd. On macOS or Linux open a terminal in
   this folder and run node lan.cjs. Leave that window open.
3. On the host use http://localhost:8080/ and on other devices open the
   Other devices address printed by the host. Use a trusted private home LAN
   or Wi-Fi network. Keep the server off public networks. It uses local HTTP.
4. Open Multiplayer and enter your callsign. One player creates a room,
   chooses a mode and team size, then shares the six-character room code.
   Others enter it under Join room. The host launches once all slots are full.
   Guests join in alternating team order. Everyone should keep the tab active.
5. Fly with WASD, boost with Shift, use Z and X to roll and C for cameras.
   Hold Space for Pulse, tap F for Nova or use touch controls. Both use
   rechargeable energy. Orange and blue identify teams. A star marks yours.
   Battle has respawns. Dogfight is single life. Rounds last up to five minutes.
6. Esc leaves the game after confirmation. If the room host leaves, the room
   closes. Stop the server with Ctrl+C when everyone is finished.

Use a WebGL2 browser. All devices need direct network access to the host.
Guest Wi-Fi may isolate devices. LAN codes and hosted site codes are separate.
""")
