# UI/UX Design System

## 1. Project Identity

Project Name:
Khalashir Bari Development Organization

Bengali Name:
খালাছির বাড়ি উন্নয়নমূলক সংগঠন

Design Philosophy:

- Simplicity First
- Mobile First
- Financial Transparency First
- Accessibility First
- Modern Islamic Minimalism

The website must be easy to understand and use
for people of all ages and technical abilities.

## 2. Design Inspiration

Primary inspiration:

https://assunnahfoundation.org/

Secondary inspiration:

https://ektakayshikkha.org/

The website will adopt a green and white
Islamic-inspired visual identity.

The layout, components, navigation, and overall
user experience must remain original.

The interface must be modern, clean, spacious,
professional, and user-friendly.

## 3. Brand Color Palette

| Token | HEX | Usage |
|---|---|---|
| Primary | #006B3C | Primary buttons and branding |
| Primary Dark | #004D2C | Balance cards and footer |
| Primary Hover | #005830 | Button hover state |
| Secondary | #16834D | Icons and progress indicators |
| Soft Green | #EAF5EE | Section backgrounds |
| Background | #F8FAF9 | Main page background |
| Surface | #FFFFFF | Cards and forms |
| Text Primary | #172B21 | Headings and body text |
| Text Secondary | #64748B | Supporting text |
| Border | #E2E8E4 | Borders and dividers |

### Semantic Colors

| State | HEX |
|---|---|
| Success | #166534 |
| Warning | #92400E |
| Error | #B91C1C |
| Information | #1D4ED8 |

Colors must not be the only method
of communicating status.

Every financial status must include
a clear text label.

## 4. Typography

### Bengali

Primary font:

    Hind Siliguri

Fallback:

    Noto Sans Bengali
    sans-serif

### English

Primary font:

    Inter

### Arabic

Primary font:

    Amiri

Fonts should be self-hosted where practical.

Only necessary font weights should be loaded
to reduce page loading time.

## 5. Font Size System

| Element | Mobile | Desktop |
|---|---|---|
| Hero Heading | 30px | 48px |
| Page Heading | 28px | 36px |
| Section Heading | 24px | 32px |
| Card Heading | 20px | 22px |
| Body Text | 17px | 18px |
| Financial Amount | 30px | 36px |
| Button Text | 16px | 16px |
| Navigation | 14px | 16px |
| Supporting Text | 14px | 14px |

Font sizes are baseline design values.

Responsive typography must support browser zoom
and user-controlled text scaling.

### Font Weights

- Regular: 400
- Medium: 500
- Semibold: 600
- Bold: 700

Avoid excessively thin font weights.

Bengali body text should use a line height
between 1.6 and 1.8.

Financial amounts must be large and readable.

## 6. Spacing System

Use a consistent spacing scale:

    4px
    8px
    12px
    16px
    24px
    32px
    48px
    64px

Use sufficient spacing between:

- Headings and paragraphs.
- Form fields.
- Buttons.
- Financial records.
- Project cards.
- Navigation items.

Avoid crowded layouts.

## 7. Responsive Design

Design must begin with mobile devices.

Proposed responsive breakpoints:

- Mobile: Below 640px
- Small Tablet: 640px and above
- Tablet: 768px and above
- Desktop: 1024px and above
- Large Desktop: 1280px and above

Requirements:

- Support screens starting from 320px width.
- No unnecessary horizontal scrolling.
- Responsive images.
- Adaptive card layouts.
- Touch-friendly controls.
- Desktop sidebar for administrative pages.
- Mobile bottom navigation.
- Responsive forms and dialogs.

Mobile pages must not simply be
scaled-down desktop pages.

## 8. Public Navigation

### Desktop

The main navigation should include:

- মূলপাতা
- আমাদের সম্পর্কে
- কার্যক্রম
- হিসাব
- যোগাযোগ
- দান করুন

The donation button should remain prominent.

### Mobile

Bottom navigation:

- হোম
- হিসাব
- কার্যক্রম
- দান

Additional pages will be accessible
through the mobile menu.

The financial accounts page must be
accessible with a single navigation tap.

Bottom navigation must respect device safe areas
and must not cover page content.

## 9. Public Homepage

The homepage should contain the following sections:

### 9.1 Header

- Organization logo.
- Organization name.
- Navigation.
- Donation button.

### 9.2 Hero Section

- Real community development photograph.
- Short and meaningful Bengali heading.
- Brief organization introduction.
- Donate button.
- View accounts button.

Proposed slogan:

আমাদের এলাকা, আমাদের দায়িত্ব।

### 9.3 Financial Overview

Display prominently near the top of the homepage:

- Total collection.
- Total expenses.
- Current remaining balance.
- Link to complete financial accounts.

Financial values must come from the backend.

Do not display fabricated financial information
on the production website.

### 9.4 Ongoing Projects

Display current local development projects.

Each card should contain:

- Real project cover photo.
- Project name.
- Short description.
- Project status.
- Collected amount.
- Target amount, when applicable.
- Fundraising progress.
- Details button.

### 9.5 Recent Activities

Display approved activity photos and updates.

### 9.6 Islamic Inspiration

Display a short Quran verse or authentic Hadith.

Include:

- Arabic text when available.
- Bengali translation.
- Verified source reference.

### 9.7 Footer

Include:

- Organization identity.
- Contact information.
- Committee information link.
- Privacy policy link.
- Social media links when available.

## 10. Public Financial Accounts Page

This is the primary feature of the website.

The page must be understandable without
requiring financial or accounting knowledge.

Display:

- মোট সংগ্রহ
- মোট ব্যয়
- বর্তমান অবশিষ্ট অর্থ
- ভলান্টিয়ারের হাতে
- সংগঠনের তহবিলে

Provide simple transaction filters:

- সকল হিসাব
- সংগ্রহ
- ব্যয়
- Date range
- Month
- Project

Mobile devices should use readable
transaction cards.

Desktop devices may use accessible tables.

Each donation record should display:

- Published donor name or anonymous label.
- Donation amount.
- Donation date.
- Payment method.
- Relevant project.
- Cash custody status, when applicable.

Each expense record should display:

- Expense title.
- Amount.
- Date.
- Relevant project.
- Public receipt evidence, when available.

Include a clearly visible PDF download option.

Display the last successful update time.

Never present stale or unavailable information
as current verified financial data.

## 11. Financial Status Labels

| Status | Bengali Label |
|---|---|
| Volunteer custody | হাতে আছে |
| Partial handover | আংশিক জমা |
| Fully deposited | জমা হয়েছে |
| Pending verification | যাচাই বাকি |
| Verified | যাচাই হয়েছে |
| Rejected | বাতিল |
| Corrected | সংশোধিত |

Pending online donations must not be included
in recognized collection totals.

Private verification records must not be
automatically exposed to public visitors.

## 12. Project Details Page

Each project page should contain:

- Project title.
- Project location.
- Project status.
- Project cover image.
- Short project description.
- Start date.
- Fundraising target.
- Total collection.
- Total expenses.
- Remaining project funds.
- Fundraising progress.
- Actual work progress.
- Project activity timeline.
- Photo gallery.
- Related public financial records.
- Donate button when applicable.

Fundraising progress and actual work progress
must be displayed separately.

Use real local project information.

## 13. Volunteer Interface

The volunteer portal must prioritize speed
and simplicity.

Mobile navigation:

- হোম
- দান যোগ
- ইতিহাস

Volunteer dashboard:

- Today's collection.
- Total collection.
- Current cash-in-hand balance.
- Recent donations.
- Quick donation entry button.

### Quick Donation Form

Primary fields:

- Amount.
- Optional donor name and publication consent.
- Project or general fund.
- Payment method.

Cash donation entry must require
as few interactions as possible.

Quick amount buttons:

    50
    100
    500
    1000

The amount field must support
Bengali and English digits.

Use a suitable mobile numeric keyboard.

Additional online payment information should
only appear when the relevant method is selected.

The submit button must be prominent.

After submission, display a clear success
or error message.

Prevent repeated submissions during loading.

## 14. Admin Interface

### Desktop

Use a clean sidebar navigation.

### Mobile

Use compact bottom navigation:

- ড্যাশবোর্ড
- যাচাই
- এন্ট্রি
- হিসাব
- আরও

Admin dashboard should prioritize:

- Today's collections.
- Today's expenses.
- Pending online donation verification.
- Outstanding volunteer cash.
- Pending project updates.
- Quick expense entry.
- Quick donation entry.
- Monthly reports.

Avoid unnecessary charts and widgets.

Administrative forms must use
clear Bengali labels.

## 15. Button Design

Primary button:

- Dark green background.
- White text.
- Minimum height: 48px.
- Border radius: 10px to 12px.
- Medium or semibold font weight.

Secondary button:

- White or transparent background.
- Green border.
- Green text.

Destructive button:

- Accessible red color.
- Clear confirmation when required.

All important buttons must support:

- Hover state.
- Focus state.
- Active state.
- Loading state.
- Disabled state.

Interactive touch targets should be
at least 48px where practical.

## 16. Card Design

Cards should use:

- White background.
- Subtle border.
- Border radius: 12px to 16px.
- Comfortable internal padding.
- Minimal shadow.
- Clear visual hierarchy.

Avoid:

- Excessive shadows.
- Excessive gradients.
- Glassmorphism on financial screens.
- Decorative elements that reduce readability.
- Unnecessary card nesting.

## 17. Form Design

Requirements:

- Clear and visible field labels.
- Large input areas.
- Minimum input height: 48px.
- Simple Bengali helper text.
- Clear validation messages.
- Visible required field indicators.
- Logical field ordering.
- Preservation of valid input after an error.

Keep primary workflows short.

Do not force all forms into one screen
if doing so harms readability.

Never rely only on frontend validation.

## 18. Photography and Gallery

Use actual organization and community photos.

Image requirements:

- WebP or other optimized web formats.
- Responsive image sizes.
- Lazy loading for below-the-fold images.
- Meaningful alternative text.
- Consistent aspect ratios.
- Full-screen image viewing when appropriate.

Recommended aspect ratios:

- Hero: 16:9
- Project cover: 4:3
- Gallery: 4:3 or 1:1

Private receipts must remain protected.

Public photographs must respect
the privacy and dignity of individuals.

Placeholder photos may be used in development
but must not be represented as actual local work.

## 19. Islamic Visual Identity

Use subtle Islamic-inspired design elements.

Suitable locations:

- Hero background accents.
- Section separators.
- Islamic inspiration section.
- Footer.

Avoid excessive decorative patterns.

Religious content must be presented respectfully.

The overall interface must remain
modern, clean, and accessible.

## 20. Icons and Animation

Icon library:

    Lucide React

Icons must support clear navigation
and recognition of actions.

Important icons should include text labels.

Animation should be limited to:

- Button interactions.
- Menu transitions.
- Expand and collapse interactions.
- Subtle loading indicators.

Respect the user's reduced-motion preference.

Avoid animations that delay financial information
or interfere with user interactions.

## 21. Loading and Error States

Every data-driven page must handle:

- Initial loading.
- Successful data retrieval.
- Empty results.
- Network failure.
- Server failure.
- Retry actions.

Use lightweight skeleton loaders where appropriate.

For financial data:

- Never show zero as a substitute for failed loading.
- Show a clear error message when data is unavailable.
- Mark cached information with its update time.

During financial submission:

- Display a loading message.
- Prevent accidental repeat submission.
- Preserve the input if a recoverable error occurs.

Example Bengali messages:

    তথ্য লোড হচ্ছে...
    পাঠানো হচ্ছে...
    সফলভাবে যোগ হয়েছে।
    কোনো তথ্য পাওয়া যায়নি।
    সংযোগে সমস্যা হয়েছে। আবার চেষ্টা করুন।

## 22. Accessibility

Target:

    WCAG 2.2 AA

Requirements:

- Sufficient text contrast.
- Minimum 4.5:1 contrast for normal text.
- Minimum 3:1 contrast for large text.
- Visible keyboard focus.
- Keyboard-accessible interactions.
- Semantic HTML.
- Accessible form labels.
- Screen reader support.
- Meaningful image alternative text.
- No color-only status communication.
- Support browser zoom and text scaling.
- Reduced-motion support.

Accessibility must be tested during development.

## 23. Bengali Language Guidelines

Use simple and understandable Bengali.

Prefer:

| Technical Term | User Interface |
|---|---|
| Transaction | লেনদেন |
| Donation | দান |
| Collection | সংগ্রহ |
| Expense | ব্যয় |
| Balance | অবশিষ্ট অর্থ |
| Verification | যাচাই |
| Handover | টাকা জমা |
| Report | প্রতিবেদন |
| Settings | সেটিংস |

Display monetary amounts in Bengali format.

Example:

    ৳১,২৫,০০০.০০

Accept Bengali and English numbers
in financial input fields.

Internally normalize numeric values before
sending them to the backend.

## 24. Frontend Performance

- Optimize all public images.
- Minimize unnecessary JavaScript.
- Load essential content first.
- Avoid heavy animation libraries where unnecessary.
- Use server rendering for suitable public content.
- Paginate long financial histories.
- Keep financial information reasonably fresh.
- Use lightweight and reusable components.
- Test on slow mobile connections.

## 25. UI Testing Requirements

Test at representative screen widths:

    320px
    360px
    375px
    390px
    414px
    768px
    1024px
    1440px

Verify:

- Navigation usability.
- Bengali text readability.
- Financial amount visibility.
- Button accessibility.
- Form usability.
- Image responsiveness.
- No horizontal overflow.
- Loading and error states.
- Keyboard navigation.
- Financial filter functionality.
- Mobile PDF download.
- Color contrast.
- Browser zoom.

## 26. Design Commitment

The website must be:

- Simple to use.
- Modern in appearance.
- Respectful of Islamic values.
- Accessible to people of all ages.
- Optimized for mobile devices.
- Transparent in financial reporting.

Visual decoration must never take priority
over usability or financial transparency.

## 27. Design Status

Initial design guidelines documented.

Actual frontend implementation, responsive
behavior, accessibility compliance, and visual
quality must be verified during development.

Organization logo, actual project photographs,
and official content are still pending.

## Project Philosophy

Simple UI.
Modern Islamic Design.
Complete Financial Transparency.