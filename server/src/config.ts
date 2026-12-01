import path from "node:path";
import { fileURLToPath } from "node:url";
import { getConfig } from "../../config.ts";

export {
    clampMaxSquadSize,
    configFileName,
    expandGameModes,
    fetchPublicWanIp,
    formatBroadcastUrls,
    listBroadcastInterfaces,
    loadedConfigPath,
    maxPlayersForMap,
    playerConnectHosts,
    postgresPoolConfig,
    teamSizeForMode,
} from "../../config.ts";

const isProd = process.env["NODE_ENV"] === "production";

function moduleDir(meta: ImportMeta): string {
    if (meta.dirname) return meta.dirname;
    if (meta.url) return path.dirname(fileURLToPath(meta.url));
    return process.cwd();
}

/** Repo root (server/src or server/dist → ../..). */
export const serverConfigPath = path.resolve(moduleDir(import.meta), "../..");
export const Config = getConfig(isProd, serverConfigPath);
