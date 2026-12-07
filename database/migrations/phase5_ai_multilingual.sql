-- SIRAssist Phase 5: language preference and translation cache.
-- Run only after taking a database backup. This migration is additive and preserves existing rows.

SET @has_language_column = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'User_Account' AND COLUMN_NAME = 'preferred_language'
);
SET @add_language_column = IF(
  @has_language_column = 0,
  'ALTER TABLE User_Account ADD COLUMN preferred_language VARCHAR(5) NOT NULL DEFAULT ''en'' AFTER active',
  'SELECT 1'
);
PREPARE add_language_column FROM @add_language_column;
EXECUTE add_language_column;
DEALLOCATE PREPARE add_language_column;

CREATE TABLE IF NOT EXISTS Translation_Cache (
  cache_id BIGINT AUTO_INCREMENT PRIMARY KEY,
  source_hash CHAR(64) NOT NULL,
  source_language VARCHAR(5) NOT NULL DEFAULT 'en',
  target_language VARCHAR(5) NOT NULL,
  original_text TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  translation_source ENUM('LOCAL', 'AI', 'FALLBACK') NOT NULL DEFAULT 'FALLBACK',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_translation_cache (source_hash, target_language)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
