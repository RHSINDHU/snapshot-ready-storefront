-- ALORII store schema (MySQL 8 / AWS RDS)
--
-- Ported from the project's original PostgreSQL store schema.
-- Differences from that PostgreSQL schema:
--   * PostgreSQL row-level security has no MySQL equivalent, so access rules now
--     live in the application layer instead of the database.
--   * `text[]` columns are stored as JSON arrays and `jsonb` as JSON.
--   * The inventory/stock-keeping triggers were not ported; stock is maintained
--     by the application.
--   * Every table is prefixed with `store_` so the storefront schema can share
--     the `alorii` database with the Pickbazar-derived REST API, whose TypeORM
--     entities own the unprefixed `categories`, `types`, `attachments` tables.
--     (The storefront catalogue is read by `src/lib/catalog.server.ts`.)
--
-- Apply with:
--   mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USERNAME" -p "$DB_NAME" < db/schema.mysql.sql

CREATE TABLE IF NOT EXISTS store_categories (
  id          CHAR(36)     NOT NULL DEFAULT (UUID()),
  name        VARCHAR(200) NOT NULL,
  slug        VARCHAR(200) NOT NULL,
  description TEXT         NULL,
  image_url   VARCHAR(2048) NULL,
  is_active   TINYINT(1)   NOT NULL DEFAULT 1,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY store_categories_slug_key (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_products (
  id                CHAR(36)      NOT NULL DEFAULT (UUID()),
  name              VARCHAR(200)  NOT NULL,
  description       TEXT          NULL,
  sku               VARCHAR(100)  NOT NULL,
  category_id       CHAR(36)      NOT NULL,
  price             DECIMAL(12,2) NOT NULL,
  currency          VARCHAR(3)    NOT NULL DEFAULT 'GBP',
  sale_price        DECIMAL(12,2) NULL,
  product_images    JSON          NOT NULL,
  material          VARCHAR(255)  NULL,
  product_type      VARCHAR(100)  NULL,
  weight_grams      DECIMAL(10,3) NULL,
  available_sizes   JSON          NOT NULL,
  available_colours JSON          NOT NULL,
  stock_quantity    INT           NOT NULL DEFAULT 0,
  is_published      TINYINT(1)    NOT NULL DEFAULT 0,
  is_featured       TINYINT(1)    NOT NULL DEFAULT 0,
  created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY store_products_sku_key (sku),
  KEY store_products_category_id_idx (category_id),
  KEY store_products_published_idx (is_published),
  CONSTRAINT store_products_category_fk FOREIGN KEY (category_id) REFERENCES store_categories (id),
  CONSTRAINT store_products_price_check CHECK (price >= 0),
  CONSTRAINT store_products_currency_check CHECK (currency IN ('CAD', 'USD', 'GBP')),
  CONSTRAINT store_products_sale_price_check CHECK (sale_price IS NULL OR (sale_price >= 0 AND sale_price <= price)),
  CONSTRAINT store_products_stock_quantity_check CHECK (stock_quantity >= 0),
  CONSTRAINT store_products_weight_grams_check CHECK (weight_grams IS NULL OR weight_grams >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_product_variants (
  id               CHAR(36)      NOT NULL DEFAULT (UUID()),
  product_id       CHAR(36)      NOT NULL,
  sku              VARCHAR(100)  NOT NULL,
  size             VARCHAR(100)  NULL,
  colour           VARCHAR(100)  NULL,
  price_adjustment DECIMAL(12,2) NOT NULL DEFAULT 0,
  stock_quantity   INT           NOT NULL DEFAULT 0,
  created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY store_product_variants_sku_key (sku),
  UNIQUE KEY store_product_variants_option_key (product_id, size, colour),
  KEY store_product_variants_product_id_idx (product_id),
  CONSTRAINT store_product_variants_product_fk FOREIGN KEY (product_id) REFERENCES store_products (id) ON DELETE CASCADE,
  CONSTRAINT store_product_variants_stock_quantity_check CHECK (stock_quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_inventory (
  id                  CHAR(36)  NOT NULL DEFAULT (UUID()),
  product_id          CHAR(36)  NOT NULL,
  variant_id          CHAR(36)  NULL,
  stock_quantity      INT       NOT NULL DEFAULT 0,
  low_stock_threshold INT       NOT NULL DEFAULT 5,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Generated columns emulate the partial unique indexes that keep one row per
  -- product (variant_id IS NULL) and one row per variant. They are VIRTUAL
  -- because InnoDB rejects ON DELETE CASCADE on the base columns of STORED
  -- generated columns.
  product_scope_key   CHAR(36)  GENERATED ALWAYS AS (IF(variant_id IS NULL, product_id, NULL)) VIRTUAL,
  variant_scope_key   CHAR(36)  GENERATED ALWAYS AS (variant_id) VIRTUAL,
  PRIMARY KEY (id),
  UNIQUE KEY store_inventory_product_unique_idx (product_scope_key),
  UNIQUE KEY store_inventory_variant_unique_idx (variant_scope_key),
  KEY store_inventory_product_id_idx (product_id),
  KEY store_inventory_variant_id_idx (variant_id),
  KEY store_inventory_variant_product_idx (variant_id, product_id),
  CONSTRAINT store_inventory_product_fk FOREIGN KEY (product_id) REFERENCES store_products (id) ON DELETE CASCADE,
  CONSTRAINT store_inventory_variant_fk FOREIGN KEY (variant_id) REFERENCES store_product_variants (id) ON DELETE CASCADE,
  CONSTRAINT store_inventory_stock_quantity_check CHECK (stock_quantity >= 0),
  CONSTRAINT store_inventory_low_stock_threshold_check CHECK (low_stock_threshold >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS store_inventory_adjustments (
  id                CHAR(36)     NOT NULL DEFAULT (UUID()),
  inventory_id      CHAR(36)     NOT NULL,
  previous_quantity INT          NOT NULL,
  new_quantity      INT          NOT NULL,
  quantity_change   INT          GENERATED ALWAYS AS (new_quantity - previous_quantity) STORED,
  reason            VARCHAR(255) NOT NULL,
  adjusted_by       CHAR(36)     NULL,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY store_inventory_adjustments_inventory_id_idx (inventory_id),
  CONSTRAINT store_inventory_adjustments_inventory_fk FOREIGN KEY (inventory_id) REFERENCES store_inventory (id) ON DELETE CASCADE,
  CONSTRAINT store_inventory_adjustments_previous_quantity_check CHECK (previous_quantity >= 0),
  CONSTRAINT store_inventory_adjustments_new_quantity_check CHECK (new_quantity >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
