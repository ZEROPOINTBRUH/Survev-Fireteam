# Notice
I reuploaded the original after seeing what Catjo's version was. Which looked even more slopified than mine.

My honest reaction when I saw his version

![](https://media.tenor.com/Fpa1sb3KeAwAAAAM/hoblos-uhhh.gif)

# Survev Fireteam

Open-source Spec Ops wave survival fork of Survev (surviv.io-style battle royale).

- Fireteam release: **2.0**
- Built on Survev **0.3.12**
- Discord: https://discord.gg/vsUKsPFXQa

## Requirements

- [Bun](https://bun.sh) 1.1 or newer
- Optional database for accounts: PostgreSQL, MariaDB, or MongoDB
- Default leaderboards use SQLite at `data/specops-local.db` (no external DB required)

## Quick start (local)

```sh
bun run survev-setup
bun run dev
```

The setup asks what you are doing. Pick **this computer**. It writes the config, turns on solo, duo, and squad, and prints the address to open. Friends on your Wi-Fi use that address. For the internet, pick that option and forward only port **3000**.

Admin, bans, and extra game PCs: `http://that-address/admin` (dev login `admin` / `fireteam` until you change it).

This starts four processes:

| Process | Role | Typical port |
|---------|------|--------------|
| wan-proxy | Public entry for LAN/WAN play | **3000** |
| api | Matchmaking, team lobby, site API | 8000 |
| game | Ping + match manager | 8001 |
| client | Vite (internal) | 3100 |

Open **http://127.0.0.1:3000** (or your machine IP on port 3000). Only forward **3000** if friends join over the internet in dev.

Do not point the Vite client at production hosts while developing. Dev mode keeps session and match joins on the local stack.

## Production (one machine)

```sh
bun run build
bun run start
```

`bun run start` reads `survev-config.hjson` and launches whatever you enabled:

- `api.enabled`
- `game.enabled`
- `client.enabled` (serves `client/dist` via the built-in web process)

For a public server, put **nginx** in front and only expose 80/443. See `HOSTING.md`.

## Config

Primary file: `survev-config.hjson` (repo root).

Examples:

- `survev-config.production.example.hjson` — live master (api + game + client)
- `survev-config.game-node.example.hjson` — child game node

Compact shape (see the example files for full fields):

```hjson
serverMode: "live"

api: { enabled: true, port: 8000 }
game: {
  enabled: true
  port: 8001
  firstMatch: 9000
  maxGames: 16
  id: "main"
  name: "Fireteam"
  url: "https://your.domain"
  address: "127.0.0.1:8001"
  mapName: "specops"
  maxSquadSize: 8
  modes: { solo: true, duo: true, squad: true }
}
client: { enabled: true, port: 3000 }

database: {
  engine: "sqlite"
  sqlite: { path: "data/specops-local.db" }
}

secrets: {
  SURVEV_API_KEY: "shared-long-secret"
  SURVEV_IP_SECRET: "shared-long-secret"
}
```

`SURVEV_API_KEY` must be identical on every master and game node (min 16 characters).

## Commands

| Command | Purpose |
|---------|---------|
| `bun run survev-setup` | Install + create config |
| `bun run dev` | Local playtest (proxy + api + game + vite) |
| `bun run build` | Build server and client |
| `bun run start` | Production from `survev-config.hjson` |
| `bun run lint` | Lint and format |

## Data and backups

- Live SQLite DB: `data/specops-local.db` (path configurable)
- Daily backups: `data/db-backups/` (kept 90 days; created by the API process)
- These paths are gitignored

## Docs

- `HOSTING.md` — VPS, nginx, systemd, master/child nodes
- `COMMIT_FORMAT.md` — commit messages
- `CODE_OF_CONDUCT.md` — community rules
- `client/public/changelogRec.html` — Fireteam patch notes
- `logs/client/README.md` — client error log folder

## License

GPL-3.0-or-later
