# SalesDesk — Customer Relationship and Sales Lead Management System

**Domain:** Sales / Customer Operations  
**Stack:** Angular 22 + Bootstrap 5 · Spring Boot 4 (Java 21) + Spring Data JPA · MySQL 8 (InnoDB)

---

## 1. Project Structure

```text
LNTanti/
├── database/
│   ├── ER_DIAGRAM.md        # Mermaid ER diagram, relationships & integrity rules
│   ├── schema.sql           # MySQL 8 InnoDB schema (5 tables + PK/FK/UNIQUE/CHECK)
│   ├── seed.sql             # Sample data across all 5 entities
│   └── verify.sql           # Table, row-count, FK metadata & join verification
├── backend/
│   ├── pom.xml              # Spring Boot 4.2.0, Web MVC, Data JPA, Validation, MySQL
│   ├── mvnw.cmd             # Maven Wrapper
│   ├── application-local.properties.example
│   └── src/main/java/com/crm/leads/
│       ├── config/          # CORS configuration for Angular (:4200)
│       ├── controller/      # REST controllers (/api/*)
│       ├── dto/             # Request/Response records & ApiErrorResponse
│       ├── entity/          # 5 JPA entities + enums
│       ├── exception/       # GlobalExceptionHandler (@RestControllerAdvice)
│       ├── repository/      # Spring Data JPA repositories
│       └── service/         # Business rules, validation & delete-protection
├── frontend/
│   ├── package.json         # Angular 22 + Bootstrap 5 + Bootstrap Icons
│   ├── angular.json
│   └── src/app/
│       ├── core/            # Models, error parser, HttpClient services
│       ├── shared/          # SidebarNav, StatusBadge, ConfirmDialog, AlertBanner
│       └── features/        # Dashboard, Companies, Contacts, Leads, Activities, Opportunities
└── postman/
    └── CRM_Lead_Management.postman_collection.json
```

---

## 2. Database Setup (MySQL 8.x)

1. Ensure MySQL Server is running on `127.0.0.1:3306`.
2. Run [database/schema.sql](database/schema.sql) to create `crm_lead_db` and the 5 InnoDB tables (`companies`, `contacts`, `leads`, `activities`, `opportunities`).
3. Run [database/seed.sql](database/seed.sql) to populate sample records.
4. Optionally run [database/verify.sql](database/verify.sql) to verify tables, row counts, and foreign keys.

---

## 3. Running the Spring Boot Backend (`http://localhost:8080`)

Do **not** commit your MySQL password. Provide it via an environment variable or an untracked `backend/application-local.properties` file (see `backend/application-local.properties.example`).

```powershell
cd backend
$env:DB_PASSWORD = "YOUR_MYSQL_PASSWORD"
.\mvnw.cmd spring-boot:run
```

> `spring.jpa.hibernate.ddl-auto=validate` validates all 5 JPA entities directly against `crm_lead_db` on startup.

---

## 4. Running the Angular Frontend (`http://localhost:4200`)

```powershell
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser.

---

## 5. REST API Endpoint Summary

| Resource | Methods & Paths | Notes |
|---|---|---|
| **Dashboard** | `GET /api/dashboard` | Lead counts by status, pipeline totals by stage, due/overdue activities |
| **Companies** | `GET/POST /api/companies`, `GET/PUT/DELETE /api/companies/{id}`, `PATCH /api/companies/{id}/status` | Unique `companyName`; `DELETE` blocked (`409`) if Contacts or Leads exist |
| **Contacts** | `GET/POST /api/contacts`, `GET/PUT/DELETE /api/contacts/{id}` | Valid unique `email`; `DELETE` blocked (`409`) if Leads reference contact |
| **Leads** | `GET/POST /api/leads`, `POST /api/leads/quick`, `GET/PUT/DELETE /api/leads/{id}`, `PATCH /api/leads/{id}/status` | Linked to Company + optional Contact (`quick` creates inline Company/Contact atomically); `DELETE` blocked (`409`) if Activities/Opportunities exist |
| **Activities** | `GET/POST /api/activities`, `GET/PUT/DELETE /api/activities/{id}`, `PATCH /api/activities/{id}/complete` | Requires `outcome` when marking completed |
| **Opportunities** | `GET/POST /api/opportunities`, `GET/PUT/DELETE /api/opportunities/{id}` | Requires parent Lead status `QUALIFIED`; `estimatedValue >= 0`; `probability` `0..100` |

---

## 6. Postman & Verification Scenarios

Import [postman/CRM_Lead_Management.postman_collection.json](postman/CRM_Lead_Management.postman_collection.json) into Postman to test valid CRUD operations as well as rejected inputs (`400` invalid email, `400` negative opportunity value, `409` blocked parent delete).
