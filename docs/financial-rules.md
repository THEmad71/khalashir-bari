# Financial Business Rules

## 1. Overview

Project: Khalashir Bari Development Organization

Financial transparency is the primary objective
of this platform.

Every financial transaction must be accurate,
traceable, secure, and publicly understandable.

Currency: BDT
Timezone: Asia/Dhaka

## 2. Core Financial Principles

- Every taka must be accounted for.
- Collection and cash handover are different events.
- Cash handovers must not create additional income.
- Financial records must not be permanently deleted.
- Every correction must preserve financial history.
- Unverified online donations must not affect balances.
- Public reports and admin reports must reconcile.
- Sensitive donor information must remain private.
- Financial calculations must use exact decimal arithmetic.
- All financial changes must be auditable.

## 3. Financial Accounts

The system will initially support:

### 3.1 Volunteer Cash Account

Represents money collected by a volunteer
but not yet handed over to the organization.

Each volunteer will have an individual cash account.

### 3.2 Organization Cash Account

Represents physical cash held by the organization.

### 3.3 Mobile Banking Account

Represents verified funds held in an official
mobile banking account.

Initial provider:

- bKash

Additional providers may be introduced later.

### 3.4 Bank Account

Represents funds held in the organization's
official bank account, when applicable.

### 3.5 Donation Income Account

Records recognized donation income.

### 3.6 Expense Account

Records organizational expenditure.

### 3.7 Opening Balance Equity Account

Represents the organization's existing funds
when the system is introduced.

## 4. Opening Balance

Opening balance represents money already held
by the organization before using this platform.

Rules:

- Only authorized admins may record opening balances.
- An effective date must be provided.
- The amount must be assigned to a custody account.
- The general or project-specific fund must be identified.
- Supporting financial information must be recorded.
- Opening balances must not count as new donations.
- Duplicate opening balances must be prevented.
- Corrections must use the financial correction process.

Ledger example:

    Debit: Organization Cash
    Credit: Opening Balance Equity

## 5. Cash Donation Rules

When a volunteer receives a cash donation:

1. Enter the donation amount.
2. Select the relevant project or general fund.
3. Enter donor name if available.
4. Record donor publication consent.
5. Submit the donation.

Rules:

- Donation amount must be greater than zero.
- Amount must support a maximum of two decimal places.
- Donor name is optional.
- Anonymous donations must be supported.
- Authorized cash donations are recognized immediately.
- Cash remains in the volunteer's custody account.
- Public records must show the current custody status.
- Duplicate submissions must be prevented.
- The financial event must generate balanced ledger entries.

Ledger example:

    Debit: Volunteer Cash
    Credit: Donation Income

Cash donations received directly by an admin
must be assigned to the appropriate organization
cash account.

## 6. Online Donation Rules

The initial version will support manual
bKash payment verification.

Workflow:

1. Donor sends money to the official payment account.
2. Donor submits amount and payment reference.
3. Donation is marked as pending.
4. Admin checks the actual payment record.
5. Admin confirms or rejects the donation.

Rules:

- Pending donations must not increase recognized income.
- Pending donations must not increase available funds.
- Payment references must be normalized.
- Duplicate verified payment references are prohibited.
- Admin must verify the actual received amount.
- The payment destination must be verified.
- Verification must record the responsible admin and time.
- Rejected donations must not affect financial balances.
- A verified donation must not be posted twice.

Ledger example after verification:

    Debit: Mobile Banking Account
    Credit: Donation Income

Private payment references and donor phone numbers
must never appear in public reports.

## 7. Cash Handover Rules

Cash handover occurs when a volunteer transfers
collected money to the organization.

Rules:

- Only an authorized admin may confirm receipt.
- Full and partial handovers are supported.
- Handover amount must be greater than zero.
- Handover must not exceed available volunteer cash.
- The actual receiving account must be identified.
- The responsible admin must be recorded.
- Project-specific fund allocation must be preserved.
- Duplicate handover submissions must be prevented.
- Handover must not increase recognized donations.
- Handover must not change the organization's total balance.

Ledger example:

    Debit: Organization Cash
    Credit: Volunteer Cash

Public donation custody statuses:

- Held by volunteer
- Partially deposited
- Deposited

Individual donation custody statuses must be
derived from explicit handover allocations.

A partial handover must not incorrectly mark
every donation as fully deposited.

## 8. Expense Rules

Expenses represent actual organizational spending.

Required information:

- Expense amount.
- Expense title or purpose.
- Expense date.
- Source financial account.
- General or project-specific fund.
- Responsible admin.

Supporting information:

- Description.
- Receipt or supporting document.
- Relevant project.

Rules:

- Only authorized admins may record expenses.
- Expense amount must be greater than zero.
- The selected account must have sufficient funds.
- The selected fund must have sufficient available funds.
- Expenses must reduce the relevant available balance.
- Restricted funds must not be used for unrelated purposes.
- Duplicate expense submissions must be prevented.
- Missing receipt reasons must be recorded when applicable.
- Sensitive receipt information must remain private.
- Public receipt copies must be reviewed before publication.

Ledger example:

    Debit: Expense
    Credit: Organization Cash

## 9. General and Project Funds

Donations may be assigned to:

- General fund.
- A specific project fund.

General funds may support approved
organizational and development activities.

Project-specific donations must remain
allocated to their designated project.

Rules:

- Project funds must be tracked independently.
- Cash handovers must preserve fund allocation.
- Custody transfers must preserve fund allocation.
- Expenses must identify the funding source.
- Project funds must not be silently reassigned.
- Any permitted fund reallocation must be documented,
  authorized, and recorded in the ledger.

Restricted fund reallocation policy must be
finalized before enabling such transfers.

## 10. Internal Account Transfers

Internal transfers move existing money
between organizational custody accounts.

Examples:

- Mobile banking to organization cash.
- Organization cash to bank account.
- Bank account to organization cash.

Rules:

- Transfers must not create donation income.
- Transfers must not change total available funds.
- The source account must have sufficient funds.
- Fund restrictions must be preserved.
- Transfer fees must be recorded as separate expenses.
- Every transfer must have an audit record.

Ledger example:

    Debit: Destination Account
    Credit: Source Account

## 11. Financial Correction Rules

Posted financial transactions must not be
silently edited or permanently deleted.

When an incorrect financial record is discovered:

1. Identify the original transaction.
2. Record the correction reason.
3. Validate the requested correction.
4. Reverse the incorrect ledger transaction.
5. Post a replacement transaction when required.
6. Link all correction records.
7. Create an audit record.

Rules:

- Only authorized admins may approve corrections.
- Volunteers may request corrections.
- Original financial history must remain accessible.
- Corrected amounts must be validated.
- A reversal must not be posted twice.
- Corrections must not create invalid negative balances.
- Related handovers and expenses must be considered.
- Dependent transactions may require reconciliation.
- The complete correction must be atomic.

Public reports must reflect the corrected financial
amount without counting both the original and
replacement as separate donations.

Public correction history must exclude
private or sensitive information.

The final second-admin approval policy must
be agreed before production deployment.

## 12. Financial Balance Formulas

### Total Recognized Collection

    Net Recognized Cash Donations
    + Net Verified Online Donations

Opening balances and internal transfers
must not be included in total collections.

### Total Available Balance

    Net Opening Balance
    + Net Recognized Collections
    - Net Expenses

### Volunteer Cash Balance

    Net Cash Assigned to Volunteer
    - Net Cash Handed Over

Any approved corrections must be included
in the corresponding ledger calculations.

### Organization-held Funds

    Organization Cash Balance
    + Mobile Banking Balance
    + Bank Account Balance

### Financial Reconciliation

    Total Available Balance
    =
    Total Volunteer-held Funds
    + Total Organization-held Funds

Both totals must match.

### Project Available Balance

    Project Opening Balance
    + Net Project Donations
    + Authorized Net Fund Allocations
    - Net Project Expenses

Project-specific funds must reconcile
with the relevant ledger entries.

### Fundraising Progress

    Net Campaign Donations / Target Budget * 100

Opening balances and internal transfers
must not be counted as new fundraising.

Fundraising progress may exceed 100 percent.

Projects without a positive fundraising target
must not display a calculated percentage.

## 13. Public Financial Transparency

The public website must display:

- Opening balance.
- Total recognized collections.
- Total expenses.
- Total remaining balance.
- Total funds held by volunteers.
- Total funds held by the organization.
- Donation history.
- Expense history.
- Project-specific financial records.
- Cash custody status.
- Public correction history.
- Last updated date and time.

Public filters:

- Date range.
- Month.
- Project.
- Collection or expense.

Public financial amounts must be displayed
using readable Bengali formatting.

No login is required to view public accounts.

## 14. Donor Privacy Rules

A donor's name may only be displayed
when publication consent has been provided.

Anonymous donors must be displayed using
an appropriate Bengali anonymous label.

Public records must never expose:

- Donor phone numbers.
- Private payment references.
- Private account information.
- Authentication information.
- Sensitive receipt content.
- Private volunteer information.

Changing name publication consent must not
change the financial amount or ledger history.

## 15. Duplicate Transaction Prevention

All financial submission endpoints must
support idempotency protection.

Rules:

- Repeated submissions must not create duplicate records.
- Each financial request must have an idempotency key.
- Idempotency keys must have an appropriate scope.
- Reusing a key with different input must be rejected.
- Unique database constraints must enforce uniqueness.
- Online payment references must be checked separately.
- Concurrent verification must not create double posting.

Frontend button disabling alone is not sufficient.

## 16. Financial Validation

The backend must validate:

- User authorization.
- Positive monetary amounts.
- Decimal precision.
- Available account balance.
- Available project fund balance.
- Payment verification status.
- Duplicate transaction references.
- Idempotency keys.
- Financial account status.
- Ledger entry balance.

Large donation amounts should require
an additional confirmation in the interface.

Initial confirmation threshold:

    BDT 5000

This threshold is a proposed configurable value.

All backend validation remains mandatory.

## 17. Financial Transaction Integrity

Every posted financial event must contain
balanced debit and credit entries.

    Total Debit = Total Credit

Critical operations must use atomic
PostgreSQL database transactions.

The financial operation must either:

- Complete successfully in full.
- Roll back completely when an error occurs.

Concurrency safeguards must prevent:

- Double spending.
- Duplicate financial posting.
- Excessive cash handovers.
- Conflicting financial corrections.

Posted ledger entries must be append-only
under normal application operations.

## 18. Audit Log Requirements

Financial audit records must include:

- Responsible user.
- Action performed.
- Related financial record.
- Previous information where relevant.
- New information where relevant.
- Correction reason where applicable.
- Timestamp.

Audit records must not contain passwords,
session tokens, or private service credentials.

Normal application operations must not
allow audit history to be deleted or modified.

## 19. Financial Reports

Public reports must include:

- Organization name.
- Reporting period.
- Opening balance for the period.
- Recognized collections during the period.
- Expenses during the period.
- Closing balance.
- Volunteer-held funds.
- Organization-held funds.
- Published transaction details.
- Report generation date.

Period opening balance must reflect the
balance before the selected reporting period.

Period closing balance must reflect the
balance at the end of the selected period.

Reports must use a consistent ledger snapshot.

All reports must support Bengali text and
appropriate privacy filtering.

## 20. Financial Test Cases

The system must be tested for:

- Cash donation recognition.
- Pending online donation exclusion.
- Online donation verification.
- Duplicate online donation rejection.
- Full cash handover.
- Partial cash handover.
- Excessive cash handover rejection.
- Valid expense posting.
- Insufficient fund rejection.
- Project fund restriction enforcement.
- Internal account transfers.
- Financial correction and reversal.
- Duplicate request prevention.
- Concurrent financial requests.
- Ledger debit and credit equality.
- Public and admin balance reconciliation.
- Donor privacy protection.
- Monthly report accuracy.

## 21. Pending Financial Decisions

The following policies require final approval:

- Second-admin approval for important corrections.
- Exact restricted fund reallocation policy.
- Cash handover allocation interface.
- Receipt requirement and exception policy.
- Official opening balance.
- Official payment accounts.
- Large amount confirmation threshold.
- Outstanding cash reminder threshold.

No unresolved financial policy should be
silently enabled in production.

## 22. Core Financial Commitment

Every donation must be recorded.

Every expense must be accountable.

Every balance must be explainable.

Every correction must be traceable.

Financial transparency must remain
accessible to everyone.