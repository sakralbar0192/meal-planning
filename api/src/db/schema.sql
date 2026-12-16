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
  category TEXT NOT NULL DEFAULT 'Прочее',
  name_original TEXT NULL,
  ai_run_id UUID NULL,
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
  from_slot TEXT NOT NULL,
  to_slot TEXT NOT NULL,
  source_key TEXT NOT NULL,
  checked BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (from_date, to_date, from_slot, to_slot, source_key)
);

CREATE TABLE IF NOT EXISTS ingredient_ai_runs (
  id UUID PRIMARY KEY,
  recipe_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  model TEXT NOT NULL,
  status TEXT NOT NULL,
  summary TEXT NOT NULL,
  decisions_json JSONB NOT NULL,
  request_excerpt TEXT NULL,
  response_excerpt TEXT NULL
);

CREATE INDEX IF NOT EXISTS ingredient_ai_runs_recipe_id_idx ON ingredient_ai_runs (recipe_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'shopping_list_overlays'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'shopping_list_overlays'
      AND column_name = 'from_slot'
  ) THEN
    ALTER TABLE shopping_list_overlays
      ADD COLUMN from_slot TEXT NOT NULL DEFAULT 'breakfast',
      ADD COLUMN to_slot TEXT NOT NULL DEFAULT 'late';
    ALTER TABLE shopping_list_overlays
      DROP CONSTRAINT shopping_list_overlays_pkey;
    ALTER TABLE shopping_list_overlays
      ADD PRIMARY KEY (from_date, to_date, from_slot, to_slot, source_key);
    ALTER TABLE shopping_list_overlays
      ALTER COLUMN from_slot DROP DEFAULT,
      ALTER COLUMN to_slot DROP DEFAULT;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
      AND column_name = 'category'
  ) THEN
    ALTER TABLE recipe_ingredients
      ADD COLUMN category TEXT NOT NULL DEFAULT 'Прочее';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
      AND column_name = 'name_original'
  ) THEN
    ALTER TABLE recipe_ingredients
      ADD COLUMN name_original TEXT NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
  ) AND NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
      AND column_name = 'ai_run_id'
  ) THEN
    ALTER TABLE recipe_ingredients
      ADD COLUMN ai_run_id UUID NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS recipe_ingredients_ai_run_id_idx ON recipe_ingredients (ai_run_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'shopping_list_manual_items'
  ) THEN
    DROP TABLE shopping_list_manual_items;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'shopping_list_overlays'
      AND column_name = 'hidden'
  ) THEN
    ALTER TABLE shopping_list_overlays DROP COLUMN hidden;
  END IF;
END $$;
