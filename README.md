# Galactic Empires

2D multiplayer space RTS (browser, canvas + Node.js WebSocket server). Switch freely between planet surfaces and space; land, invade, research 5 eras, play vs AI or other players.

## Run locally
```
npm install
npm start
```
Open http://localhost:8080

## Online multiplayer
GitHub itself cannot run the server. Deploy this repo to any Node.js host with WebSocket support (e.g. Render: New Web Service -> this repo, build `npm install`, start `npm start`; `render.yaml` included). Everyone then opens the host URL, picks Multiplayer, and joins a room.
