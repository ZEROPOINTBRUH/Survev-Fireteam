# Survev Fireteam

Open-source **Spec Ops** wave survival fork of [Survev](https://github.com/survev-io/survev) (surviv.io-style battle royale).

- Fireteam release: **2.0** — see `client/public/changelogRec.html`
- Upstream base: Survev **0.4.3**
- Discord: https://discord.gg/PfNJs4NbQZ
- Wiki: https://survev.wiki.gg/
- Repo: https://github.com/ZEROPOINTBRUH/Survev-Fireteam

## What you get

- **Spec Ops** — survive waves, shop between rounds, contracts, up to 8-player squads
- **Fireteam 2.0** — expanded arsenal (31 weapons), rebalanced bots and loot, join-flow fixes for hosted lobbies
- **Leaderboards** — Spec Ops rounds survived; default storage is SQLite (`data/specops-local.db`), no Postgres required for scores
- **One port for players** — see [Networking](#networking-one-port-for-players) below

## Networking (one port for players)

Players should only ever hit **one** TCP port. Everything else stays on `127.0.0.1`.

| How you run | Port friends open | Do **not** expose |
|-------------|-------------------|-------------------|
| `bun run dev` (home / LAN party) | **3000** | 8000, 8001, 3100, 9000+ |
| `bun run start` + nginx (VPS) | **443** (or 80) | same — nginx proxies to localhost |

- **Same Wi‑Fi:** share `http://YOUR_LAN_IP:3000`. No router port forwarding.
- **Internet in dev:** forward **only 3000** on your router to this PC. The wan-proxy tunnels the site, `/api`, team lobby, session find, ping, and match WebSockets.
- **Production:** copy `scripts/nginx-survev.conf.example`, terminate TLS on nginx, and keep API/game/match processes bound to localhost. Details in `HOSTING.md`.

If friends open `:8000` or `:8001` directly, joins and leaderboards will break (missing proxy paths and client IP headers).

### One port on a game panel (Docker / allocated port)

`bun run start` serves the built site from **`scripts/prod-web.ts`**. It is the same idea as dev wan-proxy: one listener on **`client.port`** (config → `vite.port`) proxies `/api`, `/session/`, `/team_v2`, `/ptc`, and `/g/<match>/`.

Checklist when the host only gives you **one** public port:

1. Set **`client.port`** (or `vite.port`) to the port the panel forwards into the container (often the panel’s **internal** port, not 80 on the public URL).
2. Set **`bind: "0.0.0.0"`** (or `client.host: "0.0.0.0"`) so the web process accepts connections from the panel proxy — live mode defaults to `127.0.0.1` only when `bind` is omitted.
3. Set **`game.url`** to the URL **players** open (`https://your.domain` or `http://ip:port`), **not** `http://…:8001`. Same for **`oauthRedirectURI`** when you use OAuth. Optionally set **`advertiseHost`** to your domain or WAN IP.
4. Leave **API/game/match** on localhost (**8000**, **8001**, **9000+**). Do not publish them in the panel.
5. In Docker/Pelican, set **`advertiseHost`** to your **public** IP/domain (`207.225.26.215`) or env **`SURVEV_ADVERTISE_HOST`** — not the container’s `172.18.x` address.
6. Use one **`survev-config.hjson`** at the repo root; delete or sync `client/survev-config.hjson` so `bun run build` does not bake a stale `local` region.

On boot you should see a log line like `Player URL for region … (web port X; … proxied — not :8001)`. If join still fails, open the browser devtools **Network → WS** and confirm match traffic goes to `/g/9000/...` on the **same host** as the page, not `:8001` or `:9000` directly.

## Requirements

- [Bun](https://bun.sh) 1.1 or newer (runtime for API, game, matches, and scripts)
- Optional database for accounts: PostgreSQL, MariaDB, or MongoDB
- Default leaderboards and local match history: SQLite at `data/specops-local.db`

## Quick start (local)

```sh
bun run survev-setup
bun run dev
```

Setup asks what you are doing. Pick **this computer**. It writes config, enables solo / duo / squad, and prints the address to open. Friends on your Wi‑Fi use that address. For the internet, pick that option and forward only port **3000**.

Admin, bans, and extra game nodes: `http://that-address/admin` (dev login `admin` / `fireteam` until you change it).

`bun run dev` starts four processes. **Only the wan-proxy row is for players:**

| Process | Role | Port | Public? |
|---------|------|------|---------|
| wan-proxy | Site, API, session, matches | **3000** | **Yes** |
| api | Matchmaking, team lobby, REST | 8000 | No (localhost) |
| game | Ping + match manager | 8001 | No (localhost) |
| client | Vite dev server | 3100 | No (localhost) |

Open **http://127.0.0.1:3000** (or `http://YOUR_LAN_IP:3000`). Match processes use **9000+** on localhost; the proxy exposes them under `/g/<port>/`.

Spec Ops leaderboards: **http://127.0.0.1:3000/stats/** (use the proxy port in dev, not bare `:8000`).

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

With `database.engine: "sqlite"`, Spec Ops leaderboard rows are read/written through the local match store. Postgres (or another engine) is for accounts and upstream-style stats when you enable them.

## Commands

| Command | Purpose |
|---------|---------|
| `bun run survev-setup` | Install + create config |
| `bun run dev` | Local playtest (proxy + api + game + vite) |
| `bun run build` | Build server and client |
| `bun run start` | Production from `survev-config.hjson` |
| `bun run lint` | Lint and format |

Server migrations (when using Postgres): `cd server && bun run db:migrate`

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