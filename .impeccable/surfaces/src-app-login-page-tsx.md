---
version: 1
slug: "src-app-login-page-tsx"
primary_target: "src/app/login/page.tsx"
related_targets: ["src/app/(workspace)/layout.tsx"]
---

SCOPE: New private sign-in surface for the Nodriza Atelier web application.
MODE: Operate.
AUDIENCE: Dueña/o or authorized staff of a tailoring or sewing atelier, with tablet use prioritized and responsive support for mobile and desktop.
TASK: Sign in as the single admin account and enter the existing customer, orders, calendar, and financial workspace.
CONTENT: Product name Nodriza Atelier; private-access explanation; username and password fields; explicit sign-in action; setup and invalid-credential feedback. Do not claim unsupported account recovery or public registration.
CONSTRAINTS: Keep the incumbent warm atelier identity. Server-only verification, secure HTTP-only session cookie, no hardcoded password, no public registration. Preserve all existing app routes while protecting every page and API. Login must work on tablet and mobile without horizontal overflow.
FORM: seed:66a7f0dc011ad80c. Chosen structure: Pliego editorial, a two-column opening sheet: atelier purpose and module index on the left, admin sign-in on a warm-paper field on the right; stack into a single column on narrow screens. Composition reference: .impeccable/mocks/decision/dealt-editorial.html. Retain the existing brand and palette; no redesign.
UNRESOLVED: The deployment operator must provide AUTH_SECRET and ADMIN_PASSWORD_HASH in server environment configuration. There is one admin account and no registration flow.
