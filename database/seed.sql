-- ============================================================================
-- Sample Seed Data for Customer Relationship & Sales Lead Management System
-- Run this AFTER schema.sql
-- ============================================================================

USE crm_lead_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE opportunities;
TRUNCATE TABLE activities;
TRUNCATE TABLE leads;
TRUNCATE TABLE contacts;
TRUNCATE TABLE companies;
SET FOREIGN_KEY_CHECKS = 1;

-- ----------------------------------------------------------------------------
-- 1. Companies (5 records: 4 ACTIVE, 1 INACTIVE with no downstream children)
-- ----------------------------------------------------------------------------
INSERT INTO companies (company_id, company_name, industry, website, city, phone, status) VALUES
(1, 'Apex Tech Solutions',       'Information Technology', 'https://apextech.example.com',    'Bengaluru', '080-41122334', 'ACTIVE'),
(2, 'GreenGrid Energy Pvt Ltd',  'Renewable Energy',       'https://greengrid.example.com',   'Hyderabad', '040-23344556', 'ACTIVE'),
(3, 'MedCore Diagnostics',       'Healthcare',             'https://medcore.example.com',     'Chennai',   '044-28899001', 'ACTIVE'),
(4, 'BlueWave Logistics',        'Supply Chain',           'https://bluewave.example.com',    'Mumbai',    '022-66554433', 'ACTIVE'),
(5, 'Starlight Retail Co',       'Retail',                 'https://starlight.example.com',   'Pune',      '020-25566778', 'INACTIVE');

-- ----------------------------------------------------------------------------
-- 2. Contacts (6 records; Contact 6 is not linked to any lead for delete testing)
-- ----------------------------------------------------------------------------
INSERT INTO contacts (contact_id, company_id, first_name, last_name, designation, email, phone) VALUES
(1, 1, 'Aarav',   'Sharma',   'VP Engineering',      'aarav.sharma@apextech.example.com',     '9845011223'),
(2, 1, 'Sneha',   'Nair',     'Procurement Lead',    'sneha.nair@apextech.example.com',       '9845099887'),
(3, 2, 'Rohan',   'Reddy',    'Operations Director', 'rohan.reddy@greengrid.example.com',     '9849012345'),
(4, 3, 'Priya',   'Menon',    'IT Manager',          'priya.menon@medcore.example.com',       '9840054321'),
(5, 4, 'Vikram',  'Desai',    'Fleet Head',          'vikram.desai@bluewave.example.com',     '9820067890'),
(6, 2, 'Kavya',   'Kulkarni', 'Finance Analyst',     'kavya.kulkarni@greengrid.example.com',  '9849077665');

-- ----------------------------------------------------------------------------
-- 3. Leads (6 records; Lead 4 demonstrates optional contact_id = NULL)
-- ----------------------------------------------------------------------------
INSERT INTO leads (lead_id, lead_source, company_id, contact_id, assigned_to, created_date, status, rating, notes) VALUES
(1, 'Website',    1, 1,    'Varshith Kumar', '2026-11-10', 'QUALIFIED',   'HOT',  'Requested enterprise CRM licensing proposal for 120 users.'),
(2, 'Referral',   2, 3,    'Ananya Rao',     '2026-11-14', 'QUALIFIED',   'HOT',  'Looking to track solar plant B2B deals across South India.'),
(3, 'LinkedIn',   3, 4,    'Varshith Kumar', '2026-11-20', 'CONTACTED',   'WARM', 'Initial discovery call done; demo requested next week.'),
(4, 'Trade Show', 4, NULL, 'Karthik Verma',  '2026-11-25', 'NEW',         'WARM', 'Met logistics team at Mumbai Expo; primary contact to be confirmed.'),
(5, 'Cold Call',  1, 2,    'Ananya Rao',     '2026-11-28', 'QUALIFIED',   'HOT',  'Interested in automated analytics add-on module.'),
(6, 'Website',    4, 5,    'Karthik Verma',  '2026-11-05', 'UNQUALIFIED', 'COLD', 'Budget frozen until next financial quarter.');

-- ----------------------------------------------------------------------------
-- 4. Activities (7 records: mix of completed, upcoming, and overdue follow-ups)
-- ----------------------------------------------------------------------------
INSERT INTO activities (activity_id, lead_id, activity_type, subject, due_date, completed_date, outcome, notes) VALUES
(1, 1, 'CALL',      'Qualification Call',             '2026-11-12 11:00:00', '2026-11-12 11:25:00', 'Qualified - Budget Confirmed', 'Confirmed 120 seats and Q1 rollout timeline.'),
(2, 1, 'DEMO',      'Product Architecture Demo',      '2026-11-18 15:00:00', '2026-11-18 16:00:00', 'Positive Feedback',            'Engineering team approved REST API integration.'),
(3, 2, 'MEETING',   'Requirement Gathering Workshop', '2026-11-19 10:30:00', '2026-11-19 11:45:00', 'Scope Finalized',              'Prepared custom pipeline stages for GreenGrid.'),
(4, 2, 'FOLLOW_UP', 'Send Final Pricing Sheet',       '2026-12-01 14:00:00', NULL,                  NULL,                           'Overdue follow-up: share revised annual pricing.'),
(5, 3, 'CALL',      'Schedule Live Demo',             '2026-12-05 11:30:00', NULL,                  NULL,                           'Confirm availability of MedCore clinical lead.'),
(6, 4, 'EMAIL',     'Intro Deck & Contact Check',     '2026-12-06 09:30:00', NULL,                  NULL,                           'Request direct decision-maker contact details.'),
(7, 5, 'FOLLOW_UP', 'Analytics Add-on Walkthrough',   '2026-12-08 16:00:00', NULL,                  NULL,                           'Walk through reporting dashboard with Sneha.');

-- ----------------------------------------------------------------------------
-- 5. Opportunities (5 records linked to qualified leads)
-- ----------------------------------------------------------------------------
INSERT INTO opportunities (opportunity_id, lead_id, opportunity_name, estimated_value, expected_close_date, stage, probability) VALUES
(1, 1, 'Apex Enterprise CRM Rollout',       480000.00, '2026-12-22', 'NEGOTIATION', 75),
(2, 1, 'Apex Onboarding & Training Pack',    65000.00, '2026-12-28', 'PROPOSAL',    60),
(3, 2, 'GreenGrid B2B Sales Tracker',       320000.00, '2026-12-18', 'CLOSED_WON', 100),
(4, 5, 'Apex Analytics Add-on License',     145000.00, '2027-01-15', 'DISCOVERY',   30),
(5, 2, 'GreenGrid Mobile Field App Pilot',   95000.00, '2026-12-10', 'CLOSED_LOST',  0);
