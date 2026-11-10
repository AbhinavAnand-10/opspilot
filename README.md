\# OpsPilot



\*\*A modern customer support workspace built for organized, secure, and efficient ticket management.\*\*



OpsPilot is a multi-tenant customer support inbox designed to help teams manage customer conversations, organize tickets, and maintain visibility across support operations. It combines a clean inbox experience with workspace-based access control, ticket workflows, and activity auditing.



\## Overview



Customer support teams need more than a shared inbox. They need a structured environment where conversations are organized, access is controlled, and important actions remain traceable.



OpsPilot brings these capabilities together in a single workspace.



\## Features



\- \*\*Unified Support Inbox\*\* — Browse, search, filter, and manage support tickets from one interface.

\- \*\*Ticket Management\*\* — Create tickets, view conversations, update ticket statuses, and manage support workflows.

\- \*\*Multi-Tenant Workspaces\*\* — Separate organizations and their data with workspace-level isolation.

\- \*\*Role-Based Access Control\*\* — Workspace membership and role-based permissions.

\- \*\*Authentication\*\* — Secure sign-up, login, session handling, and logout.

\- \*\*Audit Trails\*\* — Track important workspace and ticket activities with actor attribution.

\- \*\*Workspace Management\*\* — Manage account and workspace-related settings.

\- \*\*AI Assistant Interface\*\* — An interactive scripted AI-assistant prototype for demonstrating support workflows. Live AI model integration is not currently enabled.

\- \*\*Responsive Interface\*\* — A modern interface designed for a streamlined support experience.



\## Tech Stack



| Layer          | Technology                     |

| -------------- | ------------------------------ |

| Frontend       | Next.js 15, React, TypeScript  |

| Styling        | CSS                            |

| Backend        | Next.js App Router, API Routes |

| Database       | PostgreSQL (Neon)              |

| ORM            | Prisma                         |

| Authentication | Better Auth                    |

| Testing        | Vitest                         |



\## Project Structure



```text

opspilot/

├── prisma/

│   ├── migrations/

│   ├── schema.prisma

│   └── seed.ts

├── scripts/

├── src/

│   ├── app/

│   │   ├── api/

│   │   ├── login/

│   │   ├── signup/

│   │   └── settings/

│   ├── components/

│   │   ├── auth/

│   │   ├── inbox/

│   │   ├── settings/

│   │   └── ui/

│   ├── hooks/

│   └── lib/

└── tests/

```



\## Getting Started



\### Prerequisites



\- Node.js

\- npm

\- PostgreSQL database

\- Git



\### 1. Clone the repository



```bash

git clone https://github.com/AbhinavAnand-10/opspilot.git

cd opspilot

```



\### 2. Install dependencies



```bash

npm install

```



\### 3. Configure environment variables



Create a local `.env` file in the project root and configure the database and authentication environment variables required by the application.



Use the project's Prisma and authentication configuration as the source of truth for the required variable names.



\*\*Never commit your `.env` file or expose database credentials and authentication secrets.\*\*



\### 4. Generate Prisma Client



```bash

npx prisma generate

```



\### 5. Apply database migrations



```bash

npx prisma migrate deploy

```



\### 6. Start the development server



```bash

npm run dev

```



Open \[http://localhost:3000](http://localhost:3000) in your browser.



\## Testing



Run the logic tests:



```bash

npm run test:logic

```



Run the complete test suite:



```bash

npm test

```



The complete test suite requires a separately configured test database. Do not point test execution at your production database.



\## Security \& Architecture



OpsPilot includes application-level safeguards designed for multi-tenant support workflows:



\- Server-side session verification.

\- Workspace membership and role checks.

\- Organization-level data isolation.

\- Validated API inputs.

\- Origin protection.

\- Audit activity attribution.

\- Protected ticket and workspace operations.



\## Current Scope



OpsPilot is an evolving project. The current version focuses on the core support inbox, authentication, workspace isolation, ticket workflows, and auditability.



The AI assistant is currently a scripted prototype rather than a live AI integration. Features such as teammate invitations and expanded ticket pagination are potential areas for future development.



\## Roadmap



\- \[ ] Live AI-powered response assistance.

\- \[ ] Teammate invitations and collaboration.

\- \[ ] Advanced analytics and reporting.

\- \[ ] Knowledge-base integration.

\- \[ ] Expanded ticket automation.

\- \[ ] More advanced workspace administration.



\## Author



\*\*Abhinav Anand\*\*



GitHub: \[@AbhinavAnand-10](https://github.com/AbhinavAnand-10)



\---



\*OpsPilot — Bringing structure and clarity to customer support operations.\*



