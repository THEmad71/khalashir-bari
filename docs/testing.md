# Testing Strategy

## 1. Overview

Project: Khalashir Bari Development Organization

The testing strategy ensures that the application
is accurate, secure, reliable, mobile-friendly,
and easy to use.

Financial correctness is the highest testing priority.

No critical financial or security feature should
be released without appropriate testing.

## 2. Testing Objectives

- Ensure accurate financial calculations.
- Prevent duplicate financial records.
- Verify donation and expense workflows.
- Verify cash handover calculations.
- Verify authentication and authorization.
- Protect sensitive donor information.
- Ensure mobile responsiveness.
- Verify project and media functionality.
- Ensure accurate Bengali PDF reports.
- Verify database backup and recovery.
- Prevent regression after code changes.

## 3. Testing Principles

- Test each module during development.
- Test business rules before public release.
- Use isolated test data.
- Never use real donor information in tests.
- Never perform destructive tests on production data.
- Fix critical bugs before proceeding.
- Maintain repeatable automated tests.
- Record important testing results.
- Keep tests simple and maintainable.

## 4. Testing Tools

### Backend

- Pytest
- HTTPX
- FastAPI TestClient

### Database

- Isolated PostgreSQL test database
- SQLAlchemy
- Alembic

### Frontend

- Playwright
- Browser Developer Tools
- Lighthouse

Additional testing dependencies may be
introduced only when necessary.

## 5. Testing Environments

### Development Environment

Used for normal local development
and manual feature testing.

### Test Environment

Used for automated tests.

Requirements:

- Separate test database.
- Independent test configuration.
- Synthetic test users.
- Synthetic financial records.
- Repeatable database initialization.
- Safe cleanup after testing.

Financial integration tests must use PostgreSQL
to verify production-relevant database behavior.

### Production Environment

Used for the live organization website.

Production testing must be limited to
safe and non-destructive verification.

Production credentials must never be
used in the automated test environment.

## 6. Unit Testing

Unit tests verify individual functions
and business rules.

Priority areas:

- Monetary amount validation.
- Decimal precision.
- Financial balance calculation.
- Donation status handling.
- Cash handover validation.
- Expense validation.
- Fundraising progress calculation.
- Bengali number normalization.
- Permission validation.
- Payment reference normalization.
- Public data filtering.

Unit tests must include normal inputs,
invalid inputs, and boundary conditions.

## 7. Integration Testing

Integration tests verify interactions
between application components.

Examples:

- API and database communication.
- Donation creation and ledger posting.
- Cash handover and account balances.
- Expense creation and fund validation.
- Authentication and session storage.
- Financial corrections and audit logs.
- Database constraint enforcement.
- Database transaction rollback.
- Concurrent financial submissions.

Critical financial integration tests
must use actual PostgreSQL behavior.

External media services may be mocked
during automated testing.

## 8. Authentication Testing

Test the following scenarios:

AUTH-001: Valid login succeeds.

AUTH-002: Invalid password is rejected.

AUTH-003: Unknown username is rejected.

AUTH-004: Inactive account cannot log in.

AUTH-005: Logout revokes the active session.

AUTH-006: Expired session is rejected.

AUTH-007: Revoked session is rejected.

AUTH-008: Login rate limits are enforced.

AUTH-009: Password changes revoke affected sessions.

AUTH-010: Session cookies use appropriate
security settings.

AUTH-011: Missing or invalid CSRF tokens
are rejected on protected write requests.

AUTH-012: Public accounts remain accessible
without authentication.

Admin MFA tests must be added if MFA is enabled.

## 9. Authorization Testing

Test the following scenarios:

RBAC-001: Public user can view public accounts.

RBAC-002: Public user cannot create cash donations.

RBAC-003: Public user cannot record expenses.

RBAC-004: Volunteer can record authorized donations.

RBAC-005: Volunteer cannot access another volunteer's
private records.

RBAC-006: Volunteer cannot verify online donations.

RBAC-007: Volunteer cannot confirm cash handovers.

RBAC-008: Volunteer cannot approve corrections.

RBAC-009: Volunteer cannot access admin endpoints.

RBAC-010: Admin can perform authorized operations.

RBAC-011: Deactivated users cannot access
protected endpoints.

RBAC-012: Unauthorized requests do not
modify database records.

## 10. Financial Testing

Financial testing is mandatory for
all financial application modules.

### 10.1 Opening Balance Tests

FIN-001: Valid opening balance is recorded.

FIN-002: Opening balance increases available funds.

FIN-003: Opening balance does not increase donations.

FIN-004: Duplicate opening balance is prevented.

FIN-005: Opening balance correction preserves history.

### 10.2 Cash Donation Tests

FIN-006: Valid cash donation is recorded.

FIN-007: Zero donation amount is rejected.

FIN-008: Negative donation amount is rejected.

FIN-009: Invalid decimal precision is rejected.

FIN-010: Cash donation increases total collections.

FIN-011: Cash donation increases volunteer-held funds.

FIN-012: Anonymous donation is supported.

FIN-013: Duplicate donation requests are prevented.

FIN-014: Donation and ledger posting are atomic.

### 10.3 Online Donation Tests

FIN-015: Online donation is initially pending.

FIN-016: Pending donation does not affect balance.

FIN-017: Verified donation increases recognized income.

FIN-018: Rejected donation does not affect balance.

FIN-019: Duplicate verified payment references
are rejected.

FIN-020: Repeated verification does not post twice.

FIN-021: Concurrent verification does not post twice.

FIN-022: Unauthorized verification is rejected.

### 10.4 Cash Handover Tests

FIN-023: Full cash handover succeeds.

FIN-024: Partial cash handover succeeds.

FIN-025: Excessive handover amount is rejected.

FIN-026: Zero handover amount is rejected.

FIN-027: Duplicate handover is prevented.

FIN-028: Handover reduces volunteer-held funds.

FIN-029: Handover increases organization-held funds.

FIN-030: Handover does not increase collections.

FIN-031: Handover does not change total available funds.

FIN-032: Partial handover allocations remain accurate.

FIN-033: Project fund allocation is preserved.

### 10.5 Expense Tests

FIN-034: Valid expense is recorded.

FIN-035: Expense reduces available funds.

FIN-036: Insufficient account balance is rejected.

FIN-037: Insufficient project fund balance is rejected.

FIN-038: Unauthorized expense creation is rejected.

FIN-039: Duplicate expense submission is prevented.

FIN-040: Negative and zero expenses are rejected.

FIN-041: Restricted funds cannot be spent
on unauthorized purposes.

FIN-042: Concurrent expenses cannot cause
double spending.

### 10.6 Financial Correction Tests

FIN-043: Authorized correction succeeds.

FIN-044: Original financial record is preserved.

FIN-045: Correction reason is recorded.

FIN-046: Original and replacement records are linked.

FIN-047: Duplicate reversal is prevented.

FIN-048: Invalid negative balances are prevented.

FIN-049: Dependent handovers and expenses
are validated during correction.

FIN-050: Corrected values appear accurately
in public reports.

FIN-051: Correction and audit records
are created atomically.

Second-admin approval tests must follow
the finalized correction approval policy.

### 10.7 Ledger Tests

FIN-052: Every posted financial transaction
has balanced debit and credit entries.

FIN-053: Unbalanced transactions are rejected.

FIN-054: Failed financial operations roll back.

FIN-055: Posted ledger entries cannot be silently edited.

FIN-056: Internal transfers preserve total funds.

FIN-057: Transfer fees are recorded as expenses.

FIN-058: Project-specific funds remain identifiable.

FIN-059: Public and admin balances reconcile.

FIN-060: Total available funds reconcile
with all custody accounts.

## 11. Financial Reconciliation Test Scenario

Initial opening balance:

    BDT 10000

Volunteer cash donation:

    BDT 5000

Verified online donation:

    BDT 2000

Volunteer cash handover:

    BDT 3000

Organization expense:

    BDT 4000

Expected results:

    Opening Balance:          BDT 10000
    Total Collection:         BDT 7000
    Total Expense:            BDT 4000
    Volunteer-held Funds:     BDT 2000
    Organization-held Funds:  BDT 11000
    Total Remaining Balance:  BDT 13000

Expected reconciliation:

    10000 + 7000 - 4000 = 13000

    2000 + 11000 = 13000

Assumptions:

- Opening balance is held by the organization.
- All funds belong to the general fund.
- Online donations have been verified.
- No transfer fees or corrections exist.

Both reconciliation calculations must match.

## 12. Database Testing

Test the following:

- Primary key uniqueness.
- Foreign key constraints.
- Unique usernames.
- Unique session token hashes.
- Unique project slugs.
- Valid financial data types.
- Positive monetary amount constraints.
- Valid project progress values.
- Unique scoped idempotency keys.
- Online payment reference uniqueness.
- Financial transaction rollback.
- Concurrent transaction behavior.
- Ledger posting safeguards.
- Database migration correctness.

Database migrations must be tested
using isolated PostgreSQL data.

## 13. API Testing

Every implemented API endpoint must
have appropriate test coverage.

Verify:

- Correct HTTP method.
- Correct status code.
- Valid response structure.
- Valid input handling.
- Invalid input rejection.
- Authentication requirements.
- Authorization requirements.
- Record ownership.
- Pagination behavior.
- Filtering behavior.
- Idempotency behavior.
- Error handling.
- Public privacy filtering.

Sensitive responses must not contain
private credentials or internal errors.

## 14. Public Transparency Testing

Verify that unauthenticated users can:

- View total collections.
- View total expenses.
- View available balance.
- View volunteer-held funds.
- View organization-held funds.
- View donation records.
- View expense records.
- Filter financial records.
- View project-specific accounts.
- Download public PDF reports.

Public financial totals must match
the authoritative financial ledger.

Pending online donations must not
affect recognized financial totals.

## 15. Privacy Testing

Verify that public responses do not expose:

- Password hashes.
- Session tokens.
- Donor phone numbers.
- Private payment references.
- Sensitive account information.
- Private receipt URLs.
- Private volunteer information.
- Internal audit details.
- API credentials.

Additional tests:

- Anonymous donor names remain hidden.
- Donor names require publication consent.
- Private media cannot be accessed publicly.
- Public reports apply the same privacy rules.
- Unpublished projects remain inaccessible.

## 16. Project Management Testing

Verify:

- Admin can create a project.
- Admin can update project information.
- Project publication works correctly.
- Unpublished projects remain private.
- Project status transitions are valid.
- Fundraising progress is calculated correctly.
- Actual work progress is tracked separately.
- Project-specific financial records are accurate.
- Volunteers cannot publish unauthorized updates.
- Approved project updates appear publicly.

Project financial totals must not
be manually overwritten.

## 17. Media Testing

Verify:

- Valid image upload succeeds.
- Unsupported file type is rejected.
- Excessive file size is rejected.
- Invalid image content is rejected.
- Unauthorized uploads are rejected.
- Private receipts remain protected.
- Volunteer media requires approval.
- Approved photos appear in public galleries.
- Failed uploads display clear error messages.
- Media failures do not corrupt financial records.

Cloudinary integration tests must use
a separate test configuration when practical.

## 18. PDF Report Testing

Verify:

- PDF generation succeeds.
- Bengali characters render correctly.
- Bengali conjunct characters render correctly.
- The reporting period is correct.
- Opening balance is correct.
- Collection totals are correct.
- Expense totals are correct.
- Closing balance is correct.
- Custody balances are correct.
- Project filters work correctly.
- Sensitive information is excluded.
- Report totals match the ledger snapshot.
- Multi-page reports remain readable.
- PDF downloads work on mobile devices.

Reports must be visually inspected
in addition to automated checks.

## 19. Mobile Responsiveness Testing

Test representative screen widths:

    320px
    360px
    375px
    390px
    414px
    768px
    1024px
    1440px

Verify:

- No unnecessary horizontal scrolling.
- Clear navigation.
- Readable Bengali typography.
- Large financial amounts.
- Accessible donation button.
- Functional bottom navigation.
- Responsive project cards.
- Responsive images.
- Usable forms.
- Accessible PDF download.
- Proper keyboard behavior on mobile.
- Bottom navigation does not cover content.

Test on real mobile devices when available.

## 20. Accessibility Testing

Target:

    WCAG 2.2 AA

Verify:

- Appropriate color contrast.
- Keyboard accessibility.
- Visible keyboard focus.
- Accessible form labels.
- Meaningful alternative text.
- Screen reader compatibility.
- Browser zoom support.
- Readable Bengali text.
- Reduced-motion support.
- Text labels for financial statuses.
- Touch-friendly interactive controls.

Automated accessibility checks must be
supplemented by manual testing.

## 21. End-to-End Testing

Playwright will test complete
application workflows.

### Public Workflow

1. Open homepage.
2. View financial summary.
3. Open financial accounts.
4. Apply month or project filter.
5. View a financial record.
6. Download the public PDF report.

No login should be required.

### Volunteer Workflow

1. Log in as a volunteer.
2. Open quick donation form.
3. Enter a valid cash donation.
4. Submit donation.
5. View successful confirmation.
6. Verify collection history.
7. Verify cash-in-hand balance.

### Admin Workflow

1. Log in as an admin.
2. View pending online donations.
3. Verify an authorized donation.
4. Confirm volunteer cash handover.
5. Record an expense.
6. Verify administrative financial totals.
7. Verify public financial totals.
8. Review audit records.

### Project Workflow

1. Admin creates a project.
2. Volunteer submits an activity photo.
3. Admin approves the submitted content.
4. Published project appears publicly.
5. Public visitor opens the project details.

All test workflows must use synthetic data.

## 22. Slow Network Testing

Test the website under simulated
slow mobile network conditions.

Verify:

- Loading indicators appear correctly.
- Essential content remains accessible.
- Financial values are not falsely displayed as zero.
- Images load progressively.
- Duplicate clicks do not create duplicate records.
- Failed requests display clear Bengali messages.
- Retrying a financial submission remains safe.
- Valid form input is preserved when practical.

Render cold starts and database connection
delays must be considered during testing.

## 23. Performance Testing

Use Lighthouse and browser tools
to evaluate public page performance.

Initial proposed targets:

- Largest Contentful Paint: 2.5 seconds or less.
- Interaction to Next Paint: 200 milliseconds or less.
- Cumulative Layout Shift: 0.1 or less.

These targets should be evaluated under
representative conditions.

Field performance and local laboratory
measurements must be distinguished.

Additional checks:

- Optimized project images.
- Minimal unnecessary JavaScript.
- Efficient public API requests.
- Efficient database queries.
- Responsive financial filters.
- Acceptable PDF generation behavior.

Performance limitations must be documented.

## 24. Security Testing

Verify:

- SQL injection protection.
- Cross-site scripting protection.
- CSRF protection.
- Session expiration.
- Unauthorized API access rejection.
- Object-level authorization.
- Rate limiting.
- File upload protection.
- Private media access protection.
- Secret handling.
- Audit history protection.
- Safe application error responses.

Security tests must be performed only
against authorized development and test systems.

## 25. Backup and Recovery Testing

Verify:

- Database backup can be created.
- Backup files remain protected.
- Backup can be restored successfully.
- Restored financial balances reconcile.
- Restored user records remain consistent.
- Restored project records remain consistent.
- Financial history remains available.
- Important audit records remain available.

Recovery tests must use an isolated environment.

A backup must not be considered reliable
until restoration has been tested.

## 26. Regression Testing

Regression tests ensure that new changes
do not break existing functionality.

After important code changes:

- Run relevant unit tests.
- Run relevant integration tests.
- Run financial reconciliation tests.
- Run authentication tests when affected.
- Run end-to-end tests when affected.

Critical financial tests must be rerun
after changes to financial business logic.

## 27. Bug Classification

### Critical

Examples:

- Incorrect financial balances.
- Unauthorized financial modification.
- Duplicate financial posting.
- Sensitive information exposure.
- Financial data loss.

Critical bugs block release.

### High

Examples:

- Donation submission failure.
- Login failure.
- Incorrect project financial reports.
- Broken mobile financial navigation.

High-priority bugs must be resolved
before public launch.

### Medium

Examples:

- Non-critical layout problems.
- Minor usability issues.
- Slow non-essential features.

### Low

Examples:

- Minor spacing inconsistencies.
- Decorative issues.
- Small visual improvements.

## 28. Test Result Documentation

Important test results must include:

- Test case identifier.
- Tested feature.
- Expected result.
- Actual result.
- Pass or fail status.
- Test date.
- Relevant error details.
- Resolution status.

Development progress and important fixes
will be recorded in development-log.md.

Sensitive information must not be
included in test logs.

## 29. Continuous Integration

GitHub Actions may be introduced
after the initial automated tests exist.

Proposed checks:

- Backend test execution.
- Frontend linting.
- TypeScript type checking.
- Frontend build verification.
- Selected end-to-end tests.

Failed critical checks must block
the affected release.

CI configuration will be finalized
during implementation.

## 30. Release Acceptance Criteria

The application may be released when:

- Critical financial tests pass.
- Financial balances reconcile.
- Duplicate financial entries are prevented.
- Authentication works correctly.
- Authorization rules are enforced.
- Public financial data remains accessible.
- Sensitive information remains protected.
- Mobile workflows work correctly.
- Bengali PDF reports work correctly.
- Database migrations are verified.
- Backup restoration has been tested.
- No unresolved critical or high-priority
  security and financial bugs remain.
- Production configuration has been verified.

## 31. Testing Status

Initial testing strategy documented.

No application test cases have been
implemented or executed yet.

Detailed test files will be created
during development of each module.

All proposed performance targets,
test configurations, and CI workflows
must be verified during implementation.

## Testing Commitment

Correct financial records.

Secure application behavior.

Reliable mobile experience.

Transparency for everyone.