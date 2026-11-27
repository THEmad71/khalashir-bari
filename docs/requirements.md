# Project Requirements

## 1. Project Information

- Project Name: Khalashir Bari Development Organization
- Bengali Name: খালাছির বাড়ি উন্নয়নমূলক সংগঠন
- Version: 1.0
- Project Type: Community Development and Donation Management
- Primary Language: Bengali
- Design Approach: Mobile-first

## 2. Project Objective

Build a modern, simple, secure, and transparent website
for local community development activities.

Anyone should be able to view the organization's
donations, expenses, available funds, ongoing projects,
and activity photos without creating an account.

## 3. Core Principles

- Financial transparency first.
- Simple and user-friendly experience.
- Mobile-first responsive design.
- Modern Islamic visual identity.
- Accurate financial records.
- Security and donor privacy.
- No unnecessary complexity.

## 4. User Roles

### 4.1 Public User

Public users do not require an account.

They can:

- View the homepage.
- View total collections.
- View total expenses.
- View current balance.
- View funds held by volunteers.
- View funds held by the organization.
- View individual donation records.
- View individual expense records.
- Filter financial records by date and project.
- Download Bengali PDF reports.
- View ongoing and completed projects.
- View project progress and photos.
- Submit online donation information.
- View organization and committee information.
- View contact information.

### 4.2 Volunteer

Volunteers require a secure account.

They can:

- Log in securely.
- Record cash donations.
- Submit mobile banking donation information.
- View their own collection history.
- View their own cash-in-hand balance.
- View their cash handover history.
- Submit project photos and activity updates.
- Request corrections for incorrect entries.

Volunteers cannot:

- Verify online donations.
- Approve cash handovers.
- Record organization expenses.
- Delete financial records.
- Manage other users.

### 4.3 Admin

The organization will have two separate admin accounts.

Admins can:

- View the administrative dashboard.
- Create and manage volunteer accounts.
- Verify online donations.
- Confirm full or partial cash handovers.
- Record donations and expenses.
- Correct incorrect financial records.
- Manage ongoing and completed projects.
- Upload and approve project photos.
- Manage committee information.
- Manage Quran verses and Hadith content.
- Generate financial reports.
- Manage organization settings.
- View audit logs.

## 5. Public Website Pages

- Homepage
- Financial Accounts
- Projects
- Project Details
- Photo Gallery
- Donation Page
- About Us
- Committee Information
- Contact
- Privacy Policy
- Login

## 6. Financial Requirements

- Financial records must be publicly accessible.
- Cash donations and online donations must be distinguished.
- Unverified online donations must not affect the balance.
- Cash handovers must not increase total collections.
- Volunteer-held funds must be tracked separately.
- Organization-held funds must be tracked separately.
- Opening balances must be supported.
- General and project-specific funds must be tracked.
- Duplicate donations must be prevented.
- Financial records must not be permanently deleted.
- Corrections must preserve the original record.
- Every financial change must have an audit record.
- Public and admin reports must use the same financial data.
- Financial calculations must use exact decimal arithmetic.

## 7. Project Management Requirements

Each project should contain:

- Project name.
- Project description.
- Project location.
- Cover photo.
- Start date.
- Project status.
- Target budget.
- Total collected amount.
- Total expenses.
- Remaining project funds.
- Fundraising progress.
- Actual work progress.
- Activity updates.
- Photo gallery.

Project statuses:

- Planned
- Ongoing
- Completed
- Paused

Admins must be able to manage projects without
changing the website source code.

## 8. UI and UX Requirements

- Inspired by As-Sunnah Foundation.
- Original and modern website layout.
- Dark green and white visual identity.
- Subtle Islamic design elements.
- User-friendly Bengali typography.
- Large and readable financial amounts.
- Simple Bengali navigation labels.
- Minimum 48px height for primary buttons.
- Mobile bottom navigation.
- No unnecessary animations.
- No horizontal scrolling on mobile.
- Support Bengali and English numeric input.
- Clear loading, success, and error messages.
- Optimized project photos.
- Accessible text contrast.
- Support browser zoom and text scaling.

## 9. Security and Privacy Requirements

- Separate admin and volunteer accounts.
- Secure password hashing.
- Server-side role-based authorization.
- Secure session management.
- CSRF protection.
- Login rate limiting.
- Input validation.
- Duplicate submission protection.
- Secure image uploads.
- Protection of database credentials.
- Regular database backups.
- Financial audit logging.

Donor phone numbers, private transaction IDs,
passwords, and sensitive receipt information
must not be publicly exposed.

Donor names may only be displayed with consent.

## 10. Performance Requirements

- Fast loading on mobile devices.
- Optimized WebP images.
- Lazy loading for project photos.
- Lightweight frontend components.
- Pagination for financial records.
- Efficient database queries.
- Clear loading indicators during slow requests.
- Prevention of repeated form submissions.

## 11. Technology Requirements

- Frontend: Next.js and TypeScript
- Styling: Tailwind CSS
- Backend: FastAPI and Python 3.13
- Database: Neon PostgreSQL
- ORM: SQLAlchemy
- Migration: Alembic
- Frontend Hosting: Vercel
- Backend Hosting: Render
- Media Storage: Cloudinary (proposed)
- Version Control: Git and GitHub

## 12. MVP Scope

The first release must include:

- Public website.
- Public financial accounts.
- Donation management.
- Expense management.
- Volunteer cash tracking.
- Cash handover management.
- Manual online donation verification.
- Project management.
- Photo gallery.
- Bengali PDF reports.
- Admin and volunteer authentication.
- Audit logs.
- Database backup and recovery.

## 13. Out of Scope for Version 1

- Native Android or iOS applications.
- Automated payment gateway integration.
- Advanced financial analytics.
- Automated SMS notifications.
- Offline financial transactions.
- Multiple organization branches.
- Microservices architecture.

## 14. Pending Decisions

- Official organization logo.
- Final English organization name.
- Official contact information.
- Official payment account details.
- Existing opening balance.
- Actual project information and photos.
- Final domain name.
- Final financial correction approval policy.
- Final production hosting plan.

## 15. Success Criteria

The project will be considered successful when:

- Anyone can easily view financial records without login.
- Financial calculations are accurate and consistent.
- Volunteers can record donations quickly.
- Admins can manage accounts and projects easily.
- The website works properly on mobile devices.
- Sensitive information remains protected.
- Actual community development activities are visible.
- Critical security and financial tests pass.

## Project Philosophy

Simple UI.
Modern Islamic Design.
Complete Financial Transparency.