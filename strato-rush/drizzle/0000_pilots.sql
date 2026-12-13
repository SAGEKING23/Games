CREATE TABLE pilots (
 owner TEXT PRIMARY KEY NOT NULL,
 callsign TEXT NOT NULL COLLATE NOCASE UNIQUE,
 progress TEXT NOT NULL,
 revision INTEGER NOT NULL,
 changed INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE presence (
 pilot TEXT PRIMARY KEY NOT NULL,
 seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX recent_presence ON presence(seen);
