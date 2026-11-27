# Security Architecture

## 1. Overview

Project: Khalashir Bari Development Organization

Security is essential because the application
manages financial records, user accounts,
donation information, and organizational funds.

The platform must provide public financial
transparency without compromising financial
integrity or personal privacy.

## 2. Security Principles

- Public transparency does not mean public write access.
- Deny unauthorized access by default.
- Apply the principle of least privilege.
- Validate every sensitive backend request.
- Never trust frontend validation alone.
- Protect financial records from manipulation.
- Protect donor and user privacy.
- Preserve financial and administrative history.
- Keep security implementation simple and maintainable.

## 3. Authentication

Authentication verifies the identity of a user.

The application will use secure session-based
authentication for admins and volunteers.

Public visitors do not require authentication
to access published information.

Requirements:

- Unique user accounts.
- Secure username and password login.
- Strong password hashing.
- Session expiration.
- Secure logout.
- Session revocation.
- Account deactivation support.
- Login rate limiting.

Public registration for admin and volunteer
accounts will not be available in Version 1.

## 4. Password Security

Passwords must be hashed using Argon2id.

Requirements:

- Never store plain-text passwords.
- Never include passwords in API responses.
- Never include passwords in application logs.
- Support strong passwords and passphrases.
- Initial minimum password length: 15 characters.
- Allow password managers and pasted passwords.
- Reject commonly compromised passwords where practical.
- Apply login rate limiting.
- Never share admin passwords.

Password hashing parameters must be selected
and tested during implementation.

## 5. Session Security

Sessions will be stored securely in PostgreSQL.

Requirements:

- Cryptographically secure random session tokens.
- Store session token hashes in the database.
- Use HttpOnly cookies.
- Use Secure cookies in production.
- Use an appropriate SameSite cookie policy.
- Define session expiration.
- Revoke sessions during logout.
- Revoke sessions when an account is disabled.
- Rotate sessions after successful authentication.
- Revoke affected sessions after password changes.

Session cookies must not expose user passwords
or sensitive account information.

Session tokens must not be stored in localStorage.

Session lifetime and inactivity limits must
be finalized before production deployment.

## 6. Role-Based Access Control

Supported authenticated roles:

- admin
- volunteer

Public visitors remain unauthenticated.

### Public Permissions

- View published financial summaries.
- View published donation records.
- View published expense records.
- View published projects.
- View approved gallery photos.
- Download public PDF reports.
- Submit online donation information.

### Volunteer Permissions

- Access their own dashboard.
- Record authorized donations.
- View their own collection history.
- View their own cash balance.
- View their own handover records.
- Submit project photos and updates.
- Request financial corrections.

### Admin Permissions

- Manage volunteer accounts.
- Verify online donations.
- Confirm cash handovers.
- Record expenses.
- Process financial corrections.
- Manage projects and content.
- Generate reports.
- View audit logs.
- Manage authorized settings.

Every protected endpoint must enforce
role-based authorization on the server.

## 7. Object-Level Authorization

Role validation alone is not sufficient.

The backend must also verify whether the user
has permission to access a specific record.

Example:

A volunteer must not access another volunteer's
private collection history by changing a user ID
in an API request.

Record ownership must be validated
by the backend.

## 8. Admin Account Security

The organization will have two separate
admin accounts.

Requirements:

- Individual login credentials.
- Individual audit records.
- No shared admin account.
- Secure password recovery.
- Account deactivation support.
- Additional authentication for sensitive actions
  where appropriate.

Multi-factor authentication is recommended
for admin accounts.

Admin MFA implementation and recovery
procedures must be finalized before launch.

Important financial correction approval
policies must be documented separately.

## 9. Cross-Site Request Forgery Protection

Authenticated sessions will use cookies.

Therefore, state-changing requests must
be protected against CSRF attacks.

Requirements:

- CSRF token validation.
- Appropriate SameSite cookie configuration.
- Origin validation where applicable.
- Protection for authenticated POST, PUT,
  PATCH, and DELETE requests.
- No financial modifications through GET requests.

Missing or invalid CSRF tokens must cause
protected requests to be rejected.

## 10. Cross-Origin Security

The frontend will be hosted on Vercel.

The backend will be hosted on Render.

A same-origin API proxy is proposed.

Requirements:

- Allow only trusted frontend origins.
- Avoid unrestricted credentialed CORS.
- Use HTTPS in production.
- Do not expose database credentials.
- Do not expose private backend configuration.
- Validate forwarded headers appropriately.

CORS configuration must be tested
before production deployment.

## 11. Input Validation

All backend inputs must be validated.

Examples:

- Usernames.
- Passwords.
- Donation amounts.
- Expense amounts.
- Payment references.
- Project identifiers.
- Date values.
- Uploaded files.
- Search parameters.

Use Pydantic schemas for API validation.

Financial amounts must use Decimal.

Invalid or unauthorized input must be rejected.

Frontend validation is only a usability feature
and must not replace backend validation.

## 12. SQL Injection Protection

Database access will use SQLAlchemy.

Requirements:

- Use parameterized database queries.
- Never concatenate untrusted user input
  into raw SQL statements.
- Validate search and filtering parameters.
- Restrict database account permissions.
- Avoid unnecessary database privileges.

Database credentials must remain
on the backend.

## 13. Cross-Site Scripting Protection

User-generated content must be treated
as untrusted input.

Requirements:

- Escape displayed user-generated text.
- Avoid unsafe HTML rendering.
- Sanitize permitted rich-text content.
- Validate externally supplied URLs.
- Configure an appropriate Content Security Policy.
- Reject dangerous file types.

Project descriptions, donor names, and
activity updates must not execute scripts.

## 14. Financial Security

Financial records are critical system assets.

Requirements:

- Only authorized users may create financial records.
- Only admins may verify online payments.
- Only admins may confirm cash handovers.
- Only admins may record organization expenses.
- Prevent duplicate financial submissions.
- Prevent duplicate verified payment references.
- Validate available balances before spending.
- Preserve project-specific fund restrictions.
- Use atomic database transactions.
- Maintain balanced ledger entries.
- Prevent unauthorized financial corrections.
- Preserve the original financial history.

Financial records must not be permanently
deleted through normal application operations.

Financial audit records must identify
the responsible authenticated user.

## 15. Duplicate Request Protection

Financial submission endpoints must
support idempotency keys.

Requirements:

- Duplicate requests must not create
  duplicate financial records.
- Repeated payment verification must not
  create additional ledger entries.
- Repeated cash handover confirmation must
  not deduct volunteer balances twice.
- Conflicting requests using the same key
  must be rejected.
- Database constraints must support
  duplicate prevention.

Frontend button disabling alone
is not sufficient.

## 16. Rate Limiting

Rate limiting must protect sensitive
and publicly accessible endpoints.

Priority endpoints:

- Login.
- Password recovery.
- Online donation submission.
- Image upload.
- PDF report generation.
- High-frequency public API requests.

Rate limits must be configurable.

Production limits must be tested
against normal user behavior.

Rate limiting state must not rely only
on temporary process memory where durable
protection is required.

Redis is not required initially.

## 17. Media Upload Security

Cloudinary is the proposed media provider.

Requirements:

- Validate file size.
- Validate permitted file extensions.
- Verify actual file content.
- Restrict permitted image formats.
- Reject executable files.
- Reject unsafe SVG uploads.
- Generate safe storage identifiers.
- Remove unnecessary image metadata.
- Limit upload frequency.
- Restrict private receipt access.

Proposed initial image upload limit:

    5 MB per image

The final limit may be adjusted
during implementation.

Volunteer-submitted images must require
approval before public publication.

## 18. Donor Privacy

Public financial transparency must not
expose sensitive donor information.

Public information may include:

- Donation amount.
- Donation date.
- Payment method.
- Project name.
- Consented donor display name.
- Appropriate cash custody status.

Private information includes:

- Donor phone numbers.
- Full payment references.
- Private account details.
- Authentication credentials.
- Sensitive receipt information.

Donor names must only be published
when valid publication consent exists.

Anonymous donation must be supported.

Public API responses must use explicit
allowlists of publishable fields.

## 19. Receipt Security

Original receipts may contain
personal or financial information.

Requirements:

- Keep original sensitive receipts private.
- Review receipt copies before publication.
- Hide sensitive personal information.
- Use authorized access for private receipts.
- Use temporary signed URLs where appropriate.

A private database flag alone does not
secure an externally hosted file.

The media provider must enforce
the required access restrictions.

## 20. Environment Variables and Secrets

Sensitive configuration must be stored
in environment variables.

Examples:

- DATABASE_URL
- SECRET_KEY
- CLOUDINARY_API_KEY
- CLOUDINARY_API_SECRET

Requirements:

- Never commit real secrets to Git.
- Use .env files for local development.
- Use .env.example for configuration examples.
- Use hosting environment settings in production.
- Separate development and production credentials.
- Rotate credentials when exposure is suspected.
- Never expose backend secrets in frontend bundles.

Variables intended for public frontend use
must not contain confidential information.

## 21. Database Security

Neon PostgreSQL will store critical
application and financial records.

Requirements:

- Encrypted database connections.
- Restricted database credentials.
- Least-privilege application database roles.
- Separate migration privileges where practical.
- Secure connection configuration.
- Database constraints for financial integrity.
- Restricted access to audit logs.
- Separate development and production data.

The application database role should not
have unnecessary schema modification permissions.

## 22. Audit Logging

Important system changes must be logged.

Required events:

- Successful and failed login attempts.
- Account creation and deactivation.
- Role and permission changes.
- Donation verification.
- Cash handover confirmation.
- Expense creation.
- Financial corrections.
- Opening balance changes.
- Important settings changes.

Audit records should identify:

- Responsible user when available.
- Action performed.
- Related entity.
- Relevant previous and new values.
- Reason when applicable.
- Timestamp.

Audit records must not contain:

- Plain-text passwords.
- Session tokens.
- API secrets.
- Unnecessary sensitive donor information.

Normal application operations must not
allow audit records to be edited or deleted.

## 23. Security Headers

Production responses should include
appropriate security headers.

Proposed headers:

- Content-Security-Policy
- Strict-Transport-Security
- X-Content-Type-Options
- Referrer-Policy
- Permissions-Policy

Frame embedding restrictions must
protect against clickjacking.

Header policies must be tested against
the frontend and media requirements.

## 24. Error Handling

Public error messages must be simple
and understandable.

Internal errors must not expose:

- Database credentials.
- SQL statements.
- Stack traces.
- Internal server paths.
- API secrets.
- Private user information.

Detailed diagnostic information must
remain in restricted application logs.

Production debug mode must be disabled.

## 25. Backup and Recovery

Financial data must have a reliable
backup and recovery process.

Requirements:

- Regular database backups.
- Encrypted backup storage.
- Restricted backup access.
- Storage outside the application server.
- Periodic restoration testing.
- Separate development and production data.
- Documented recovery procedures.

Proposed initial backup frequency:

    Daily

Backup retention and recovery targets
must be finalized before production.

## 26. Dependency Security

Frontend and backend dependencies
must be maintained carefully.

Requirements:

- Use supported dependency versions.
- Commit dependency lockfiles where applicable.
- Review dependency security advisories.
- Avoid unnecessary packages.
- Test updates before production deployment.
- Remove unused dependencies.
- Prevent accidental secret commits.

Security-sensitive dependencies must
receive appropriate maintenance.

## 27. Production Deployment Security

Before production launch:

- HTTPS must be enabled.
- Production debug mode must be disabled.
- Secure cookie settings must be verified.
- Environment variables must be configured.
- Admin credentials must be secured.
- Database access must be restricted.
- CORS and CSRF protection must be tested.
- Private media access must be tested.
- Backup and recovery must be verified.
- Critical financial security tests must pass.

Hosting limitations and acceptable-use
requirements must also be reviewed.

## 28. Security Incident Response

If a security incident occurs:

1. Restrict affected access.
2. Preserve relevant audit records.
3. Identify the affected accounts and data.
4. Revoke compromised sessions.
5. Rotate exposed credentials.
6. Investigate financial inconsistencies.
7. Correct the underlying vulnerability.
8. Recover and verify affected data.
9. Document the incident and response.

Financial records must not be silently
changed during incident recovery.

## 29. Security Testing

The following tests are required:

- Invalid login rejection.
- Login rate limiting.
- Expired session rejection.
- Revoked session rejection.
- Unauthorized admin endpoint rejection.
- Volunteer record ownership validation.
- CSRF attack rejection.
- SQL injection protection.
- Cross-site scripting protection.
- Duplicate financial request prevention.
- Concurrent financial operation safety.
- Private receipt access protection.
- Invalid file upload rejection.
- Public API privacy filtering.
- Audit history protection.
- Database backup restoration.

Critical security tests must pass
before public launch.

## 30. Pending Security Decisions

The following require final configuration:

- Session lifetime.
- Session inactivity timeout.
- Admin MFA implementation.
- Password recovery workflow.
- Exact rate limits.
- Final image upload limits.
- Financial correction approval policy.
- Backup retention period.
- Recovery time and recovery point targets.
- Production monitoring configuration.

## 31. Security Status

Initial security requirements documented.

Authentication, authorization, encryption,
financial safeguards, and security tests
have not been implemented yet.

Documentation alone does not guarantee
application security.

## Security Commitment

Public information must remain accessible.

Private information must remain protected.

Financial changes must remain authorized.

Every important action must be traceable.