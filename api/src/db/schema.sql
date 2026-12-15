CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  minutes INTEGER NOT NULL CHECK (minutes >= 0),
  servings INTEGER NOT NULL CHECK (servings >= 1)
);

CREATE TABLE IF NOT EXISTS recipe_ingredients (
  id TEXT NOT NULL,
  recipe_id TEXT NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount TEXT NOT NULL,
  position INTEGER NOT NULL,
  PRIMARY KEY (recipe_id, id),
  UNIQUE (recipe_id, position)
);

CREATE TABLE IF NOT EXISTS recipe_steps (
  id TEXT NOT NULL,
  recipe_id TEXT NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  position INTEGER NOT NULL,
  PRIMARY KEY (recipe_id, id),
  UNIQUE (recipe_id, position)
);

CREATE TABLE IF NOT EXISTS meal_plan_entries (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  slot TEXT NOT NULL,
  recipe_id TEXT NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  UNIQUE (date, slot, position)
);

CREATE INDEX IF NOT EXISTS meal_plan_entries_date_idx ON meal_plan_entries (date);

CREATE TABLE IF NOT EXISTS shopping_list_overlays (
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  source_key TEXT NOT NULL,
  checked BOOLEAN NOT NULL DEFAULT FALSE,
  hidden BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (from_date, to_date, source_key)
);

CREATE TABLE IF NOT EXISTS shopping_list_manual_items (
  id TEXT PRIMARY KEY,
  from_date DATE NOT NULL,
  to_date DATE NOT NULL,
  name TEXT NOT NULL,
  amount TEXT NOT NULL,
  checked BOOLEAN NOT NULL DEFAULT FALSE,
  position INTEGER NOT NULL,
  UNIQUE (from_date, to_date, position)
);

CREATE INDEX IF NOT EXISTS shopping_list_manual_items_range_idx
  ON shopping_list_manual_items (from_date, to_date);
