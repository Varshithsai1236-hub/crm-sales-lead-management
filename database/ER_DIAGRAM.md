# Entity-Relationship Diagram & Database Design

**Project:** Customer Relationship and Sales Lead Management System  
**Database Engine:** MySQL 8.x (InnoDB, `utf8mb4_unicode_ci`)  
**Schema Name:** `crm_lead_db`

---

## 1. ER Diagram

```mermaid
erDiagram
    COMPANY ||--o{ CONTACT : "has (1 to many)"
    COMPANY ||--o{ LEAD : "has (1 to many)"
    CONTACT |o--o{ LEAD : "optional primary contact (0..1 to many)"
    LEAD ||--o{ ACTIVITY : "tracks (1 to many)"
    LEAD ||--o{ OPPORTUNITY : "converts to (1 to many)"

    COMPANY {
        BIGINT company_id PK "AUTO_INCREMENT"
        VARCHAR(150) company_name UK "NOT NULL"
        VARCHAR(100) industry "NOT NULL"
        VARCHAR(200) website "NULL"
        VARCHAR(100) city "NOT NULL"
        VARCHAR(20) phone "NOT NULL"
        VARCHAR(20) status "NOT NULL (ACTIVE | INACTIVE)"
    }

    CONTACT {
        BIGINT contact_id PK "AUTO_INCREMENT"
        BIGINT company_id FK "NOT NULL -> COMPANY"
        VARCHAR(80) first_name "NOT NULL"
        VARCHAR(80) last_name "NOT NULL"
        VARCHAR(100) designation "NULL"
        VARCHAR(150) email UK "NOT NULL"
        VARCHAR(20) phone "NOT NULL"
    }

    LEAD {
        BIGINT lead_id PK "AUTO_INCREMENT"
        VARCHAR(60) lead_source "NOT NULL"
        BIGINT company_id FK "NOT NULL -> COMPANY"
        BIGINT contact_id FK "NULL (optional) -> CONTACT"
        VARCHAR(100) assigned_to "NOT NULL"
        DATE created_date "NOT NULL"
        VARCHAR(30) status "NOT NULL (NEW | CONTACTED | QUALIFIED | UNQUALIFIED | ARCHIVED)"
        VARCHAR(20) rating "NOT NULL (HOT | WARM | COLD)"
        TEXT notes "NULL"
    }

    ACTIVITY {
        BIGINT activity_id PK "AUTO_INCREMENT"
        BIGINT lead_id FK "NOT NULL -> LEAD"
        VARCHAR(30) activity_type "NOT NULL (CALL | MEETING | EMAIL | FOLLOW_UP | DEMO)"
        VARCHAR(150) subject "NOT NULL"
        DATETIME due_date "NOT NULL"
        DATETIME completed_date "NULL"
        VARCHAR(150) outcome "NULL"
        TEXT notes "NULL"
    }

    OPPORTUNITY {
        BIGINT opportunity_id PK "AUTO_INCREMENT"
        BIGINT lead_id FK "NOT NULL -> LEAD"
        VARCHAR(150) opportunity_name "NOT NULL"
        DECIMAL(12_2) estimated_value "NOT NULL (>= 0)"
        DATE expected_close_date "NOT NULL"
        VARCHAR(30) stage "NOT NULL (DISCOVERY | PROPOSAL | NEGOTIATION | CLOSED_WON | CLOSED_LOST)"
        INT probability "NOT NULL (0..100)"
    }
```

---

## 2. Relationships Summary

| Parent Entity | Child Entity | Cardinality | Optionality | FK Column | Delete Rule |
|---|---|---|---|---|---|
| `companies` | `contacts` | 1 : N | Mandatory (`NOT NULL`) | `contacts.company_id` | `ON DELETE RESTRICT` |
| `companies` | `leads` | 1 : N | Mandatory (`NOT NULL`) | `leads.company_id` | `ON DELETE RESTRICT` |
| `contacts` | `leads` | 1 : N | **Optional** (`NULL` allowed) | `leads.contact_id` | `ON DELETE RESTRICT` |
| `leads` | `activities` | 1 : N | Mandatory (`NOT NULL`) | `activities.lead_id` | `ON DELETE RESTRICT` |
| `leads` | `opportunities` | 1 : N | Mandatory (`NOT NULL`) | `opportunities.lead_id` | `ON DELETE RESTRICT` |

---

## 3. Integrity & Business Rules Enforced

1. **Five Persistent Entities Only:** `companies`, `contacts`, `leads`, `activities`, `opportunities`.
2. **Unique Business Identifiers:**
   - `companies.company_name` is `UNIQUE`.
   - `contacts.email` is `UNIQUE`.
3. **Numeric & Range Constraints:**
   - `opportunities.estimated_value` uses `DECIMAL(12, 2)` with `CHECK (estimated_value >= 0)`.
   - `opportunities.probability` uses `INT` with `CHECK (probability BETWEEN 0 AND 100)`.
4. **Controlled Status / Enum Values:**
   - `companies.status`: `ACTIVE`, `INACTIVE`
   - `leads.status`: `NEW`, `CONTACTED`, `QUALIFIED`, `UNQUALIFIED`, `ARCHIVED`
   - `leads.rating`: `HOT`, `WARM`, `COLD`
   - `activities.activity_type`: `CALL`, `MEETING`, `EMAIL`, `FOLLOW_UP`, `DEMO`
   - `opportunities.stage`: `DISCOVERY`, `PROPOSAL`, `NEGOTIATION`, `CLOSED_WON`, `CLOSED_LOST`
5. **Protected Deletion:**
   - All foreign keys use `ON DELETE RESTRICT` so a `Company`, `Contact`, or `Lead` with downstream records cannot be hard-deleted (blocked in both MySQL and Spring Boot with HTTP `409 Conflict`).
   - Master/parent records with dependencies can instead be deactivated/archived via `status` (`INACTIVE` for `Company`, `ARCHIVED` for `Lead`).
   - Note: `leads` is used instead of `lead` as the table name because `LEAD` is a reserved window-function keyword in MySQL 8.0+.
