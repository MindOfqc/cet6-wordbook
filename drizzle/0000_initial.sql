CREATE TABLE entries (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  kind TEXT NOT NULL,
  term TEXT NOT NULL,
  senses TEXT NOT NULL,
  phonetic TEXT NOT NULL DEFAULT '',
  synonyms TEXT NOT NULL DEFAULT '',
  example TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX entries_owner_created ON entries(owner, created_at DESC);
--> statement-breakpoint
CREATE TABLE progress (
  owner TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  sense_index INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  interval_days INTEGER NOT NULL DEFAULT 0,
  ease REAL NOT NULL DEFAULT 2.5,
  lapses INTEGER NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL,
  reviewed_at TEXT NOT NULL,
  PRIMARY KEY(owner, entry_id, mode, sense_index)
);
--> statement-breakpoint
CREATE INDEX progress_owner_due ON progress(owner, due_at);
--> statement-breakpoint
CREATE TABLE review_log (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL,
  entry_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  sense_index INTEGER NOT NULL DEFAULT 0,
  grade INTEGER NOT NULL,
  reviewed_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX review_log_owner_date ON review_log(owner, reviewed_at DESC);
