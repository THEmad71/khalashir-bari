# Database Architecture

## 1. Overview

Project: Khalashir Bari Development Organization

Database Engine: PostgreSQL
Database Provider: Neon
ORM: SQLAlchemy
Migration Tool: Alembic

The database must ensure accurate financial records,
public transparency, data integrity, security,
and long-term maintainability.

This document defines the initial database design.
Physical schema and migrations will be implemented
during database development.

## 2. Database Design Principles

- Use a relational database structure.
- Use UUIDs as primary identifiers.
- Use foreign keys to maintain relationships.
- Use exact decimal types for financial amounts.
- Avoid floating-point financial calculations.
- Store timestamps using timezone-aware values.
- Display dates and times in Asia/Dhaka.
- Prevent duplicate financial records.
- Preserve financial history.
- Use atomic transactions for financial operations.
- Protect sensitive user and donor information.
- Avoid unnecessary duplication of financial data.

## 3. Core Tables

### 3.1 users

Purpose:
Store admin and volunteer accounts.

Proposed fields:

- id
- full_name
- username
- phone
- password_hash
- role
- is_active
- created_at
- updated_at

Supported roles:

- admin
- volunteer

Public visitors do not require database user accounts.

Usernames must be unique.
Passwords must never be stored as plain text.

### 3.2 sessions

Purpose:
Manage authenticated user sessions.

Proposed fields:

- id
- user_id
- token_hash
- created_at
- expires_at
- revoked_at

Session tokens must be stored securely.

Expired and revoked sessions must not grant access.

### 3.3 donations

Purpose:
Store individual donation records.

Proposed fields:

- id
- donor_name
- donor_phone
- is_anonymous
- name_publication_consent
- amount
- payment_method
- transaction_reference
- project_id
- recorded_by
- verification_status
- verified_by
- verified_at
- donation_date
- idempotency_key
- created_at
- updated_at

Initial payment methods:

- cash
- bkash

Additional payment methods may be introduced
when required.

Verification statuses:

- pending
- confirmed
- rejected

Cash donations recorded by authorized volunteers
are recognized as collections with volunteer custody.

Online donations remain pending until verified.

Donor phone numbers and private payment references
must never appear in public API responses.

### 3.4 expenses

Purpose:
Store organizational expenses.

Proposed fields:

- id
- title
- description
- amount
- project_id
- financial_account_id
- expense_date
- recorded_by
- idempotency_key
- created_at
- updated_at

Expense receipts will be linked through media records.

Expenses must be recorded by authorized admins.

Expenses must not exceed available funds
in the relevant account and designated fund.

### 3.5 cash_handovers

Purpose:
Record money received from volunteers.

Proposed fields:

- id
- volunteer_id
- received_by
- amount
- destination_account_id
- handover_date
- notes
- idempotency_key
- created_at

Both partial and full cash handovers are supported.

A cash handover must not increase total collections.

The handover amount must not exceed
the volunteer's available cash balance.

Fund allocation must be preserved during transfers.

Detailed handover allocation records will be
defined during physical schema implementation.

### 3.6 financial_accounts

Purpose:
Represent accounts used by the financial ledger.

Proposed fields:

- id
- account_name
- account_type
- owner_user_id
- is_active
- created_at

Account categories:

- volunteer_cash
- organization_cash
- mobile_banking
- bank
- donation_income
- expense
- opening_balance_equity

Each volunteer may have a separate cash account.

Account balances must be calculated from
ledger entries rather than manually edited.

### 3.7 ledger_transactions

Purpose:
Represent financial events.

Proposed fields:

- id
- transaction_type
- reference_id
- reversal_of_id
- description
- recorded_by
- effective_at
- idempotency_key
- created_at

Transaction types:

- opening_balance
- donation
- cash_handover
- expense
- account_transfer
- correction
- reversal

Posted ledger transactions must not be
silently edited or permanently deleted.

### 3.8 ledger_entries

Purpose:
Store debit and credit entries for financial events.

Proposed fields:

- id
- ledger_transaction_id
- financial_account_id
- project_id
- debit
- credit
- created_at

Every posted financial transaction must have
balanced debit and credit entries.

Total debit must equal total credit.

The ledger is the authoritative source
for financial balances and reports.

A null project reference represents
the general fund.

### 3.9 projects

Purpose:
Store local community development projects.

Proposed fields:

- id
- title
- slug
- description
- location
- cover_media_id
- target_budget
- work_progress
- status
- start_date
- completion_date
- is_published
- created_by
- created_at
- updated_at

Project statuses:

- planned
- ongoing
- completed
- paused

Fundraising progress must be calculated
from actual financial records.

Actual work progress must be tracked separately.

### 3.10 project_updates

Purpose:
Store project progress and activity updates.

Proposed fields:

- id
- project_id
- title
- description
- submitted_by
- approval_status
- approved_by
- approved_at
- activity_date
- created_at
- updated_at

Approval statuses:

- pending
- approved
- rejected

Only approved and published updates
may appear on the public website.

### 3.11 media

Purpose:
Store metadata for photos and receipts.

Proposed fields:

- id
- storage_asset_id
- media_type
- file_name
- caption
- alt_text
- project_id
- project_update_id
- expense_id
- uploaded_by
- approval_status
- visibility
- created_at

Media types:

- project_cover
- project_photo
- gallery_photo
- expense_receipt
- committee_photo
- organization_logo

Visibility levels:

- public
- private

Actual image files will be stored
in the selected external media service.

Cloudinary is the proposed provider.

Private media must use restricted access.
A private database flag alone is not sufficient
to secure externally hosted files.

### 3.12 committee_members

Purpose:
Store organization committee information.

Proposed fields:

- id
- full_name
- designation
- photo_media_id
- display_order
- is_active
- is_published
- created_at
- updated_at

### 3.13 islamic_quotes

Purpose:
Store Quran verses and authentic Hadith content.

Proposed fields:

- id
- arabic_text
- bengali_translation
- source_reference
- quote_type
- publication_date
- is_published
- created_by
- created_at
- updated_at

Religious content must include
an appropriate and verified source reference.

### 3.14 audit_logs

Purpose:
Track important system and financial changes.

Proposed fields:

- id
- user_id
- action
- entity_type
- entity_id
- previous_data
- new_data
- reason
- created_at

Audit logs must record:

- Donation verification.
- Cash handover confirmation.
- Expense creation.
- Financial corrections.
- User permission changes.
- Important settings changes.

Audit logs must not be editable
through normal application operations.

Passwords, session tokens, and credentials
must never be included in audit records.

### 3.15 settings

Purpose:
Store organization configuration.

Proposed fields:

- id
- setting_key
- setting_value
- updated_by
- updated_at

Examples:

- Organization name.
- Contact information.
- Public payment account details.
- Website information.

Opening balances must be recorded
through the financial ledger.

Private credentials must remain
in environment variables.

## 4. Financial Data Types

All monetary values will initially use:

    NUMERIC(14, 2)

Currency:

    BDT

Financial calculations must use Decimal
in the Python backend.

Financial amounts must not be calculated
using binary floating-point arithmetic.

Amounts must be validated before posting.

## 5. Financial Integrity

The following rules are mandatory:

- Donations increase recognized collections.
- Pending online donations do not increase balances.
- Cash handovers transfer existing funds.
- Cash handovers do not create new income.
- Expenses reduce available funds.
- Opening balances are recorded separately.
- Project-restricted funds must remain identifiable.
- Duplicate payment references must be prevented.
- Duplicate requests must be handled safely.
- Financial corrections must preserve original records.
- Reversals and replacement entries must remain linked.
- Ledger entries must remain balanced.

Financial validation and posting must occur
within the same database transaction.

Concurrent financial requests must not create
negative custody balances or double spending.

## 6. Financial Balance Calculation

Total available balance:

    Opening Balance
    + Net Recognized Collections
    - Net Expenses

Total custody balance:

    Volunteer-held Funds
    + Organization-held Funds

Organization-held funds may include:

- Organization cash.
- Mobile banking balances.
- Bank balances.

Both calculations must reconcile.

Cash handovers must change custody balances
without changing total available funds.

Financial corrections are included through
their corresponding ledger entries.

## 7. Database Constraints

The physical schema must enforce:

- Unique usernames.
- Unique session token hashes.
- Unique project slugs.
- Valid user roles.
- Positive donation amounts.
- Positive expense amounts.
- Positive cash handover amounts.
- Valid foreign key relationships.
- Valid payment methods.
- Nonnegative debit and credit amounts.
- Valid debit or credit entry structure.
- Valid project progress between 0 and 100.
- Unique scoped idempotency keys.
- Unique normalized online payment references
  within the relevant payment provider and account.

Cross-row financial constraints will require
transactional posting logic and appropriate
database-level safeguards.

## 8. Database Indexing

Indexes should support:

- Donation dates.
- Expense dates.
- Volunteer collection history.
- Payment verification status.
- Project-specific financial records.
- Ledger account queries.
- Project publication status.
- Audit log queries.

Indexes will be finalized based on
actual query patterns.

## 9. Public Data Access

Public users may view:

- Donation amounts.
- Consented donor display names.
- Donation dates.
- Payment methods.
- Cash custody status.
- Expense amounts and descriptions.
- Project financial summaries.
- Published project photos.
- Public financial correction history.

Public users must not access:

- Password hashes.
- Session tokens.
- Donor phone numbers.
- Full private payment references.
- Private receipt images.
- Internal security records.
- Private volunteer information.

## 10. Database Migration

Alembic will manage all schema changes.

Rules:

- Every schema change requires a migration.
- Migration files must be committed to Git.
- Production data must not be reset casually.
- Destructive migrations require explicit review.
- Important migrations must be tested
  before production deployment.

## 11. Backup and Recovery

- Maintain regular database backups.
- Protect backups with encryption.
- Store backups outside the application server.
- Test database restoration.
- Keep development and production data separate.
- Verify Neon backup and recovery capabilities
  before public launch.

## 12. Pending Database Decisions

- Final table relationships.
- Cash handover allocation structure.
- Financial correction approval policy.
- Restricted fund transfer policy.
- Exact ledger posting constraints.
- Final payment account configuration.
- Media storage configuration.
- Production backup strategy.

These decisions must be finalized before
the relevant financial modules are implemented.

## 13. Database Status

Initial logical database design documented.

No physical database tables have been created yet.

The schema will be refined and implemented
using SQLAlchemy and Alembic.

## Core Principle

Every taka must be accounted for.

Financial records must remain accurate,
traceable, secure, and transparent.