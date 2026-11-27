# System Architecture

## 1. Architecture Overview

Project: Khalashir Bari Development Organization

Architecture Type:
Modular monolith with separate frontend and backend.

The system is designed to be simple, secure,
maintainable, and suitable for a small community
development organization.

Financial accuracy and public transparency are
the primary architectural priorities.

## 2. Technology Stack

### Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React
- Motion (limited use)

### Backend

- Python 3.13
- FastAPI
- Pydantic
- SQLAlchemy
- Alembic

### Database

- Neon PostgreSQL

### Infrastructure

- Vercel: Frontend hosting
- Render: Backend hosting
- Neon: PostgreSQL hosting
- Cloudinary: Media storage (proposed)
- GitHub: Source code management

### Testing

- Pytest
- Playwright

### Reporting

- Server-side PDF generation
- WeasyPrint (proposed)

## 3. High-Level Architecture

    Public / Volunteer / Admin
                |
                v
       Next.js Frontend
            Vercel
                |
           HTTPS API
                |
                v
        FastAPI Backend
            Render
           /      \
          v        v
        Neon    Cloudinary
      PostgreSQL   Media

All database operations must be performed
through the backend.

The frontend must not contain database
credentials or private service credentials.

## 4. Frontend Architecture

The frontend is responsible for:

- Public website pages.
- Financial transparency dashboard.
- Project pages and photo galleries.
- Donation submission forms.
- Volunteer dashboard.
- Admin dashboard.
- Responsive navigation.
- Loading and error states.
- User-friendly Bengali interfaces.

The frontend must prioritize:

- Mobile-first design.
- Modern Islamic visual identity.
- Fast loading.
- Accessible typography.
- Simple user interaction.
- Reusable UI components.

Financial rules must be enforced by the backend,
even when frontend validation is available.

## 5. Backend Architecture

The backend is responsible for:

- Authentication.
- Authorization.
- Donation management.
- Donation verification.
- Cash handover management.
- Expense management.
- Financial ledger.
- Project management.
- Media approval.
- Report generation.
- Audit logging.
- Input validation.

The backend will use a modular structure.

Modules will share one application and database.

Microservices are not required for Version 1.

## 6. Backend Layers

### API Layer

Receives HTTP requests and returns responses.

Responsibilities:

- Request handling.
- Authentication checks.
- Permission checks.
- Response formatting.

### Schema Layer

Uses Pydantic for:

- Input validation.
- Data serialization.
- API response structures.

### Service Layer

Contains the application business logic.

Responsibilities:

- Donation processing.
- Financial calculations.
- Cash handover validation.
- Expense validation.
- Financial corrections.

### Repository Layer

Handles reusable database queries.

### Model Layer

Defines PostgreSQL database entities
using SQLAlchemy.

## 7. Database Architecture

Neon PostgreSQL will store:

- Users.
- Authentication sessions.
- Donations.
- Expenses.
- Cash handovers.
- Financial accounts.
- Ledger transactions.
- Ledger entries.
- Projects.
- Project updates.
- Media metadata.
- Committee information.
- Islamic quotes.
- Audit logs.
- Organization settings.

Database migrations will be managed by Alembic.

Financial amounts must use exact numeric types.

Critical financial operations must use
atomic database transactions.

The financial ledger will be the authoritative
source for financial balances and reports.

## 8. Financial Data Flow

### Cash Donation

    Volunteer submits donation
                |
                v
    Backend validates donation
                |
                v
    Donation and ledger records created
                |
                v
    Public financial summary updated

### Cash Handover

    Volunteer hands over collected money
                |
                v
    Admin confirms received amount
                |
                v
    Ledger transfers funds between accounts
                |
                v
    Cash custody balances updated

Cash handovers must not increase total income.

### Online Donation

    Donor submits payment information
                |
                v
    Donation awaits verification
                |
                v
    Admin verifies actual payment
                |
                v
    Verified donation enters financial ledger

Unverified online donations must not
affect the organization's balance.

## 9. Authentication Architecture

The application will use secure
session-based authentication.

Requirements:

- Password hashing using Argon2id.
- Server-side session validation.
- HttpOnly and Secure cookies in production.
- CSRF protection.
- Login rate limiting.
- Session expiration.
- Role-based access control.

Public users must not require authentication
to view published financial records.

Admin and volunteer accounts require login.

A same-origin API proxy is proposed to simplify
secure communication between Vercel and Render.

## 10. Media Storage Architecture

Cloudinary is the proposed media storage service.

It will store:

- Project cover photos.
- Activity photos.
- Gallery images.
- Expense receipt images.

PostgreSQL will store media metadata
and asset references.

Private receipts must use restricted access.

Only approved and privacy-safe images
may be published on the public website.

Render local storage must not be used
for permanent media storage.

## 11. Public Financial Transparency

The public website will display:

- Opening balance.
- Total collections.
- Total expenses.
- Remaining balance.
- Volunteer-held funds.
- Organization-held funds.
- Published donation records.
- Published expense records.
- Project-specific financial summaries.
- Financial correction history.
- Downloadable reports.

All public financial responses must exclude
private and sensitive information.

Public and admin balances must be derived
from the same authoritative financial ledger.

## 12. API Communication

The application will use REST APIs.

Base API prefix:

    /api/v1

API groups:

    /api/v1/public
    /api/v1/auth
    /api/v1/volunteer
    /api/v1/admin

JSON will be the standard API data format.

All production communication must use HTTPS.

## 13. Security Boundaries

- Frontend cannot directly access PostgreSQL.
- Database credentials remain on the backend.
- All protected APIs require authorization.
- Financial changes require validated permissions.
- Public APIs return approved public data only.
- Duplicate financial submissions are prevented.
- Financial records cannot be permanently deleted
  through normal application operations.
- Corrections preserve the original records.
- Sensitive configuration uses environment variables.

## 14. Deployment Architecture

Development:

    Local Next.js frontend
    Local FastAPI backend
    Development PostgreSQL database

Production:

    Frontend: Vercel
    Backend: Render
    Database: Neon PostgreSQL
    Media: Cloudinary (proposed)

Development and production financial data
must remain separate.

Production credentials must never be
committed to Git.

Hosting plan eligibility, service limits,
backup facilities, and deployment dependencies
must be verified before public launch.

## 15. Architecture Principles

- Keep the frontend simple.
- Keep business logic in the backend.
- Keep financial calculations consistent.
- Keep database operations reliable.
- Keep private information protected.
- Avoid unnecessary infrastructure.
- Optimize for mobile users.
- Prioritize transparency and maintainability.

## 16. Architecture Status

Initial architecture documented.

Detailed database schema, API contracts,
financial rules, and security implementation
will be finalized in their respective documents.

## Project Philosophy

Simple outside.
Reliable inside.
Transparent for everyone.