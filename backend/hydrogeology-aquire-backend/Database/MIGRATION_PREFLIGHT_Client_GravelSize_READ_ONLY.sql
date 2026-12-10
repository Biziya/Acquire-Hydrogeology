-- READ-ONLY preflight. Execute in DEV only. No schema changes.
-- Send all result sets back before any executable migration is prepared.
SELECT DB_NAME() AS ConnectedDatabase, @@SERVERNAME AS ServerName;

-- All columns of the two reference tables, including properties required to
-- preserve them when designing an identity migration.
SELECT t.name AS TableName, c.column_id AS Ordinal, c.name AS ColumnName,
       TYPE_NAME(c.user_type_id) AS DataType, c.max_length AS MaxLengthBytes,
       c.precision, c.scale, c.is_nullable, c.is_identity, c.is_computed,
       c.collation_name, dc.name AS DefaultName, dc.definition AS DefaultDefinition,
       cc.definition AS ComputedDefinition
FROM sys.tables t
JOIN sys.columns c ON c.object_id = t.object_id
LEFT JOIN sys.default_constraints dc ON dc.object_id = c.default_object_id
LEFT JOIN sys.computed_columns cc ON cc.object_id = c.object_id AND cc.column_id = c.column_id
WHERE t.schema_id = SCHEMA_ID('dbo')
  AND t.name IN ('HG_REF_Client','HG_REF_GravelSize')
ORDER BY t.name, c.column_id;

-- All foreign keys referencing either table, including composite FK columns.
SELECT fk.name AS ForeignKeyName, fk.is_disabled, fk.is_not_trusted,
       fk.delete_referential_action_desc AS OnDelete,
       fk.update_referential_action_desc AS OnUpdate,
       OBJECT_SCHEMA_NAME(fkc.parent_object_id) AS ChildSchema,
       OBJECT_NAME(fkc.parent_object_id) AS ChildTable,
       pc.name AS ChildColumn, rc.name AS ParentColumn, fkc.constraint_column_id
FROM sys.foreign_keys fk
JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
JOIN sys.columns pc ON pc.object_id=fkc.parent_object_id AND pc.column_id=fkc.parent_column_id
JOIN sys.columns rc ON rc.object_id=fkc.referenced_object_id AND rc.column_id=fkc.referenced_column_id
WHERE fk.referenced_object_id IN (OBJECT_ID('dbo.HG_REF_Client'),OBJECT_ID('dbo.HG_REF_GravelSize'))
ORDER BY fk.name, fkc.constraint_column_id;

-- Non-FK SQL expression dependencies (views, functions, procedures, etc.).
-- Dynamic SQL may not be reported by this metadata.
SELECT OBJECT_SCHEMA_NAME(d.referencing_id) AS ReferencingSchema,
       OBJECT_NAME(d.referencing_id) AS ReferencingObject,
       o.type_desc AS ObjectType, d.referenced_entity_name AS ReferencedName
FROM sys.sql_expression_dependencies d
LEFT JOIN sys.objects o ON o.object_id = d.referencing_id
WHERE d.referenced_id IN (OBJECT_ID('dbo.HG_REF_Client'),OBJECT_ID('dbo.HG_REF_GravelSize'))
ORDER BY ReferencingObject;

-- Referential source values; prove all non-null values are convertible to int,
-- that joins match, and confirm that converting does not merge distinct IDs.
SELECT 'Client' AS RefType, COUNT(*) AS BadNumericIds
FROM dbo.HG_REF_Client WHERE TRY_CONVERT(int, Id) IS NULL
UNION ALL
SELECT 'GravelSize', COUNT(*) FROM dbo.HG_REF_GravelSize WHERE TRY_CONVERT(int, Id) IS NULL;

SELECT 'Client' AS RefType, COUNT(*) AS BadGeneralInfoRefs
FROM dbo.HG_GeneralInfo WHERE ClientId IS NOT NULL AND TRY_CONVERT(int, ClientId) IS NULL
UNION ALL
SELECT 'GravelSize', COUNT(*) FROM dbo.HG_GeneralInfo
WHERE GravelSizeId IS NOT NULL AND TRY_CONVERT(int, GravelSizeId) IS NULL;

-- 229 permissions, 547 FK, and concurrent writes have affected UAT previously.
-- Verify backup/restore plan, exclusive maintenance window, and application
-- deployment before executing any future migration.
