-- ==============================================================================
-- SISA-BIJAK: Database Schema for XAMPP MySQL / MariaDB
-- Import via phpMyAdmin (http://localhost/phpmyadmin) -> Import -> Go
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `sisa_bijak`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `sisa_bijak`;

-- 1. Stores (Outlet / Profil Simulasi UMKM)
CREATE TABLE IF NOT EXISTS `stores` (
  `id` VARCHAR(64) NOT NULL,
  `profile_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `location` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Users (Role OWNER / STAFF)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `store_id` VARCHAR(64) NOT NULL,
  `email` VARCHAR(191) NOT NULL UNIQUE,
  `full_name` VARCHAR(255) NOT NULL,
  `role` ENUM('OWNER', 'STAFF') NOT NULL DEFAULT 'OWNER',
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_users_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Ingredients (Master Bahan Baku & Stok Gudang Saat Ini)
CREATE TABLE IF NOT EXISTS `ingredients` (
  `id` VARCHAR(64) NOT NULL,
  `store_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `unit` VARCHAR(32) NOT NULL,
  `cost_per_unit` DOUBLE NOT NULL DEFAULT 0,
  `safety_stock` DOUBLE NOT NULL DEFAULT 0,
  `current_stock` DOUBLE NOT NULL DEFAULT 0,
  `shelf_life_days` INT NOT NULL DEFAULT 7,
  `lead_time_days` INT NOT NULL DEFAULT 1,
  `category` VARCHAR(64) NOT NULL DEFAULT 'perishable',
  PRIMARY KEY (`id`),
  INDEX `idx_ingredients_store` (`store_id`),
  CONSTRAINT `fk_ing_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Menus (Produk Jadi)
CREATE TABLE IF NOT EXISTS `menus` (
  `id` VARCHAR(64) NOT NULL,
  `store_id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `price` DOUBLE NOT NULL DEFAULT 0,
  `base_demand` DOUBLE NOT NULL DEFAULT 30,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  INDEX `idx_menus_store` (`store_id`),
  CONSTRAINT `fk_menu_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Recipe BOMs (Bill of Materials Gramasi Bahan per 1 Porsi Menu)
CREATE TABLE IF NOT EXISTS `recipe_boms` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `store_id` VARCHAR(64) NOT NULL,
  `menu_id` VARCHAR(64) NOT NULL,
  `ingredient_id` VARCHAR(64) NOT NULL,
  `quantity_per_portion` DOUBLE NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_menu_ingredient` (`menu_id`, `ingredient_id`),
  CONSTRAINT `fk_bom_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bom_menu` FOREIGN KEY (`menu_id`) REFERENCES `menus`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bom_ing` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Daily Sales History (Histori POS + Cuaca untuk Training Model Regresi)
CREATE TABLE IF NOT EXISTS `daily_sales_history` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `store_id` VARCHAR(64) NOT NULL,
  `sale_date` DATE NOT NULL,
  `menu_id` VARCHAR(64) NOT NULL,
  `portions_sold` INT NOT NULL,
  `rainfall_mm` DOUBLE NOT NULL DEFAULT 0,
  `temperature_c` DOUBLE NOT NULL DEFAULT 28,
  `is_holiday` TINYINT(1) NOT NULL DEFAULT 0,
  `promo_active` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  INDEX `idx_sales_store_date` (`store_id`, `sale_date`),
  CONSTRAINT `fk_sales_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sales_menu` FOREIGN KEY (`menu_id`) REFERENCES `menus`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Daily Stock Opnames (Audit Fisik Closing Shift & Deteksi Selisih Dapur)
CREATE TABLE IF NOT EXISTS `daily_stock_opnames` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `store_id` VARCHAR(64) NOT NULL,
  `opname_date` DATE NOT NULL,
  `ingredient_id` VARCHAR(64) NOT NULL,
  `opening_stock` DOUBLE NOT NULL DEFAULT 0,
  `restock_qty` DOUBLE NOT NULL DEFAULT 0,
  `theoretical_usage` DOUBLE NOT NULL DEFAULT 0,
  `expected_closing` DOUBLE NOT NULL DEFAULT 0,
  `actual_remaining` DOUBLE NOT NULL,
  `variance_qty` DOUBLE NOT NULL DEFAULT 0,
  `variance_pct` DOUBLE NOT NULL DEFAULT 0,
  `audit_status` VARCHAR(32) NOT NULL DEFAULT 'NORMAL',
  `recorded_by` VARCHAR(100) NOT NULL DEFAULT 'Kitchen Staff',
  `recorded_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_opname_store_date` (`store_id`, `opname_date`),
  CONSTRAINT `fk_opname_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_opname_ing` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Procurement Plans (Hasil Prediksi + Klasifikasi Risiko + Reverse-BOM)
CREATE TABLE IF NOT EXISTS `procurement_plans` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `store_id` VARCHAR(64) NOT NULL,
  `plan_date` DATE NOT NULL,
  `ingredient_id` VARCHAR(64) NOT NULL,
  `gross_forecast_need` DOUBLE NOT NULL,
  `dynamic_safety_stock` DOUBLE NOT NULL,
  `current_stock` DOUBLE NOT NULL,
  `net_recommendation` DOUBLE NOT NULL,
  `risk_class` VARCHAR(32) NOT NULL,
  `risk_confidence` DOUBLE NOT NULL DEFAULT 0,
  `action_status` VARCHAR(32) NOT NULL,
  `estimated_cost` DOUBLE NOT NULL DEFAULT 0,
  `capital_saved` DOUBLE NOT NULL DEFAULT 0,
  `reason` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_proc_store_date` (`store_id`, `plan_date`),
  CONSTRAINT `fk_proc_store` FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_proc_ing` FOREIGN KEY (`ingredient_id`) REFERENCES `ingredients`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
