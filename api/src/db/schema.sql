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
  kcal NUMERIC NULL CHECK (kcal IS NULL OR kcal >= 0),
  protein NUMERIC NULL CHECK (protein IS NULL OR protein >= 0),
  fat NUMERIC NULL CHECK (fat IS NULL OR fat >= 0),
  carbs NUMERIC NULL CHECK (carbs IS NULL OR carbs >= 0),
  nutrition_source TEXT NULL
    CHECK (
      nutrition_source IS NULL
      OR nutrition_source IN ('manual', 'reference_ru', 'ai')
    ),
  amount_grams NUMERIC NULL CHECK (amount_grams IS NULL OR amount_grams > 0),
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

CREATE TABLE IF NOT EXISTS nutrition_reference (
  name_normalized TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  kcal NUMERIC NOT NULL CHECK (kcal >= 0),
  protein NUMERIC NOT NULL CHECK (protein >= 0),
  fat NUMERIC NOT NULL CHECK (fat >= 0),
  carbs NUMERIC NOT NULL CHECK (carbs >= 0)
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brand TEXT NULL,
  owner TEXT NOT NULL CHECK (owner IN ('system', 'user')),
  default_unit TEXT NOT NULL CHECK (default_unit IN ('г', 'мл', 'шт')),
  typical_piece_grams NUMERIC NULL
    CHECK (typical_piece_grams IS NULL OR typical_piece_grams > 0),
  kcal NUMERIC NULL CHECK (kcal IS NULL OR kcal >= 0),
  protein NUMERIC NULL CHECK (protein IS NULL OR protein >= 0),
  fat NUMERIC NULL CHECK (fat IS NULL OR fat >= 0),
  carbs NUMERIC NULL CHECK (carbs IS NULL OR carbs >= 0),
  nutrition_basis TEXT NULL
    CHECK (nutrition_basis IS NULL OR nutrition_basis IN ('per100g', 'perServing')),
  nutrition_basis_grams NUMERIC NULL
    CHECK (nutrition_basis_grams IS NULL OR nutrition_basis_grams > 0),
  nutrition_source TEXT NULL
    CHECK (
      nutrition_source IS NULL
      OR nutrition_source IN ('manual', 'reference_ru', 'ai')
    )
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
  serving_mode TEXT NULL CHECK (serving_mode IS NULL OR serving_mode IN ('portions', 'eaters')),
  portions INTEGER NULL CHECK (portions IS NULL OR portions >= 1),
  eater_member_ids TEXT[] NULL,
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

DO $$
BEGIN
  IF to_regclass('public.meal_plan_entries') IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'meal_plan_entries'
      AND column_name = 'serving_mode'
  ) THEN
    ALTER TABLE meal_plan_entries
      ADD COLUMN serving_mode TEXT NULL,
      ADD COLUMN portions INTEGER NULL,
      ADD COLUMN eater_member_ids TEXT[] NULL;
  END IF;

  UPDATE meal_plan_entries e
  SET serving_mode = 'portions',
      portions = CASE
        WHEN e.kind = 'recipe' THEN COALESCE(
          (SELECT r.servings FROM recipes r WHERE r.id = e.recipe_id),
          1
        )
        ELSE 1
      END,
      eater_member_ids = NULL
  WHERE e.role = 'main'
    AND e.serving_mode IS NULL;

  UPDATE meal_plan_entries
  SET serving_mode = NULL,
      portions = NULL,
      eater_member_ids = NULL
  WHERE role = 'side'
    AND (
      serving_mode IS NOT NULL
      OR portions IS NOT NULL
      OR eater_member_ids IS NOT NULL
    );

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_serving_mode_check'
  ) THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_serving_mode_check
      CHECK (serving_mode IS NULL OR serving_mode IN ('portions', 'eaters'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_portions_check'
  ) THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_portions_check
      CHECK (portions IS NULL OR portions >= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'meal_plan_entries_serving_shape'
  ) THEN
    ALTER TABLE meal_plan_entries
      ADD CONSTRAINT meal_plan_entries_serving_shape CHECK (
        (
          role = 'side'
          AND serving_mode IS NULL
          AND portions IS NULL
          AND eater_member_ids IS NULL
        )
        OR (
          role = 'main'
          AND serving_mode = 'portions'
          AND portions IS NOT NULL
          AND portions >= 1
          AND eater_member_ids IS NULL
        )
        OR (
          role = 'main'
          AND serving_mode = 'eaters'
          AND portions IS NULL
          AND eater_member_ids IS NOT NULL
          AND cardinality(eater_member_ids) >= 1
        )
      );
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.products') IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'kcal'
  ) THEN
    ALTER TABLE products
      ADD COLUMN kcal NUMERIC NULL,
      ADD COLUMN protein NUMERIC NULL,
      ADD COLUMN fat NUMERIC NULL,
      ADD COLUMN carbs NUMERIC NULL,
      ADD COLUMN nutrition_basis TEXT NULL,
      ADD COLUMN nutrition_basis_grams NUMERIC NULL,
      ADD COLUMN nutrition_source TEXT NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_kcal_check') THEN
    ALTER TABLE products ADD CONSTRAINT products_kcal_check CHECK (kcal IS NULL OR kcal >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_protein_check') THEN
    ALTER TABLE products ADD CONSTRAINT products_protein_check CHECK (protein IS NULL OR protein >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_fat_check') THEN
    ALTER TABLE products ADD CONSTRAINT products_fat_check CHECK (fat IS NULL OR fat >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_carbs_check') THEN
    ALTER TABLE products ADD CONSTRAINT products_carbs_check CHECK (carbs IS NULL OR carbs >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_nutrition_basis_check') THEN
    ALTER TABLE products
      ADD CONSTRAINT products_nutrition_basis_check
      CHECK (nutrition_basis IS NULL OR nutrition_basis IN ('per100g', 'perServing'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_nutrition_basis_grams_check') THEN
    ALTER TABLE products
      ADD CONSTRAINT products_nutrition_basis_grams_check
      CHECK (nutrition_basis_grams IS NULL OR nutrition_basis_grams > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'products_nutrition_source_check') THEN
    ALTER TABLE products
      ADD CONSTRAINT products_nutrition_source_check
      CHECK (
        nutrition_source IS NULL
        OR nutrition_source IN ('manual', 'reference_ru', 'ai')
      );
  END IF;
END $$;

DO $$
BEGIN
  IF to_regclass('public.recipe_ingredients') IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'recipe_ingredients'
      AND column_name = 'kcal'
  ) THEN
    ALTER TABLE recipe_ingredients
      ADD COLUMN kcal NUMERIC NULL,
      ADD COLUMN protein NUMERIC NULL,
      ADD COLUMN fat NUMERIC NULL,
      ADD COLUMN carbs NUMERIC NULL,
      ADD COLUMN nutrition_source TEXT NULL,
      ADD COLUMN amount_grams NUMERIC NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recipe_ingredients_kcal_check') THEN
    ALTER TABLE recipe_ingredients
      ADD CONSTRAINT recipe_ingredients_kcal_check CHECK (kcal IS NULL OR kcal >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recipe_ingredients_protein_check') THEN
    ALTER TABLE recipe_ingredients
      ADD CONSTRAINT recipe_ingredients_protein_check CHECK (protein IS NULL OR protein >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recipe_ingredients_fat_check') THEN
    ALTER TABLE recipe_ingredients
      ADD CONSTRAINT recipe_ingredients_fat_check CHECK (fat IS NULL OR fat >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recipe_ingredients_carbs_check') THEN
    ALTER TABLE recipe_ingredients
      ADD CONSTRAINT recipe_ingredients_carbs_check CHECK (carbs IS NULL OR carbs >= 0);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'recipe_ingredients_nutrition_source_check'
  ) THEN
    ALTER TABLE recipe_ingredients
      ADD CONSTRAINT recipe_ingredients_nutrition_source_check
      CHECK (
        nutrition_source IS NULL
        OR nutrition_source IN ('manual', 'reference_ru', 'ai')
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'recipe_ingredients_amount_grams_check') THEN
    ALTER TABLE recipe_ingredients
      ADD CONSTRAINT recipe_ingredients_amount_grams_check
      CHECK (amount_grams IS NULL OR amount_grams > 0);
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS family_members (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sex TEXT NOT NULL CHECK (sex IN ('m', 'f')),
  birth_date DATE NULL,
  age_years NUMERIC NULL CHECK (age_years IS NULL OR age_years >= 0),
  activity TEXT NOT NULL CHECK (activity IN ('low', 'moderate', 'high', 'very_high')),
  height_cm NUMERIC NULL CHECK (height_cm IS NULL OR height_cm > 0),
  weight_kg NUMERIC NULL CHECK (weight_kg IS NULL OR weight_kg > 0),
  daily_kcal_override INTEGER NULL
    CHECK (daily_kcal_override IS NULL OR daily_kcal_override >= 1),
  CHECK (birth_date IS NOT NULL OR age_years IS NOT NULL)
);

