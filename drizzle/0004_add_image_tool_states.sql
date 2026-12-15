CREATE TABLE image_tool_states (
  slug TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'chua-cai',
  note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);
