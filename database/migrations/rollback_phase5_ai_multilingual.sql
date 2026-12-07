-- Run only after verifying that no application code still depends on Phase 5 data.
DROP TABLE IF EXISTS Translation_Cache;

SET @has_language_column = (
  SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'User_Account' AND COLUMN_NAME = 'preferred_language'
);
SET @drop_language_column = IF(
  @has_language_column = 1,
  'ALTER TABLE User_Account DROP COLUMN preferred_language',
  'SELECT 1'
);
PREPARE drop_language_column FROM @drop_language_column;
EXECUTE drop_language_column;
DEALLOCATE PREPARE drop_language_column;
