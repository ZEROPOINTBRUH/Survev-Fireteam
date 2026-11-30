CREATE TABLE IF NOT EXISTS `local_match_data` (
	`user_id` text DEFAULT '',
	`user_banned` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`region` text NOT NULL,
	`map_id` integer NOT NULL,
	`game_id` text NOT NULL,
	`map_seed` integer NOT NULL,
	`username` text NOT NULL,
	`player_id` integer NOT NULL,
	`team_mode` integer NOT NULL,
	`team_count` integer NOT NULL,
	`team_total` integer NOT NULL,
	`team_id` integer NOT NULL,
	`time_alive` integer NOT NULL,
	`rank` integer NOT NULL,
	`died` integer NOT NULL,
	`kills` integer NOT NULL,
	`team_kills` integer DEFAULT 0 NOT NULL,
	`damage_dealt` integer NOT NULL,
	`damage_taken` integer NOT NULL,
	`killer_id` integer NOT NULL,
	`killed_ids` text NOT NULL,
	`role` text DEFAULT '' NOT NULL,
	`waves_survived` integer DEFAULT 0 NOT NULL,
	`squad_name` text DEFAULT '' NOT NULL,
	`game_version` text DEFAULT '' NOT NULL,
	`difficulty` text DEFAULT '' NOT NULL,
	`synced` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`game_id`, `player_id`)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_local_match_leaderboard` ON `local_match_data` (`team_mode`,`map_id`,`time_alive` DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_local_match_waves` ON `local_match_data` (`team_mode`,`map_id`,`waves_survived` DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_local_match_squad_name` ON `local_match_data` (`team_mode`,`map_id`,`squad_name`);
