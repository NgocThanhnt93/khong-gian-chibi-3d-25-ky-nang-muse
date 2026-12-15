CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  assignee_slug TEXT,
  status TEXT NOT NULL DEFAULT 'cho-nhan',
  priority TEXT NOT NULL DEFAULT 'trung-binh',
  due_date TEXT,
  project TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  completed_at INTEGER
);
