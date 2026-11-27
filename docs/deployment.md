# Deployment Architecture

## 1. Overview

Project: Khalashir Bari Development Organization

Bengali Name:
খালাছির বাড়ি উন্নয়নমূলক সংগঠন

The deployment architecture must provide
a simple, affordable, secure, and maintainable
hosting solution.

The platform will initially use managed
cloud services to avoid unnecessary
infrastructure complexity.

## 2. Deployment Technology Stack

| Component | Platform |
|---|---|
| Source Code | GitHub |
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |
| Media Storage | Cloudinary (proposed) |
| Domain | Custom domain when available |
| Communication | HTTPS |

The project will initially use eligible
free or low-cost hosting plans.

Hosting limits, acceptable-use policies,
and production eligibility must be verified
before public launch.

## 3. Deployment Principles

- Keep infrastructure simple.
- Minimize initial operating costs.
- Protect financial records.
- Protect private configuration.
- Maintain separate environments.
- Use secure production connections.
- Support database backup and recovery.
- Avoid unnecessary infrastructure services.
- Maintain a documented deployment process.

## 4. GitHub Repository

The project will use a single repository.

Repository structure:

    khalashir-bari/
    ├── frontend/
    ├── backend/
    ├── docs/
    ├── .gitignore
    └── README.md

Requirements:

- Use Git for version control.
- Keep the main branch stable.
- Commit important documentation.
- Commit application source code.
- Commit database migration files.
- Commit dependency lockfiles where applicable.
- Never commit private credentials.
- Never commit real donor records.
- Never commit private receipts.
- Never commit database backups.

A private GitHub repository is recommended
during initial development.

## 5. Application Environments

The project will maintain three
logical environments.

### 5.1 Development

Used for local application development.

Frontend:

    http://localhost:3000

Backend:

    http://localhost:8000

Database:

    Isolated development PostgreSQL database

Development data must be synthetic.

### 5.2 Testing

Used for automated and manual testing.

Requirements:

- Separate test database.
- Separate test configuration.
- Synthetic financial records.
- Safe database cleanup.
- No production credentials.
- No real donor information.

### 5.3 Production

Used by actual organization members
and public visitors.

Production components:

- Vercel frontend.
- Render backend.
- Neon PostgreSQL database.
- Approved external media storage.

Production data must remain isolated
from development and testing data.

## 6. Frontend Deployment

Platform:

    Vercel

Framework:

    Next.js

Language:

    TypeScript

Project root directory:

    frontend

Requirements:

- Production build must succeed.
- TypeScript checks must pass.
- Frontend dependencies must be reproducible.
- Environment variables must be configured.
- Public pages must remain accessible.
- Mobile layouts must work correctly.
- Protected routes must enforce access rules.
- Sensitive information must not enter
  the public frontend bundle.

Frontend deployment must not include
database credentials.

## 7. Backend Deployment

Platform:

    Render

Framework:

    FastAPI

Language:

    Python 3.13

Project root directory:

    backend

Proposed dependency installation command:

    python -m pip install -r requirements.txt

Proposed application start command:

    uvicorn app.main:app --host 0.0.0.0 --port $PORT

The exact Python version and commands
must be verified against the hosting
environment during deployment.

Backend requirements:

- Production debug mode disabled.
- Environment variables configured.
- Secure database connection.
- Authentication enabled.
- Authorization enforced.
- Financial validation enabled.
- Appropriate logging configured.
- Health endpoints available.
- Private credentials protected.

## 8. Backend Health Checks

Proposed endpoints:

    GET /health
    GET /ready

The health endpoint will verify
application availability.

The readiness endpoint will verify
required database connectivity and
other essential service dependencies.

Health responses must not expose
sensitive configuration or internal
database connection details.

## 9. Neon PostgreSQL Deployment

Platform:

    Neon

Database engine:

    PostgreSQL

ORM:

    SQLAlchemy

Migration tool:

    Alembic

Requirements:

- Use encrypted database connections.
- Maintain separate development and
  production database environments.
- Restrict database credentials.
- Use appropriate connection pooling.
- Apply reviewed database migrations.
- Protect financial data integrity.
- Monitor database resource usage.
- Maintain a backup and recovery strategy.

The frontend must never connect
directly to Neon PostgreSQL.

All database access must be controlled
through the backend.

## 10. Database Migrations

Alembic will manage database schema changes.

Proposed migration command:

    alembic upgrade head

Migration rules:

- Review migrations before deployment.
- Test migrations against an isolated database.
- Back up important data before risky changes.
- Run production migrations through a
  controlled deployment procedure.
- Prevent concurrent migration execution.
- Do not reset production databases.
- Do not casually delete financial records.
- Verify financial balances after migrations.

Migration execution must not depend on
every application instance independently
running schema updates during startup.

## 11. Environment Variables

Environment variables will configure
application behavior and external services.

### Backend Variables

Proposed configuration:

    APP_ENV
    DATABASE_URL
    SECRET_KEY
    ALLOWED_ORIGINS
    CLOUDINARY_CLOUD_NAME
    CLOUDINARY_API_KEY
    CLOUDINARY_API_SECRET

### Frontend Variables

Proposed configuration:

    NEXT_PUBLIC_SITE_URL
    BACKEND_API_URL

BACKEND_API_URL will be used by
server-side frontend code or the
same-origin API proxy where applicable.

Requirements:

- Store local credentials in .env files.
- Store production credentials in
  hosting environment settings.
- Maintain safe .env.example files.
- Never commit actual credentials.
- Never expose confidential values
  through NEXT_PUBLIC variables.

## 12. Media Storage Deployment

Proposed platform:

    Cloudinary

Media categories:

- Organization logo.
- Project cover photos.
- Project activity photos.
- Gallery images.
- Committee photographs.
- Expense receipts.

Requirements:

- Optimize public images.
- Use responsive image delivery.
- Protect private receipt files.
- Validate uploaded file content.
- Restrict unauthorized uploads.
- Store media references in PostgreSQL.
- Review public images before publication.

Render local storage must not be used
as permanent storage for important files.

The final media storage configuration
must be verified before production.

## 13. Frontend and Backend Communication

The frontend and backend will
communicate using REST APIs.

API base path:

    /api/v1

A same-origin API proxy is proposed
for authenticated frontend requests.

Benefits:

- Simpler browser communication.
- Improved cookie management.
- Reduced cross-origin complexity.

Requirements:

- Validate trusted origins.
- Configure secure cookies.
- Enforce CSRF protection.
- Preserve appropriate HTTP status codes.
- Prevent public caching of private responses.
- Verify authentication behavior in production.

The proxy must not replace backend
authentication or authorization checks.

## 14. HTTPS and Domain Configuration

Initial deployment may use the
default hosting service domains.

A custom organization domain
may be configured later.

Requirements:

- Use HTTPS for production traffic.
- Redirect insecure HTTP connections.
- Configure trusted origins correctly.
- Verify secure cookie behavior.
- Maintain valid TLS certificates.

The official domain name has not
been selected yet.

## 15. Free and Low-Cost Hosting Strategy

The initial deployment will prioritize
affordable managed infrastructure.

Potential limitations include:

- Backend cold starts.
- Database compute limits.
- Database storage limits.
- Bandwidth restrictions.
- Media storage restrictions.
- Build and deployment limits.
- Backup retention limitations.
- Hosting plan eligibility.

Exact limits and pricing must be
verified against current provider
documentation before deployment.

Free hosting must not be treated as
a guarantee of permanent availability.

The organization should be prepared
to upgrade if reliability, usage,
or hosting policies require it.

## 16. Cold Start Handling

Some hosting plans may suspend
inactive application services.

The frontend must handle possible
backend startup delays.

Requirements:

- Display clear loading messages.
- Preserve valid form inputs.
- Provide safe retry options.
- Prevent duplicate financial submissions.
- Never display zero balances simply
  because the backend is unavailable.
- Display the last successful update
  time for cached financial information.

Artificial keep-alive mechanisms
must not violate hosting provider policies.

## 17. Deployment Order

Recommended production deployment order:

1. Prepare the GitHub repository.
2. Configure production PostgreSQL.
3. Configure backend environment variables.
4. Apply reviewed database migrations.
5. Deploy the FastAPI backend.
6. Verify backend health and readiness.
7. Configure external media storage.
8. Configure frontend environment variables.
9. Deploy the Next.js frontend.
10. Verify frontend and backend communication.
11. Test authentication and authorization.
12. Test public financial accounts.
13. Verify Bengali PDF generation.
14. Configure the official domain.
15. Complete final acceptance testing.

The exact deployment procedure will
be documented during implementation.

## 18. PDF Report Deployment

Financial PDF reports will be
generated on the backend.

Proposed library:

    WeasyPrint

Requirements:

- Verify Bengali font rendering.
- Include required system dependencies.
- Verify PDF generation on Render.
- Apply donor privacy filtering.
- Generate reports from consistent
  financial data.
- Avoid permanent local report storage.
- Protect private report endpoints.
- Limit excessive report generation.

If the proposed PDF library is unsuitable
for the hosting environment, an alternative
may be selected after testing.

## 19. Logging and Monitoring

The production application should
maintain appropriate operational logs.

Monitor:

- Backend availability.
- Database connection failures.
- Application errors.
- Authentication failures.
- Failed financial submissions.
- Media upload failures.
- PDF generation failures.
- Resource usage.

Logs must not contain:

- Passwords.
- Session tokens.
- Database passwords.
- API secrets.
- Unnecessary personal information.

Operational logs and financial audit
records serve different purposes.

Financial audit records must remain
available independently of temporary
hosting service logs.

## 20. Backup Strategy

Financial records must be protected
against accidental loss.

Requirements:

- Maintain regular database backups.
- Encrypt backup files.
- Store backups outside the backend server.
- Restrict backup access.
- Verify backup completeness.
- Test database restoration.
- Document recovery procedures.
- Verify restored financial balances.

Proposed initial backup frequency:

    Daily

Backup retention and recovery targets
must be finalized before public launch.

Media recovery requirements must also
be considered.

Database backups alone do not necessarily
include externally stored image files.

## 21. Rollback Strategy

A deployment rollback may be required
when a new application version fails.

Requirements:

- Maintain previous stable code versions.
- Record important deployment changes.
- Review database compatibility before rollback.
- Restore a compatible application version.
- Verify authentication and financial records.
- Document the reason for rollback.

Application rollback must not automatically
reverse legitimate financial transactions.

Database restoration must not overwrite
newer valid production records without
an explicitly reviewed recovery procedure.

## 22. Production Security Checklist

Before public launch:

- HTTPS enabled.
- Production debug mode disabled.
- Database credentials protected.
- Secure session cookies verified.
- CSRF protection tested.
- Role-based authorization tested.
- Admin accounts secured.
- Private receipts protected.
- Donor privacy verified.
- Financial audit logging enabled.
- Backup and recovery tested.
- Critical financial tests passed.

## 23. Production Smoke Tests

After deployment, verify:

- Homepage loads successfully.
- Public accounts open without login.
- Financial totals display correctly.
- Published projects are visible.
- Project images load successfully.
- Admin login works.
- Volunteer login works.
- Unauthorized access is rejected.
- Public PDF download works.
- Mobile navigation works.
- Backend health checks succeed.
- Database connectivity works.

Financial write testing must use an
isolated staging or test environment.

Real production donations must never
be fabricated for testing purposes.

## 24. Organization Launch Preparation

Before public launch, collect and verify:

- Official organization logo.
- Official Bengali and English names.
- Organization introduction.
- Committee information.
- Actual project details.
- Actual project photographs.
- Official contact information.
- Authorized payment account details.
- Verified opening balances.
- Donor privacy policy.
- Donation information.
- Admin and volunteer account information.

Only verified organization information
should be published.

Admin and volunteer members must receive
basic training before live financial use.

## 25. Future Scaling Strategy

The initial architecture is designed
for a small community organization.

Future improvements may include:

- Higher hosting resource limits.
- More reliable backend availability.
- Additional database capacity.
- Improved backup facilities.
- Increased media storage.
- Advanced monitoring.
- Automated payment integration.

Scaling decisions should be based on
actual usage and operational requirements.

Microservices, Kubernetes, and other
complex infrastructure are not required
for Version 1.

## 26. Pending Deployment Decisions

- Official domain name.
- Final GitHub repository configuration.
- Production hosting plan eligibility.
- Final environment variable definitions.
- Neon production database configuration.
- Connection pooling configuration.
- Cloudinary account configuration.
- PDF system dependencies.
- Backup retention and recovery targets.
- Monitoring configuration.
- Final deployment procedure.

## 27. Deployment Status

Initial deployment architecture documented.

No production services have been
configured or deployed yet.

All build commands, environment variables,
hosting limits, service dependencies,
and production settings must be verified
during actual deployment.

## Deployment Commitment

Simple infrastructure.

Secure financial records.

Reliable public access.

Affordable and maintainable operation.