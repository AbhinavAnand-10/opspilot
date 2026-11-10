# OpsPilot: security, auth and UI pass

No database schema change. `prisma/schema.prisma`, `prisma.config.ts` and both existing migrations are untouched,
so there is **no migration SQL to run** and nothing to reset.

## What was wrong (highest priority first)
1. Every ticket API route was open to the internet and hardcoded the `opspilot-demo` workspace.
2. Every write was attributed to a hardcoded "Maya Chen". The client chose the assignee by display name.
3. `/` rendered the inbox with no session check. `/api/db-check` was public and returned row counts.
4. Signing up created a user with no workspace and no membership (the app had no concept of "my workspace").
5. Messages were not validated (JSON errors became 500s), nothing was audited for replies or notes, and
   concurrent ticket creation could fail on the unique ticket number.

## What changed
- **Server-side auth on every route**: session validated against the database, workspace resolved from the caller's
  own memberships, role enforced (VIEWER is read-only, only OWNER/ADMIN can load sample data). A ticket in another
  workspace is reported as 404. Client-supplied user, actor or organization ids are never used.
- **Onboarding**: first visit after signup creates "<Name>'s workspace" with the user as OWNER (transaction + advisory
  lock, safe under concurrency). Signup never grants access to any existing workspace, including `opspilot-demo`.
- **Demo experience**: owners/admins can "Load sample data" into their OWN empty workspace (Settings or the empty
  state). To look at the existing seeded demo workspace with your account, run the operator script below.
- **Audit and attribution**: status, priority, assignee, reply, note and create all write an AuditEvent and an activity
  message with the authenticated user. Message bodies are not copied into the audit log.
- **Validation and errors**: enums, lengths, JSON, content type, body size (64 KB), same-origin check on writes,
  generic 500s that never leak internals, ticket-number retry on collisions, no-op changes ignored.
- **Auth pages**: redesigned, show/hide password, client validation, friendly server errors (wrong password,
  duplicate email, rate limit), loading states, open-redirect-safe `next`, expired-session notice, redirect away when
  already signed in. Existing Better Auth handler and client are reused. Sign-out and account/workspace menu added.
- **Inbox**: no more prototype controls or hardcoded names. Real members in the assignee list, "Assigned to me" uses
  your membership, saving states, error toasts that keep typed text, no double-send, session expiry redirect.
- **Settings page**: account, workspace, members, sample data, sign out.

## Files
New (22): scripts/grant-membership.ts, src/app/api/health/route.ts, src/app/api/workspace/sample-data/route.ts,
src/app/api/workspace/switch/route.ts, src/app/error.tsx, src/app/settings/page.tsx,
src/components/settings/SettingsActions.tsx, src/components/shell/UserMenu.tsx, src/lib/api-client.ts, src/lib/api.ts,
src/lib/demo-data.ts, src/lib/roles.ts, src/lib/safe-redirect.ts, src/lib/session.ts, src/lib/tickets-server.ts,
src/lib/validation.ts, src/lib/workspace.ts, tests/api.test.ts, tests/helpers/db.ts, tests/helpers/env.ts,
tests/helpers/http.ts, tests/logic.test.ts

Modified (25): package.json, src/app/api/tickets/route.ts, src/app/api/tickets/[ticketNumber]/route.ts,
src/app/api/tickets/[ticketNumber]/messages/route.ts, src/app/globals.css, src/app/layout.tsx, src/app/login/page.tsx,
src/app/page.tsx, src/app/signup/page.tsx, src/components/auth/AuthForm.tsx, src/components/inbox/AIPanel.tsx,
src/components/inbox/Composer.tsx, src/components/inbox/InboxApp.tsx, src/components/inbox/InboxList.tsx,
src/components/inbox/NewTicketDialog.tsx, src/components/inbox/Sidebar.tsx, src/components/inbox/TicketDetail.tsx,
src/components/ui/Icon.tsx, src/components/ui/primitives.tsx, src/lib/auth.ts, src/lib/constants.ts, src/lib/format.ts,
src/lib/mock-data.ts, src/lib/ticket-logic.ts, src/lib/types.ts

Deleted (1): src/app/api/db-check/route.ts (public, leaked counts; replaced by /api/health which returns only ok)

package.json: adds devDependencies `@prisma/adapter-pg`, `pg`, `@types/pg` (tests only) and scripts `test`,
`test:logic`, `grant-membership`. Your package-lock.json was not changed; `npm install` will update it.

## Environment variables (names only)
Existing: DATABASE_URL, DIRECT_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL.
Optional new: TRUSTED_ORIGINS (comma-separated extra origins allowed to call the auth API).
Tests only: TEST_DATABASE_URL.

## Windows CMD commands
    cd path\to\your\project
    npm install
    npx prisma validate
    npm run typecheck
    npm run build
    npm run dev

`prisma generate` is not required (schema unchanged), but is harmless: `npx prisma generate`.

See your existing seeded demo workspace with your own account (sign up first, then):

    npm run grant-membership -- you@example.com opspilot-demo ADMIN

then open the account menu and switch workspace.

Run the automated tests against a THROWAWAY Postgres database whose name contains "test" (for example a separate
Neon database or branch). The suite DROPS and recreates the public schema of that database, and refuses to run if the
name lacks "test" or if it equals DATABASE_URL or DIRECT_URL:

    set "TEST_DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/opspilot_test"
    npm test

## Manual browser checklist
1. Signed out: open `/` -> redirected to `/login`. Open `/settings` -> login, then back to settings after signing in.
2. `/login?next=https://evil.example` -> after sign-in you land on `/`, not the other site.
3. Sign up with a new email -> land in the inbox with "<Name>'s workspace" and an empty state. Try a duplicate email and a 5-character password.
4. Sign in with a wrong password (friendly error), then the right one. Toggle the eye icon.
5. Sign out from the account menu -> back at login; the browser Back button does not show tickets.
6. Load sample data (empty state or Settings). Refresh: tickets are still there, once each.
7. Change status/priority/assignee. Refresh: changes persist. Check the "left this view" message when a ticket leaves a filter.
8. Send a reply and an internal note. Notes show the amber dashed style. Refresh: no duplicates.
9. Turn off your network, send a reply: an error toast appears and your text stays in the box. Turn it on and resend.
10. New ticket: submit empty (inline errors), then valid. It appears, is selected, and survives refresh.
11. Delete the session cookie in dev tools, then change a status -> redirected to login with the "session expired" notice.
12. Second account: sign up in a private window. It must not see your tickets. Visiting your ticket numbers via the API returns 404.
13. Narrow the window below 820px: list -> detail with Back, the account menu in the list header, New ticket button.
14. Keyboard only: Tab through the login form and inbox, focus ring always visible; `j k / r n e i c` shortcuts work.
15. Toggle your OS dark mode and "reduce motion" and confirm both behave.
