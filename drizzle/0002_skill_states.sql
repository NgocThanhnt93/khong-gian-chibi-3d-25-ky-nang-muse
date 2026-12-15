DROP TABLE entry_details;
--> statement-breakpoint
DROP TABLE entries;
--> statement-breakpoint
CREATE TABLE skill_states (
  slug TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'chua',
  note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);
