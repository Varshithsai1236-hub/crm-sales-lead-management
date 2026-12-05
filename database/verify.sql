-- ============================================================================
-- Verification Script: Tables, Sample Rows & Foreign-Key Relationship Evidence
-- Run in MySQL Workbench after schema.sql and seed.sql
-- ============================================================================

USE crm_lead_db;

-- 1. Show all tables in the schema
SHOW TABLES;

-- 2. Verify row counts across all 5 entities
SELECT 'companies'     AS table_name, COUNT(*) AS row_count FROM companies
UNION ALL
SELECT 'contacts'      AS table_name, COUNT(*) AS row_count FROM contacts
UNION ALL
SELECT 'leads'         AS table_name, COUNT(*) AS row_count FROM leads
UNION ALL
SELECT 'activities'    AS table_name, COUNT(*) AS row_count FROM activities
UNION ALL
SELECT 'opportunities' AS table_name, COUNT(*) AS row_count FROM opportunities;

-- 3. Foreign-key relationship evidence from MySQL metadata
SELECT
    TABLE_NAME,
    CONSTRAINT_NAME,
    COLUMN_NAME,
    REFERENCED_TABLE_NAME,
    REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'crm_lead_db'
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- 4. Inspect sample rows from each table
SELECT * FROM companies;
SELECT * FROM contacts;
SELECT * FROM leads;
SELECT * FROM activities;
SELECT * FROM opportunities;

-- 5. End-to-end relational join preview (Company -> Contact -> Lead -> Opportunity)
SELECT
    c.company_name,
    CONCAT(ct.first_name, ' ', ct.last_name) AS contact_name,
    l.lead_id,
    l.status AS lead_status,
    l.assigned_to,
    o.opportunity_name,
    o.stage,
    o.estimated_value
FROM leads l
JOIN companies c       ON l.company_id = c.company_id
LEFT JOIN contacts ct  ON l.contact_id = ct.contact_id
LEFT JOIN opportunities o ON o.lead_id = l.lead_id
ORDER BY l.lead_id, o.opportunity_id;
