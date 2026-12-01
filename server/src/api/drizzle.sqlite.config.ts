import { defineConfig } from "drizzle-kit";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getConfig } from "../../../config.ts";

function repoRoot(): string {
    const starts = [
        process.cwd(),
        import.meta.dirname,
        import.meta.url ? path.dirname(fileURLToPath(import.meta.url)) : "",
    ].filter((value): value is string => !!value);
    for (const start of starts) {
        let dir = path.resolve(start);
        for (let i = 0; i < 6; i++) {
            if (
                fs.existsSync(path.join(dir, "survev-config.hjson"))
                && fs.existsSync(path.join(dir, "server"))
            ) {
                return dir;
            }
            const parent = path.dirname(dir);
            if (parent === dir) break;
            dir = parent;
        }
    }
    return path.resolve(process.cwd(), "..");
}

const Config = getConfig(false, repoRoot());
const sqlitePath = path.isAbsolute(Config.database.sqlitePath)
    ? Config.database.sqlitePath
    : path.resolve(repoRoot(), Config.database.sqlitePath || "data/specops-local.db");

export default defineConfig({
    dialect: "sqlite",
    schema: "./src/api/db/schema.sqlite.ts",
    out: "./src/api/db/drizzle-sqlite",
    dbCredentials: {
        url: `file:${sqlitePath}`,
    },
});
