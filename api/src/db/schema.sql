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

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NULL,
  owner TEXT NOT NULL CHECK (owner IN ('system', 'user')),
  default_unit TEXT NOT NULL CHECK (default_unit IN ('г', 'мл', 'шт')),
  typical_piece_grams NUMERIC NULL
    CHECK (typical_piece_grams IS NULL OR typical_piece_grams > 0)
);

CREATE TABLE IF NOT EXISTS meal_plan_entries (
  id TEXT PRIMARY KEY,
  date DATE NOT NULL,
  slot TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('recipe', 'product')),
  role TEXT NOT NULL CHECK (role IN ('main', 'side')),
  recipe_id TEXT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  product_id TEXT NULL REFERENCES products (id) ON DELETE CASCADE,
  quantity NUMERIC NULL,
  unit TEXT NULL CHECK (unit IS NULL OR unit IN ('г', 'мл', 'шт')),
  position INTEGER NOT NULL,
  UNIQUE (date, slot, position),
  CONSTRAINT meal_plan_entries_kind_xor CHECK (
    (
      kind = 'recipe'
      AND role = 'main'
      AND recipe_id IS NOT NULL
      AND product_id IS NULL
      AND quantity IS NULL
      AND unit IS NULL
    )
    OR (
      kind = 'product'
      AND product_id IS NOT NULL
      AND recipe_id IS NULL
      AND quantity IS NOT NULL
      AND quantity > 0
    )
  )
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

DO $$
BEGIN
  IF to_regclass('public.meal_plan_entries') IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'meal_plan_entries'
      AND column_name = 'kind'
  ) THEN
    ALTER TABLE meal_plan_entries
      ADD COLUMN kind TEXT NULL,
      ADD COLUMN role TEXT NULL,
      ADD COLUMN product_id TEXT NULL REFERENCES products (id) ON DELETE CASCADE,
      ADD COLUMN quantity NUMERIC NULL,
      ADD COLUMN unit TEXT NULL;
  END IF;

  UPDATE meal_plan_entries
  SET kind = 'recipe',
      role = 'main'
  WHERE kind IS NULL;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'meal_plan_entries'
      AND column_name = 'recipe_id'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE meal_plan_entries
      ALTER COLUMN recipe_id DROP NOT NULL;
  END IF;

  ALTER TABLE meal_plan_entries
    ALTER COLUMN kind SET NOT NULL,
    ALTER COLUMN role SET NOT NULL;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_kind_check') THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_kind_check CHECK (kind IN ('recipe', 'product'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_role_check') THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_role_check CHECK (role IN ('main', 'side'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_unit_check') THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_unit_check
      CHECK (unit IS NULL OR unit IN ('г', 'мл', 'шт'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_kind_xor') THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_kind_xor CHECK (
        (
          kind = 'recipe'
          AND role = 'main'
          AND recipe_id IS NOT NULL
          AND product_id IS NULL
          AND quantity IS NULL
          AND unit IS NULL
        )
        OR (
          kind = 'product'
          AND product_id IS NOT NULL
          AND recipe_id IS NULL
          AND quantity IS NOT NULL
          AND quantity > 0
        )
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS meal_plan_entries_product_id_idx ON meal_plan_entries (product_id);
