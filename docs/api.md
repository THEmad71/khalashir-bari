# API Architecture

## 1. Overview

Project: Khalashir Bari Development Organization

API Style: REST API
Backend Framework: FastAPI
Data Format: JSON
Database: Neon PostgreSQL

The API connects the frontend with the backend
and provides controlled access to application data.

Financial accuracy, security, simplicity,
and public transparency are the main priorities.

## 2. API Base Configuration

Base API prefix:

    /api/v1

Local development backend:

    http://localhost:8000

Local development frontend:

    http://localhost:3000

Production frontend:

    Vercel

Production backend:

    Render

Production URLs will be configured during deployment.

All production communication must use HTTPS.

## 3. API Design Principles

- Use clear and consistent endpoint names.
- Use appropriate HTTP methods.
- Use consistent response structures.
- Validate all incoming requests.
- Enforce server-side permissions.
- Protect sensitive information.
- Prevent duplicate financial submissions.
- Support pagination for long lists.
- Use API versioning.
- Keep financial business logic in the backend.
- Avoid unnecessary API complexity.

## 4. API Groups

The application will contain the following
API groups:

    /api/v1/public
    /api/v1/auth
    /api/v1/volunteer
    /api/v1/admin

Public endpoints do not require login
unless explicitly specified.

Volunteer and admin endpoints require
authentication and authorization.

## 5. System Health Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Application health check |
| GET | /ready | Database and service readiness |

Health endpoints must not expose
private configuration or credentials.

## 6. Public Financial APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/public/summary | Financial overview |
| GET | /api/v1/public/transactions | Published financial records |
| GET | /api/v1/public/donations | Published donations |
| GET | /api/v1/public/expenses | Published expenses |
| GET | /api/v1/public/corrections | Public correction history |

The public financial summary must include:

- Opening balance.
- Total recognized collections.
- Total expenses.
- Total remaining balance.
- Volunteer-held funds.
- Organization-held funds.
- Last successful update time.

Pending online donations must not
affect recognized financial totals.

All financial totals must be derived
from the authoritative ledger.

Public financial APIs must exclude
private and sensitive information.

## 7. Public Project APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/public/projects | Published project list |
| GET | /api/v1/public/projects/{slug} | Project details |
| GET | /api/v1/public/projects/{slug}/updates | Project updates |
| GET | /api/v1/public/projects/{slug}/transactions | Project financial records |
| GET | /api/v1/public/gallery | Approved public photos |

Supported project filters:

- Status.
- Search.
- Pagination.

Only published projects and approved
public media may appear in these responses.

## 8. Public Organization APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/public/organization | Organization information |
| GET | /api/v1/public/committee | Published committee members |
| GET | /api/v1/public/islamic-quote | Published Quran verse or Hadith |
| GET | /api/v1/public/payment-methods | Official donation payment details |

Public configuration responses must use
explicit allowlists of safe fields.

Private service credentials must never
appear in public settings responses.

## 9. Online Donation API

Endpoint:

    POST /api/v1/public/donations

Purpose:

Allow donors to submit online payment
information without creating an account.

Proposed request fields:

- amount
- payment_method
- transaction_reference
- project_id
- donor_name
- donor_phone
- name_publication_consent

Requirements:

- Validate the donation amount.
- Validate the payment method.
- Validate and normalize payment references.
- Validate the selected project.
- Apply rate limiting.
- Prevent duplicate requests.
- Store the submission as pending.
- Do not immediately create recognized income.
- Do not expose private donor information.

The API must return a clear submission
confirmation without claiming that payment
has already been verified.

Example message:

Your donation information has been submitted
and is awaiting verification.

## 10. Authentication APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/v1/auth/login | Authenticate a user |
| POST | /api/v1/auth/logout | Revoke the active session |
| GET | /api/v1/auth/me | Retrieve current user |
| GET | /api/v1/auth/csrf | Obtain CSRF token |
| POST | /api/v1/auth/change-password | Change password |

Login requirements:

- Validate username and password.
- Apply login rate limiting.
- Reject inactive accounts.
- Create a secure authenticated session.
- Set secure session cookies.
- Record relevant authentication events.

Session tokens must not be returned
as public response data.

Public admin or volunteer registration
will not be available.

Password recovery and admin MFA endpoints
will be finalized during authentication development.

## 11. Volunteer APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/volunteer/summary | Personal dashboard |
| POST | /api/v1/volunteer/donations | Record a donation |
| GET | /api/v1/volunteer/donations | Personal donation history |
| GET | /api/v1/volunteer/handovers | Personal handover history |
| POST | /api/v1/volunteer/updates | Submit project update |
| GET | /api/v1/volunteer/updates | Own submitted updates |
| POST | /api/v1/volunteer/correction-requests | Request a financial correction |

Volunteer endpoints must derive the volunteer
identity from the authenticated session.

A volunteer must not be allowed to select
another volunteer's identity to record donations
or access private records.

Volunteers cannot approve financial corrections,
verify online payments, or confirm cash handovers.

## 12. Volunteer Donation Request

Endpoint:

    POST /api/v1/volunteer/donations

Example request:

    {
        "amount": "500.00",
        "donor_name": "Example Donor",
        "name_publication_consent": false,
        "payment_method": "cash",
        "project_id": null
    }

A null project_id represents the general fund.

Requirements:

- Authenticated volunteer account.
- Valid CSRF token.
- Valid idempotency key.
- Positive donation amount.
- Valid project selection.
- Valid payment method.

Cash donations must create the appropriate
donation and ledger records atomically.

Online donations must remain pending
until an authorized admin verifies payment.

## 13. Admin Financial APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/admin/summary | Admin financial dashboard |
| GET | /api/v1/admin/donations | All donation records |
| POST | /api/v1/admin/donations | Record donation |
| GET | /api/v1/admin/donations/pending | Pending online donations |
| POST | /api/v1/admin/donations/{id}/verify | Verify online donation |
| POST | /api/v1/admin/donations/{id}/reject | Reject donation |
| GET | /api/v1/admin/handovers | Cash handover history |
| POST | /api/v1/admin/handovers | Confirm cash handover |
| GET | /api/v1/admin/expenses | Expense records |
| POST | /api/v1/admin/expenses | Record expense |
| GET | /api/v1/admin/transactions | All financial transactions |
| GET | /api/v1/admin/accounts | Financial accounts |
| POST | /api/v1/admin/transfers | Internal account transfer |
| POST | /api/v1/admin/opening-balances | Record opening balance |
| GET | /api/v1/admin/correction-requests | Correction requests |
| POST | /api/v1/admin/corrections | Process authorized correction |

All administrative financial endpoints must
enforce admin permissions on the backend.

Financial posting must use atomic
database transactions.

Financial correction operations must follow
the approved correction policy.

## 14. Cash Handover Request

Endpoint:

    POST /api/v1/admin/handovers

Proposed request structure:

    {
        "volunteer_id": "VOLUNTEER_UUID",
        "destination_account_id": "ACCOUNT_UUID",
        "amount": "1000.00",
        "allocations": [
            {
                "donation_id": "DONATION_UUID",
                "amount": "1000.00"
            }
        ],
        "notes": "Cash received"
    }

The example identifiers are placeholders.

Requirements:

- Admin authorization.
- Valid volunteer account.
- Sufficient volunteer cash balance.
- Valid destination account.
- Valid donation allocations.
- Allocation total must equal handover amount.
- Preservation of project fund allocation.
- Duplicate request protection.
- Balanced ledger entries.
- Audit logging.

Cash handovers must not increase
total recognized collections.

## 15. Admin Expense Request

Endpoint:

    POST /api/v1/admin/expenses

Example request:

    {
        "title": "Road construction materials",
        "amount": "2500.00",
        "project_id": "PROJECT_UUID",
        "financial_account_id": "ACCOUNT_UUID",
        "expense_date": "2026-11-27",
        "description": "Materials purchased"
    }

Requirements:

- Admin authorization.
- Valid CSRF token.
- Valid idempotency key.
- Positive expense amount.
- Sufficient account balance.
- Sufficient applicable fund balance.
- Valid expense date.
- Financial audit record.

Receipt uploads will be linked securely
to the corresponding expense.

An expense must not be posted if
mandatory financial validation fails.

## 16. Admin Project APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/admin/projects | All projects |
| POST | /api/v1/admin/projects | Create project |
| PATCH | /api/v1/admin/projects/{id} | Update project |
| POST | /api/v1/admin/projects/{id}/publish | Publish project |
| POST | /api/v1/admin/projects/{id}/unpublish | Unpublish project |
| GET | /api/v1/admin/updates/pending | Pending project updates |
| POST | /api/v1/admin/updates/{id}/approve | Approve update |
| POST | /api/v1/admin/updates/{id}/reject | Reject update |

Publishing a project must not
automatically publish private media.

Project financial totals must not
be manually overridden through
project update endpoints.

## 17. Media APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/v1/volunteer/media | Submit activity image |
| POST | /api/v1/admin/media | Upload authorized media |
| GET | /api/v1/admin/media | Manage uploaded media |
| POST | /api/v1/admin/media/{id}/approve | Approve public media |
| POST | /api/v1/admin/media/{id}/reject | Reject media |
| GET | /api/v1/admin/media/{id}/access | Authorized private media access |

Image uploads must validate:

- User permissions.
- File type.
- File content.
- File size.
- Associated project or expense.
- Media visibility.

Cloudinary credentials must remain
on the backend.

Private receipt access must be restricted.

## 18. Admin User APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/admin/users | List authorized users |
| POST | /api/v1/admin/users | Create volunteer account |
| PATCH | /api/v1/admin/users/{id} | Update user information |
| POST | /api/v1/admin/users/{id}/deactivate | Disable account |
| POST | /api/v1/admin/users/{id}/activate | Enable account |

Admin account provisioning and sensitive
permission changes require separate safeguards.

Deactivated accounts must lose
authenticated access.

User records linked to financial history
must not be permanently deleted.

## 19. Admin Content and Settings APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/admin/settings | Manageable settings |
| PATCH | /api/v1/admin/settings | Update permitted settings |
| GET | /api/v1/admin/committee | Committee records |
| POST | /api/v1/admin/committee | Add committee member |
| PATCH | /api/v1/admin/committee/{id} | Update committee member |
| GET | /api/v1/admin/islamic-quotes | Manage Islamic content |
| POST | /api/v1/admin/islamic-quotes | Add verse or Hadith |
| PATCH | /api/v1/admin/islamic-quotes/{id} | Update religious content |
| GET | /api/v1/admin/audit-logs | View audit history |

Only authorized configuration fields
may be modified.

Sensitive credentials must not be
managed through general settings APIs.

Audit logs must not have normal
update or delete endpoints.

## 20. PDF Report APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/v1/public/reports/financial | Public financial PDF |
| GET | /api/v1/admin/reports/financial | Authorized detailed report |

Supported report filters:

- start_date
- end_date
- project_id

PDF requirements:

- Bengali font support.
- Accurate financial values.
- Consistent ledger snapshot.
- Privacy filtering.
- Report generation timestamp.
- Correct reporting period.

PDF response content type:

    application/pdf

Report generation must have suitable
rate limits and resource safeguards.

## 21. API Response Format

Successful JSON response example:

    {
        "success": true,
        "message": "Request completed",
        "data": {}
    }

Error response example:

    {
        "success": false,
        "error": {
            "code": "INSUFFICIENT_FUNDS",
            "message": "Available balance is insufficient"
        }
    }

Validation error responses may include
safe field-specific details.

The response structure must be consistent
across application endpoints.

Binary PDF and health responses may use
their appropriate response formats.

## 22. Public Financial Summary Example

Endpoint:

    GET /api/v1/public/summary

Example response:

    {
        "success": true,
        "data": {
            "currency": "BDT",
            "opening_balance": "0.00",
            "total_collection": "85000.00",
            "total_expense": "50000.00",
            "remaining_balance": "35000.00",
            "volunteer_held": "5000.00",
            "organization_held": "30000.00",
            "updated_at": "2026-11-27T10:00:00Z"
        }
    }

All values above are illustrative.

Monetary values should be serialized
as decimal strings to preserve precision.

The frontend will format these values
using readable Bengali numbers.

The frontend must not independently
calculate authoritative financial balances.

## 23. HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Successful request |
| 201 | Resource successfully created |
| 400 | Invalid business request |
| 401 | Authentication required |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Conflicting request |
| 413 | Uploaded content too large |
| 415 | Unsupported media type |
| 422 | Input validation failed |
| 429 | Too many requests |
| 500 | Internal server error |
| 503 | Service temporarily unavailable |

HTTP status codes must match
the actual request outcome.

Internal error details must not
be exposed to public users.

## 24. Filtering and Pagination

Financial record endpoints must
support efficient pagination.

Proposed query parameters:

    page=1
    page_size=20
    start_date=2026-11-01
    end_date=2026-11-30
    project_id=PROJECT_UUID
    transaction_type=donation

Example:

    GET /api/v1/public/transactions?page=1&page_size=20

Proposed defaults:

- Default page size: 20
- Maximum page size: 100

Results must use deterministic sorting.

Date boundaries must follow Asia/Dhaka
reporting dates and be converted correctly
for database timestamp queries.

Public filters must not expose
private financial or user records.

## 25. Authentication and Request Security

Authenticated APIs must validate:

- Session cookie.
- Session expiration.
- Active user status.
- User role.
- Record ownership.
- CSRF token for protected write requests.

Use secure cookies in production.

A same-origin frontend API proxy
is proposed for deployment.

All protected permissions must be
verified by the backend.

## 26. Idempotency

Financial write requests must include:

    Idempotency-Key: UNIQUE_REQUEST_KEY

The key must be unique for each
new intended financial operation.

The same key must be reused when
retrying the same operation.

Requirements:

- Repeated requests must not duplicate records.
- Identical completed requests should return
  the original operation result.
- Conflicting input using the same key
  must be rejected.
- Concurrent requests must be handled safely.
- Database uniqueness constraints are required.

Idempotency keys must have appropriate
user and operation scopes.

## 27. Financial Data Validation

All monetary inputs must:

- Be valid decimal values.
- Have no more than two decimal places.
- Be within the allowed monetary range.
- Be positive where required.
- Satisfy the relevant business rules.

The backend must use Decimal.

PostgreSQL financial fields must use
appropriate exact numeric types.

Financial API responses must not rely
on binary floating-point calculations.

## 28. API Error Messages

The backend should return stable
machine-readable error codes.

Examples:

- INVALID_AMOUNT
- INVALID_PAYMENT_REFERENCE
- DUPLICATE_PAYMENT_REFERENCE
- INSUFFICIENT_FUNDS
- INVALID_HANDOVER_AMOUNT
- AUTHENTICATION_REQUIRED
- PERMISSION_DENIED
- CSRF_VALIDATION_FAILED
- IDEMPOTENCY_CONFLICT
- SERVICE_UNAVAILABLE

The frontend will map these codes to
simple and understandable Bengali messages.

Example:

INSUFFICIENT_FUNDS

পর্যাপ্ত টাকা নেই।

Technical stack traces must not
be displayed to users.

## 29. Caching Rules

Public project and organization content
may use controlled caching.

Public financial data must remain
reasonably fresh.

Financial responses must provide
accurate last-updated information.

Authenticated private responses
must not be cached publicly.

Sensitive endpoints should use
appropriate no-store cache policies.

Failed financial requests must not
be displayed as zero balances.

## 30. API Documentation

FastAPI will generate OpenAPI
documentation during development.

Development documentation:

    /docs
    /redoc
    /openapi.json

Production documentation exposure
must be reviewed before launch.

API schemas must remain consistent
with the implemented endpoints.

## 31. API Testing

Required API tests:

- Public financial summary.
- Public transaction pagination.
- Public project visibility.
- Public donor privacy.
- Login and logout.
- Invalid session rejection.
- CSRF protection.
- Volunteer ownership validation.
- Volunteer donation creation.
- Admin-only endpoint protection.
- Online donation verification.
- Duplicate donation prevention.
- Cash handover validation.
- Expense balance validation.
- Financial correction processing.
- Media access protection.
- PDF generation.
- Invalid input handling.
- Concurrent financial requests.

Tests must use isolated test data.

Production financial data must not
be used for destructive testing.

## 32. Pending API Decisions

- Final request and response schemas.
- Exact session and CSRF implementation.
- Final pagination limits.
- Exact rate limiting configuration.
- Media upload implementation.
- Financial correction approval endpoints.
- Admin MFA endpoints.
- Password recovery endpoints.
- Production API proxy configuration.

These decisions will be finalized during
implementation of the relevant modules.

## 33. API Status

Initial API architecture documented.

No application endpoints have been
implemented yet.

All endpoint definitions in this document
are proposed API contracts.

The contracts may be refined during
development while preserving the
approved project requirements.

## API Commitment

Simple communication.
Secure access.
Accurate financial data.
Transparency for everyone.