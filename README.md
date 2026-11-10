&#x20;<h1 align="center">🚀 OpsPilot</h1>



<h3 align="center">Your Support Operations. One Unified Workspace.</h3>



<p align="center">

&#x20; A modern customer support platform built to simplify ticket management, organize conversations, and streamline support operations.

</p>



<p align="center">

&#x20; <strong>Next.js</strong> · <strong>TypeScript</strong> · <strong>PostgreSQL</strong> · <strong>Prisma</strong> · <strong>Better Auth</strong>

</p>



\---



<h2>✨ About the Project</h2>



OpsPilot is a multi-tenant customer support workspace designed to bring customer conversations, ticket workflows, and team operations into one centralized platform.



It focuses on building a structured and secure support environment with organization-level data isolation, authentication, and activity tracking.



<h2>⚡ Key Features</h2>



| Feature | Description |

|:--|:--|

| 📥 Unified Inbox | Search, filter, browse, and manage support tickets. |

| 🎫 Ticket Management | Create tickets, manage conversations, and update ticket statuses. |

| 🏢 Multi-Tenant Workspaces | Keep organization data separated through workspace-level isolation. |

| 🔐 Authentication | Secure login, signup, session management, and logout. |

| 👥 Role-Based Access | Workspace membership and permission checks. |

| 📋 Audit Trails | Track important activities with actor attribution. |

| ⚙️ Workspace Settings | Manage account and workspace operations. |

| 🤖 AI Assistant | Scripted AI assistant prototype for demonstrating support workflows. |



<h2>🛠️ Technology Stack</h2>



\*\*Frontend:\*\* Next.js 15 · React · TypeScript



\*\*Backend:\*\* Next.js App Router · API Routes



\*\*Database:\*\* PostgreSQL · Neon



\*\*ORM:\*\* Prisma



\*\*Authentication:\*\* Better Auth



\*\*Testing:\*\* Vitest



<h2>🏗️ Project Structure</h2>



```text

opspilot/

│

├── prisma/

│   ├── migrations/

│   ├── schema.prisma

│   └── seed.ts

│

├── src/

│   ├── app/

│   │   ├── api/

│   │   ├── login/

│   │   ├── signup/

│   │   └── settings/

│   │

│   ├── components/

│   │   ├── auth/

│   │   ├── inbox/

│   │   ├── settings/

│   │   └── ui/

│   │

│   ├── hooks/

│   └── lib/

│

├── scripts/

├── tests/

└── package.json

```



<h2>🚀 Getting Started</h2>



\*\*Prerequisites\*\*



\- Node.js

\- npm

\- PostgreSQL database

\- Git



\*\*1. Clone the repository\*\*



```bash

git clone https://github.com/AbhinavAnand-10/opspilot.git

cd opspilot

```



\*\*2. Install dependencies\*\*



```bash

npm install

```



\*\*3. Configure environment variables\*\*



Create a `.env` file in the project root and configure the database and authentication variables required by the application.



Refer to the Prisma and authentication configuration for the exact variable names.



\*\*Never commit your `.env` file or expose credentials and authentication secrets.\*\*



\*\*4. Generate Prisma Client\*\*



```bash

npx prisma generate

```



\*\*5. Apply database migrations\*\*



```bash

npx prisma migrate deploy

```



\*\*6. Run the development server\*\*



```bash

npm run dev

```



Open http://localhost:3000 to access OpsPilot.



<h2>🧪 Testing</h2>



Run logic tests:



```bash

npm run test:logic

```



Run the complete test suite:



```bash

npm test

```



The complete test suite requires a separately configured test database. Never use the production database for test execution.



<h2>🔒 Security</h2>



\- Server-side session verification.

\- Workspace membership and role validation.

\- Organization-level data isolation.

\- API input validation.

\- Origin protection.

\- Audit event attribution.

\- Protected ticket and workspace operations.



<h2>🗺️ Future Roadmap</h2>



\- \[ ] Live AI-powered response assistance.

\- \[ ] Teammate invitations and collaboration.

\- \[ ] Advanced analytics and reporting.

\- \[ ] Knowledge-base integration.

\- \[ ] Expanded ticket automation.

\- \[ ] Advanced workspace administration.



<h2>📌 Current Status</h2>



The current version focuses on the core support inbox, authentication, workspace isolation, ticket workflows, and auditability.



The AI assistant is currently a scripted prototype. Live AI model integration is not enabled.



\---



<h2 align="center">👨‍💻 Built By</h2>



<h3 align="center">Abhinav Anand</h3>



<p align="center">

&#x20; <a href="https://github.com/AbhinavAnand-10">GitHub Profile</a>

</p>



<p align="center">

&#x20; <strong>OpsPilot</strong> — Bringing structure and clarity to customer support operations. 🚀

</p>

