import { eq, or } from "drizzle-orm";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { Config } from "../../config.ts";
import type { SpectateGamePrivateRes } from "../../utils/types.ts";
import { server } from "../apiServer.ts";
import { db } from "../db/index.ts";
import { bannedIpsTable, matchDataTable, usersTable } from "../db/schema.ts";
import { hashIp } from "./private/ModerationRouter.ts";

const COOKIE = "survev_admin";
const DAY_MS = 24 * 60 * 60 * 1000;

function adminUser(): string {
    return Config.secrets.ADMIN_USER?.trim() || "admin";
}

function adminPassword(): string {
    const set = Config.secrets.ADMIN_PASSWORD?.trim();
    if (set) return set;
    return Config.serverMode === "live" ? "" : "fireteam";
}

function signSession(exp: number): string {
    const payload = String(exp);
    const mac = createHmac("sha256", Config.secrets.SURVEV_API_KEY)
        .update(`admin:${payload}`)
        .digest("base64url");
    return `${payload}.${mac}`;
}

function sessionOk(token: string | undefined): boolean {
    if (!token) return false;
    const dot = token.indexOf(".");
    if (dot <= 0) return false;
    const payload = token.slice(0, dot);
    const mac = token.slice(dot + 1);
    const exp = Number(payload);
    if (!Number.isFinite(exp) || exp < Date.now()) return false;
    const expected = createHmac("sha256", Config.secrets.SURVEV_API_KEY)
        .update(`admin:${payload}`)
        .digest("base64url");
    const a = Buffer.from(mac);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
}

function passwordsMatch(given: string, expected: string): boolean {
    const a = createHash("sha256").update(given).digest();
    const b = createHash("sha256").update(expected).digest();
    return timingSafeEqual(a, b);
}

function childSnippet(): string {
    const region = Config.regions[Config.gameServer.thisRegion];
    const playerUrl = region?.url || `http://127.0.0.1:${Config.vite.port}`;
    const apiUrl = Config.gameServer.apiServerUrl
        || `http://127.0.0.1:${Config.apiServer.port}`;
    return [
        "serverMode: \"live\"",
        "api: { enabled: false }",
        "client: { enabled: false }",
        "game: {",
        "  enabled: true",
        "  id: \"node-2\"",
        "  name: \"Node 2\"",
        "  port: 8001",
        "  firstMatch: 9000",
        "  address: \"0.0.0.0:8001\"",
        `  url: "${playerUrl}"`,
        `  apiUrl: "${apiUrl}"`,
        "}",
        "secrets: {",
        `  SURVEV_API_KEY: "${Config.secrets.SURVEV_API_KEY}"`,
        `  SURVEV_IP_SECRET: "${Config.secrets.SURVEV_IP_SECRET}"`,
        "}",
    ].join("\n");
}

function page(authed: boolean): string {
    const login = adminPassword()
        ? ""
        : `<p class="warn">Set <code>secrets.ADMIN_PASSWORD</code> in survev-config.hjson. Live servers stay locked until you do.</p>`;
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Fireteam admin</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; font: 15px/1.45 system-ui, sans-serif; background: #12140f; color: #e7e2d4; }
  main { max-width: 880px; margin: 0 auto; padding: 28px 18px 64px; }
  h1 { font-size: 22px; margin: 0 0 6px; }
  h2 { font-size: 16px; margin: 28px 0 8px; }
  p, li { color: #c8c2b2; }
  code, pre { font-family: ui-monospace, Consolas, monospace; }
  pre { background: #1c2118; padding: 12px; overflow: auto; border-radius: 8px; }
  form, .card { background: #1c2118; border-radius: 10px; padding: 14px; margin: 10px 0; }
  label { display: block; margin: 8px 0 4px; font-size: 13px; }
  input, button { font: inherit; }
  input { width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #3c4334; background: #0e100c; color: inherit; }
  button, .btn { margin-top: 10px; padding: 8px 12px; border: 0; border-radius: 6px; background: #8f9a4a; color: #14160f; cursor: pointer; }
  button.ghost { background: transparent; color: #e7e2d4; border: 1px solid #3c4334; }
  table { width: 100%; border-collapse: collapse; }
  td, th { text-align: left; padding: 6px 8px; border-bottom: 1px solid #2a3124; font-size: 14px; }
  .ok { color: #b6d36a; } .bad { color: #e07a6a; } .warn { color: #e0b15a; }
  a { color: #d5e08a; }
  #app[hidden] { display: none; }
</style>
</head>
<body>
<main>
  <h1>Fireteam admin</h1>
  <p>Servers, live games, spectate, and bans. Login is <code>secrets.ADMIN_USER</code> / <code>secrets.ADMIN_PASSWORD</code>.</p>
  ${login}
  <form id="login">
    <label>User</label>
    <input name="user" autocomplete="username" value="${adminUser()}"/>
    <label>Password</label>
    <input name="password" type="password" autocomplete="current-password"/>
    <button type="submit">Log in</button>
    <p id="login-msg"></p>
  </form>
  <div id="app" hidden>
    <p><button type="button" id="logout" class="ghost">Log out</button></p>
    <h2>Game servers</h2>
    <p>A child node only needs the same secrets and <code>game.apiUrl</code> pointed at this site. It shows up here on its own after it starts. You do not list it in this file first.</p>
    <div id="servers"></div>
    <h2>Copy onto the other machine</h2>
    <pre id="snippet"></pre>
    <h2>Live games</h2>
    <div id="games"></div>
    <h2>Spectate</h2>
    <form id="spectate">
      <label>In-game name</label>
      <input name="name" placeholder="Player"/>
      <button type="submit">Find</button>
    </form>
    <div id="spectate-out"></div>
    <h2>Moderation</h2>
    <form id="ban">
      <label>Account name or slug</label>
      <input name="name"/>
      <label>Reason</label>
      <input name="reason" value="banned"/>
      <button type="submit">Ban account</button>
      <button type="button" id="unban" class="ghost">Unban account</button>
    </form>
    <form id="ban-ip">
      <label>IP address</label>
      <input name="ip" placeholder="1.2.3.4"/>
      <label>Reason</label>
      <input name="reason" value="banned"/>
      <button type="submit">Ban IP</button>
      <button type="button" id="unban-ip" class="ghost">Unban IP</button>
    </form>
    <p id="mod-msg"></p>
  </div>
</main>
<script>
const login = document.getElementById("login");
const app = document.getElementById("app");
async function api(path, body) {
  const res = await fetch(path, {
    method: body ? "POST" : "GET",
    headers: body ? { "content-type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}
function showApp(on) {
  login.hidden = on;
  app.hidden = !on;
}
async function refresh() {
  const data = await api("/admin/api/status");
  document.getElementById("snippet").textContent = data.childConfig;
  const servers = document.getElementById("servers");
  servers.innerHTML = "<table><tr><th>Id</th><th>Name</th><th>Players</th><th>Link</th><th></th></tr>"
    + data.servers.map((s) => \`<tr><td>\${s.id}</td><td>\${s.name}</td><td>\${s.players}</td><td class="\${s.alive ? "ok" : "bad"}">\${s.alive ? "up" : "down"}</td><td>\${s.alive ? "" : \`<button data-forget="\${s.id}" class="ghost">Forget</button>\`}</td></tr>\`).join("")
    + "</table>";
  servers.querySelectorAll("[data-forget]").forEach((btn) => {
    btn.onclick = async () => {
      await api("/admin/api/forget", { id: btn.dataset.forget });
      refresh();
    };
  });
  const games = document.getElementById("games");
  games.innerHTML = data.games.length
    ? "<table><tr><th>Server</th><th>Map</th><th>Mode</th><th>Players</th><th>Running</th></tr>"
      + data.games.map((g) => \`<tr><td>\${g.region}</td><td>\${g.mapName}</td><td>\${g.teamMode}</td><td>\${g.players}/\${g.maxPlayers}</td><td>\${g.timeRunning}s</td></tr>\`).join("")
      + "</table>"
    : "<p>No public games right now. Matches appear here about every 30 seconds.</p>";
}
login.onsubmit = async (ev) => {
  ev.preventDefault();
  const fd = new FormData(login);
  try {
    await api("/admin/login", { user: fd.get("user"), password: fd.get("password") });
    showApp(true);
    await refresh();
  } catch (err) {
    document.getElementById("login-msg").textContent = err.message;
  }
};
document.getElementById("logout").onclick = async () => {
  await api("/admin/logout", {});
  showApp(false);
};
document.getElementById("spectate").onsubmit = async (ev) => {
  ev.preventDefault();
  const name = new FormData(ev.target).get("name");
  const data = await api("/admin/api/spectate", { name });
  const out = document.getElementById("spectate-out");
  out.innerHTML = data.hits.length
    ? data.hits.map((h) => \`<p>\${h.region} · \${h.mapName} · <a href="\${h.url}">Watch</a></p>\`).join("")
    : "<p>Nobody with that name is in a match.</p>";
};
async function mod(path, body) {
  const data = await api(path, body);
  document.getElementById("mod-msg").textContent = data.message || "Done";
}
document.getElementById("ban").onsubmit = (ev) => {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  mod("/admin/api/ban", { name: fd.get("name"), reason: fd.get("reason") });
};
document.getElementById("unban").onclick = () => {
  const fd = new FormData(document.getElementById("ban"));
  mod("/admin/api/unban", { name: fd.get("name") });
};
document.getElementById("ban-ip").onsubmit = (ev) => {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  mod("/admin/api/ban-ip", { ip: fd.get("ip"), reason: fd.get("reason") });
};
document.getElementById("unban-ip").onclick = () => {
  const fd = new FormData(document.getElementById("ban-ip"));
  mod("/admin/api/unban-ip", { ip: fd.get("ip") });
};
api("/admin/api/status").then(() => { showApp(true); return refresh(); }).catch(() => {});
</script>
</body>
</html>`;
}

async function findUser(name: string) {
    const trimmed = name.trim();
    if (!trimmed || !Config.database.enabled) return undefined;
    return db.query.usersTable.findFirst({
        where: or(eq(usersTable.username, trimmed), eq(usersTable.slug, trimmed)),
    });
}

export const adminRouter = new Hono();

adminRouter.get("/admin", (c) => {
    const authed = sessionOk(getCookie(c, COOKIE));
    return c.html(page(authed));
});

adminRouter.post("/admin/login", async (c) => {
    const expected = adminPassword();
    if (!expected) return c.json({ error: "admin_disabled" }, 403);
    const body = await c.req.json().catch(() => ({})) as { user?: string; password?: string };
    const userOk = (body.user ?? "").trim() === adminUser();
    const passOk = passwordsMatch(String(body.password ?? ""), expected);
    if (!userOk || !passOk) return c.json({ error: "bad_login" }, 401);
    setCookie(c, COOKIE, signSession(Date.now() + DAY_MS), {
        httpOnly: true,
        sameSite: "Lax",
        path: "/",
        maxAge: DAY_MS / 1000,
    });
    return c.json({ ok: true });
});

adminRouter.post("/admin/logout", (c) => {
    deleteCookie(c, COOKIE, { path: "/" });
    return c.json({ ok: true });
});

adminRouter.use("/admin/api/*", async (c, next) => {
    if (!sessionOk(getCookie(c, COOKIE))) return c.json({ error: "login" }, 401);
    await next();
});

adminRouter.get("/admin/api/status", (c) => {
    const servers = Object.entries(server.regions).map(([id, region]) => ({
        id,
        name: region.data.name || id,
        address: region.data.address,
        players: region.playerCount,
        alive: region.isAlive,
    }));
    return c.json({
        servers,
        games: server.publicGames,
        childConfig: childSnippet(),
    });
});

adminRouter.post("/admin/api/forget", async (c) => {
    const body = await c.req.json().catch(() => ({})) as { id?: string };
    const id = body.id?.trim();
    if (!id) return c.json({ error: "missing_id" }, 400);
    server.markRegionUnreachable(id, "forgotten from admin");
    return c.json({ ok: true });
});

adminRouter.post("/admin/api/spectate", async (c) => {
    const body = await c.req.json().catch(() => ({})) as { name?: string };
    const name = body.name?.trim();
    if (!name) return c.json({ error: "missing_name" }, 400);
    const origin = new URL(c.req.url).origin;
    const hits: Array<{ region: string; mapName: string; url: string }> = [];
    await Promise.all(
        Object.entries(server.regions).map(async ([id, region]) => {
            if (!region.isAlive) return;
            const res = await region.fetch<SpectateGamePrivateRes>("api/spectate_game", {
                filter: { type: "player_name", value: name },
            }).catch(() => undefined);
            for (const player of res?.players ?? []) {
                const link = new URL(origin);
                link.searchParams.set("u", Buffer.from(player.data.urls.join(",")).toString("base64"));
                link.searchParams.set("jt", player.data.joinToken);
                hits.push({ region: id, mapName: player.mapName, url: link.toString() });
            }
        }),
    );
    return c.json({ hits });
});

adminRouter.post("/admin/api/ban", async (c) => {
    if (!Config.database.enabled) return c.json({ error: "database_off" }, 400);
    const body = await c.req.json().catch(() => ({})) as { name?: string; reason?: string };
    const user = await findUser(body.name ?? "");
    if (!user) return c.json({ error: "no_account" }, 404);
    await db.update(usersTable).set({
        banned: true,
        banReason: body.reason?.trim() || "banned",
        bannedBy: "admin",
    }).where(eq(usersTable.id, user.id));
    await db.update(matchDataTable).set({ userBanned: true }).where(eq(matchDataTable.userId, user.id));
    return c.json({ message: `Banned ${user.username || user.slug}` });
});

adminRouter.post("/admin/api/unban", async (c) => {
    if (!Config.database.enabled) return c.json({ error: "database_off" }, 400);
    const body = await c.req.json().catch(() => ({})) as { name?: string };
    const user = await findUser(body.name ?? "");
    if (!user) return c.json({ error: "no_account" }, 404);
    await db.update(usersTable).set({ banned: false, banReason: "", bannedBy: "" }).where(eq(usersTable.id, user.id));
    await db.update(matchDataTable).set({ userBanned: false }).where(eq(matchDataTable.userId, user.id));
    return c.json({ message: `Unbanned ${user.username || user.slug}` });
});

adminRouter.post("/admin/api/ban-ip", async (c) => {
    if (!Config.database.enabled) return c.json({ error: "database_off" }, 400);
    const body = await c.req.json().catch(() => ({})) as { ip?: string; reason?: string };
    const ip = body.ip?.trim();
    if (!ip) return c.json({ error: "missing_ip" }, 400);
    const encodedIp = hashIp(ip);
    const expiresIn = new Date(Date.now() + 7 * DAY_MS);
    await db.insert(bannedIpsTable).values({
        encodedIp,
        expiresIn,
        permanent: false,
        reason: body.reason?.trim() || "banned",
        bannedBy: "admin",
    }).onConflictDoUpdate({
        target: bannedIpsTable.encodedIp,
        set: { expiresIn, reason: body.reason?.trim() || "banned", permanent: false, bannedBy: "admin" },
    });
    server.teamMenu.disconnectPlayers(encodedIp);
    return c.json({ message: `Banned ${ip} for 7 days` });
});

adminRouter.post("/admin/api/unban-ip", async (c) => {
    if (!Config.database.enabled) return c.json({ error: "database_off" }, 400);
    const body = await c.req.json().catch(() => ({})) as { ip?: string };
    const ip = body.ip?.trim();
    if (!ip) return c.json({ error: "missing_ip" }, 400);
    await db.delete(bannedIpsTable).where(eq(bannedIpsTable.encodedIp, hashIp(ip)));
    return c.json({ message: `Unbanned ${ip}` });
});
