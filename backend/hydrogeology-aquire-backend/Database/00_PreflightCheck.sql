/*==============================================================================
  Hydrogeology Acquire - Preflight check
  Run this FIRST. It changes nothing; it only reports whether 01 and 02 will
  succeed with the permissions you have.
==============================================================================*/

SET NOCOUNT ON;

PRINT N'--- Connection -------------------------------------------------------';
SELECT
    DB_NAME()               AS [Database],
    SUSER_SNAME()           AS [Login],
    USER_NAME()             AS [DatabaseUser],
    SCHEMA_NAME()           AS [DefaultSchema];

PRINT N'--- Required permissions ---------------------------------------------';
SELECT
    N'CREATE TABLE (database)' AS Permission,
    CASE WHEN HAS_PERMS_BY_NAME(NULL, NULL, 'CREATE TABLE') = 1
         THEN N'OK' ELSE N'MISSING' END AS [Status]
UNION ALL
SELECT
    N'ALTER on schema [dbo]',
    CASE WHEN HAS_PERMS_BY_NAME('dbo', 'SCHEMA', 'ALTER') = 1
         THEN N'OK' ELSE N'MISSING' END
UNION ALL
SELECT
    N'INSERT on schema [dbo]',
    CASE WHEN HAS_PERMS_BY_NAME('dbo', 'SCHEMA', 'INSERT') = 1
         THEN N'OK' ELSE N'MISSING' END
UNION ALL
SELECT
    N'SELECT on schema [dbo]',
    CASE WHEN HAS_PERMS_BY_NAME('dbo', 'SCHEMA', 'SELECT') = 1
         THEN N'OK' ELSE N'MISSING' END;

PRINT N'--- HG_ tables that already exist ------------------------------------';
-- Empty on a first run. On a re-run these are the tables 01 will skip.
SELECT  s.name AS [Schema], t.name AS [Table], t.create_date
FROM    sys.tables AS t
JOIN    sys.schemas AS s ON s.schema_id = t.schema_id
WHERE   t.name LIKE 'HG[_]%'
ORDER BY t.name;

PRINT N'--- Name collisions --------------------------------------------------';
-- Should return zero rows. Anything here means an existing object already uses
-- a name this install wants.
SELECT  N'Table' AS ObjectType, s.name AS [Schema], t.name AS [Name]
FROM    sys.tables AS t
JOIN    sys.schemas AS s ON s.schema_id = t.schema_id
WHERE   s.name = 'dbo'
  AND   t.name IN (
        'HG_CoordinateSystem','HG_HoleType','HG_Client','HG_SubContractor',
        'HG_Supplier','HG_Rig','HG_Material','HG_ScreenMaterial','HG_ScreenSlot',
        'HG_GravelSize','HG_ClayPlugType','HG_ThreadType','HG_DrillingDiameter',
        'HG_Diameter','HG_CasingEquipment','HG_Department','HG_Employee',
        'HG_Project','HG_DrillHole','HG_GeneralInfo','HG_LithologyLayer',
        'HG_TubingInstruction','HG_TubingInterval','HG_CompletionInstruction',
        'HG_FillingMaterial')
UNION ALL
SELECT  N'Constraint', SCHEMA_NAME(o.schema_id), o.name
FROM    sys.objects AS o
WHERE   o.name LIKE 'PK[_]HG[_]%' OR o.name LIKE 'FK[_]HG[_]%'
   OR   o.name LIKE 'UQ[_]HG[_]%' OR o.name LIKE 'CK[_]HG[_]%'
   OR   o.name LIKE 'DF[_]HG[_]%';

PRINT N'--- Preflight complete -----------------------------------------------';
GO
