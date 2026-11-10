\# 🚀 OpsPilot



\### Your Support Operations. One Unified Workspace.



<p align="center">

&#x20; A modern, multi-tenant customer support platform designed to streamline ticket management, organize customer conversations, and bring clarity to support operations.

</p>



<p align="center">

&#x20; <img src="https://img.shields.io/badge/Next.js-15-black?style=for-the-badge\&logo=next.js" alt="Next.js" />

&#x20; <img src="https://img.shields.io/badge/TypeScript-Strict-blue?style=for-the-badge\&logo=typescript" alt="TypeScript" />

&#x20; <img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge\&logo=postgresql" alt="PostgreSQL" />

&#x20; <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge\&logo=prisma" alt="Prisma" />

</p>



<p align="center">

&#x20; <a href="https://github.com/AbhinavAnand-10/opspilot">Repository</a> •

&#x20; <a href="#-features">Features</a> •

&#x20; <a href="#-getting-started">Getting Started</a> •

&#x20; <a href="#-roadmap">Roadmap</a>

</p>



\---



\## 💡 What is OpsPilot?



OpsPilot is a customer support workspace built to make support operations more structured, secure, and manageable.



Instead of scattered conversations and disconnected workflows, OpsPilot brings ticket management, customer interactions, workspace access, and activity tracking together in one unified interface.



\*\*Built with a focus on clean UI, secure architecture, and practical support workflows.\*\*



\---



\## ✨ Features



<table>

<tr>

<td width="50%">



\### 📥 Unified Inbox

A centralized interface to browse, search, filter, and manage customer support tickets.



</td>

<td width="50%">



\### 🎫 Ticket Management

Create tickets, manage conversations, and handle ticket status transitions.



</td>

</tr>

<tr>

<td width="50%">



\### 🏢 Multi-Tenant Architecture

Workspace-based organization with isolation between different organizations.



</td>

<td width="50%">



\### 🔐 Authentication \& Access Control

Server-side session verification, workspace membership, and role-based permissions.



</td>

</tr>

<tr>

<td width="50%">



\### 📋 Activity \& Audit Logs

Track important operations with activity records and actor attribution.



</td>

<td width="50%">



\### 🤖 AI Assistant Interface

An interactive scripted AI assistant prototype for demonstrating support workflows.



</td>

</tr>

</table>



\---



\## 🛠️ Tech Stack



| Category | Technology |

|:--|:--|

| Frontend | Next.js 15, React |

| Language | TypeScript |

| Backend | Next.js App Router, API Routes |

| Database | PostgreSQL (Neon) |

| ORM | Prisma |

| Authentication | Better Auth |

| Testing | Vitest |



\---



\## 🏗️ Architecture



OpsPilot follows a modular application structure, keeping UI components, business logic, API routes, and database operations organized separately.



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

│

└── package.json

```



\---



\## ⚡ Getting Started



Follow these steps to run OpsPilot locally.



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



Create a `.env` file in the project root and configure the database and authentication variables required by the application.



Use the Prisma and authentication configuration in the repository to identify the exact variable names and values.



> ⚠️ Never commit `.env` files, database credentials, or authentication secrets.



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



Open \*\*http://localhost:3000\*\* in your browser.



\---



\## 🧪 Testing



Run the logic tests:



```bash

npm run test:logic

```



Run the complete test suite:



```bash

npm test

```



> The complete test suite requires a separately configured test database. Never use your production database for test execution.



\---



\## 🔒 Security



Security and data isolation are important parts of OpsPilot's architecture.



\- Server-side session verification.

\- Workspace membership validation.

\- Role-based access checks.

\- Organization-level data isolation.

\- API input validation.

\- Origin protection.

\- Audit event attribution.

\- Protected ticket and workspace operations.



\---



\## 🗺️ Roadmap



The project is actively evolving. Here are some areas planned for future development:



\- \[ ] Live AI-powered response assistance.

\- \[ ] Teammate invitations and collaboration.

\- \[ ] Advanced analytics and reporting.

\- \[ ] Knowledge-base integration.

\- \[ ] Expanded ticket automation.

\- \[ ] Advanced workspace administration.



\---



\## 📌 Current Status



OpsPilot currently focuses on the core support inbox, authentication, multi-tenant workspace isolation, ticket workflows, and auditability.



\*\*Note:\*\* The AI assistant is currently a scripted prototype. Live AI model integration is not enabled yet.



\---



\## 👨‍💻 Author



\*\*Abhinav Anand\*\*



<p>

&#x20; <a href="https://github.com/AbhinavAnand-10">

&#x20;   <img src="https://img.shields.io/badge/GitHub-AbhinavAnand--10-181717?style=for-the-badge\&logo=github" alt="GitHub Profile" />

&#x20; </a>

</p>



\---



<p align="center">

&#x20; <b>OpsPilot</b>

&#x20; <br />

&#x20; Bringing structure and clarity to customer support operations. 🚀

</p>

