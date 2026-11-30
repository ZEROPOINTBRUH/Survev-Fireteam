import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Local Spec Ops leaderboard. Separate from the Postgres accounts schema. */
export const localMatchData = sqliteTable(
    "local_match_data",
    {
        userId: text("user_id").default(""),
        userBanned: integer("user_banned").notNull().default(0),
        createdAt: text("created_at").notNull().default(sql`(datetime('now'))`),
        region: text("region").notNull(),
        mapId: integer("map_id").notNull(),
        gameId: text("game_id").notNull(),
        mapSeed: integer("map_seed").notNull(),
        username: text("username").notNull(),
        playerId: integer("player_id").notNull(),
        teamMode: integer("team_mode").notNull(),
        teamCount: integer("team_count").notNull(),
        teamTotal: integer("team_total").notNull(),
        teamId: integer("team_id").notNull(),
        timeAlive: integer("time_alive").notNull(),
        rank: integer("rank").notNull(),
        died: integer("died").notNull(),
        kills: integer("kills").notNull(),
        teamKills: integer("team_kills").notNull().default(0),
        damageDealt: integer("damage_dealt").notNull(),
        damageTaken: integer("damage_taken").notNull(),
        killerId: integer("killer_id").notNull(),
        killedIds: text("killed_ids").notNull(),
        role: text("role").notNull().default(""),
        wavesSurvived: integer("waves_survived").notNull().default(0),
        squadName: text("squad_name").notNull().default(""),
        gameVersion: text("game_version").notNull().default(""),
        difficulty: text("difficulty").notNull().default(""),
        synced: integer("synced").notNull().default(0),
    },
    (table) => [
        primaryKey({ columns: [table.gameId, table.playerId] }),
        index("idx_local_match_leaderboard").on(table.teamMode, table.mapId, table.timeAlive),
        index("idx_local_match_waves").on(table.teamMode, table.mapId, table.wavesSurvived),
        index("idx_local_match_squad_name").on(table.teamMode, table.mapId, table.squadName),
    ],
);
