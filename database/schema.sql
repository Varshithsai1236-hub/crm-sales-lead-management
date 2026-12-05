-- ============================================================================
-- Customer Relationship and Sales Lead Management System
-- MySQL 8.x InnoDB Schema Script
-- ============================================================================

CREATE DATABASE IF NOT EXISTS crm_lead_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE crm_lead_db;

-- Drop tables in reverse dependency order for clean re-runs
DROP TABLE IF EXISTS opportunities;
DROP TABLE IF EXISTS activities;
DROP TABLE IF EXISTS leads;
DROP TABLE IF EXISTS contacts;
DROP TABLE IF EXISTS companies;

-- ----------------------------------------------------------------------------
-- 1. Company
-- ----------------------------------------------------------------------------
CREATE TABLE companies (
    company_id   BIGINT       NOT NULL AUTO_INCREMENT,
    company_name VARCHAR(150) NOT NULL,
    industry     VARCHAR(100) NOT NULL,
    website      VARCHAR(200) NULL,
    city         VARCHAR(100) NOT NULL,
    phone        VARCHAR(20)  NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT pk_companies PRIMARY KEY (company_id),
    CONSTRAINT uq_companies_name UNIQUE (company_name),
    CONSTRAINT chk_companies_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. Contact (Each contact belongs to one company)
-- ----------------------------------------------------------------------------
CREATE TABLE contacts (
    contact_id  BIGINT       NOT NULL AUTO_INCREMENT,
    company_id  BIGINT       NOT NULL,
    first_name  VARCHAR(80)  NOT NULL,
    last_name   VARCHAR(80)  NOT NULL,
    designation VARCHAR(100) NULL,
    email       VARCHAR(150) NOT NULL,
    phone       VARCHAR(20)  NOT NULL,
    CONSTRAINT pk_contacts PRIMARY KEY (contact_id),
    CONSTRAINT uq_contacts_email UNIQUE (email),
    CONSTRAINT fk_contacts_company FOREIGN KEY (company_id)
        REFERENCES companies (company_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_contacts_company_id ON contacts (company_id);

-- ----------------------------------------------------------------------------
-- 3. Lead (Linked to a company and optionally a contact)
-- ----------------------------------------------------------------------------
CREATE TABLE leads (
    lead_id      BIGINT       NOT NULL AUTO_INCREMENT,
    lead_source  VARCHAR(60)  NOT NULL,
    company_id   BIGINT       NOT NULL,
    contact_id   BIGINT       NULL,
    assigned_to  VARCHAR(100) NOT NULL,
    created_date DATE         NOT NULL,
    status       VARCHAR(30)  NOT NULL DEFAULT 'NEW',
    rating       VARCHAR(20)  NOT NULL DEFAULT 'WARM',
    notes        TEXT         NULL,
    CONSTRAINT pk_leads PRIMARY KEY (lead_id),
    CONSTRAINT fk_leads_company FOREIGN KEY (company_id)
        REFERENCES companies (company_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_leads_contact FOREIGN KEY (contact_id)
        REFERENCES contacts (contact_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_leads_status CHECK (status IN ('NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED', 'ARCHIVED')),
    CONSTRAINT chk_leads_rating CHECK (rating IN ('HOT', 'WARM', 'COLD'))
) ENGINE=InnoDB;

CREATE INDEX idx_leads_company_id ON leads (company_id);
CREATE INDEX idx_leads_contact_id ON leads (contact_id);
CREATE INDEX idx_leads_status     ON leads (status);

-- ----------------------------------------------------------------------------
-- 4. Activity (Follow-up calls, meetings, emails, etc. linked to a lead)
-- ----------------------------------------------------------------------------
CREATE TABLE activities (
    activity_id    BIGINT       NOT NULL AUTO_INCREMENT,
    lead_id        BIGINT       NOT NULL,
    activity_type  VARCHAR(30)  NOT NULL,
    subject        VARCHAR(150) NOT NULL,
    due_date       DATETIME     NOT NULL,
    completed_date DATETIME     NULL,
    outcome        VARCHAR(150) NULL,
    notes          TEXT         NULL,
    CONSTRAINT pk_activities PRIMARY KEY (activity_id),
    CONSTRAINT fk_activities_lead FOREIGN KEY (lead_id)
        REFERENCES leads (lead_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_activities_type CHECK (activity_type IN ('CALL', 'MEETING', 'EMAIL', 'FOLLOW_UP', 'DEMO'))
) ENGINE=InnoDB;

CREATE INDEX idx_activities_lead_id  ON activities (lead_id);
CREATE INDEX idx_activities_due_date ON activities (due_date);

-- ----------------------------------------------------------------------------
-- 5. Opportunity (Sales pipeline deals generated from a qualified lead)
-- ----------------------------------------------------------------------------
CREATE TABLE opportunities (
    opportunity_id      BIGINT         NOT NULL AUTO_INCREMENT,
    lead_id             BIGINT         NOT NULL,
    opportunity_name    VARCHAR(150)   NOT NULL,
    estimated_value     DECIMAL(12, 2) NOT NULL,
    expected_close_date DATE           NOT NULL,
    stage               VARCHAR(30)    NOT NULL DEFAULT 'DISCOVERY',
    probability         INT            NOT NULL DEFAULT 25,
    CONSTRAINT pk_opportunities PRIMARY KEY (opportunity_id),
    CONSTRAINT fk_opportunities_lead FOREIGN KEY (lead_id)
        REFERENCES leads (lead_id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_opportunities_value CHECK (estimated_value >= 0),
    CONSTRAINT chk_opportunities_stage CHECK (stage IN ('DISCOVERY', 'PROPOSAL', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST')),
    CONSTRAINT chk_opportunities_prob CHECK (probability BETWEEN 0 AND 100)
) ENGINE=InnoDB;

CREATE INDEX idx_opportunities_lead_id ON opportunities (lead_id);
CREATE INDEX idx_opportunities_stage   ON opportunities (stage);
