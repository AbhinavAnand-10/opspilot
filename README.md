<h1 align="center">🚀 OpsPilot</h1>



<h3 align="center">Your Support Operations. One Unified Workspace.</h3>



<p align="center">A modern customer support platform built to simplify ticket management, organize conversations, and streamline support operations.</p>



<p align="center">

&#x20; <strong>Next.js 15</strong> \&nbsp; • \&nbsp;

&#x20; <strong>React</strong> \&nbsp; • \&nbsp;

&#x20; <strong>TypeScript</strong> \&nbsp; • \&nbsp;

&#x20; <strong>PostgreSQL</strong> \&nbsp; • \&nbsp;

&#x20; <strong>Prisma</strong>

</p>



<hr />



<h2>💡 About OpsPilot</h2>



<p>OpsPilot is a multi-tenant customer support workspace designed to bring customer conversations, ticket workflows, and team operations into one centralized platform.</p>



<p>It focuses on building a structured and secure support environment with organization-level data isolation, authentication, and activity tracking.</p>



<h2>⚡ Key Features</h2>



<table>

&#x20; <tr>

&#x20;   <th align="left">Feature</th>

&#x20;   <th align="left">Description</th>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>📥 <strong>Unified Inbox</strong></td>

&#x20;   <td>Search, filter, browse, and manage support tickets from one interface.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>🎫 <strong>Ticket Management</strong></td>

&#x20;   <td>Create tickets, manage conversations, and update ticket statuses.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>🏢 <strong>Multi-Tenant Workspaces</strong></td>

&#x20;   <td>Organization-level data isolation through workspace-based architecture.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>🔐 <strong>Authentication</strong></td>

&#x20;   <td>Secure signup, login, session management, and logout.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>👥 <strong>Role-Based Access</strong></td>

&#x20;   <td>Workspace membership and permission validation.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>📋 <strong>Audit Trails</strong></td>

&#x20;   <td>Track important activities with actor attribution.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>⚙️ <strong>Workspace Settings</strong></td>

&#x20;   <td>Manage account and workspace operations.</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>🤖 <strong>AI Assistant</strong></td>

&#x20;   <td>Scripted AI assistant prototype for demonstrating support workflows.</td>

&#x20; </tr>

</table>



<h2>🛠️ Technology Stack</h2>



<table>

&#x20; <tr>

&#x20;   <th align="left">Category</th>

&#x20;   <th align="left">Technologies</th>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>Frontend</td>

&#x20;   <td>Next.js 15, React, TypeScript</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>Backend</td>

&#x20;   <td>Next.js App Router, API Routes</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>Database</td>

&#x20;   <td>PostgreSQL, Neon</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>ORM</td>

&#x20;   <td>Prisma</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>Authentication</td>

&#x20;   <td>Better Auth</td>

&#x20; </tr>

&#x20; <tr>

&#x20;   <td>Testing</td>

&#x20;   <td>Vitest</td>

&#x20; </tr>

</table>



<h2>🏗️ Project Structure</h2>



<pre>

opspilot/

├── prisma/

│   ├── migrations/

│   ├── schema.prisma

│   └── seed.ts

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

├── scripts/

├── tests/

└── package.json

</pre>



<h2>🚀 Getting Started</h2>



<p>Follow these steps to set up OpsPilot locally.</p>



<h3>Prerequisites</h3>



<ul>

&#x20; <li>Node.js</li>

&#x20; <li>npm</li>

&#x20; <li>PostgreSQL database</li>

&#x20; <li>Git</li>

</ul>



<h3>1. Clone the repository</h3>



<pre><code>git clone https://github.com/AbhinavAnand-10/opspilot.git

cd opspilot</code></pre>



<h3>2. Install dependencies</h3>



<pre><code>npm install</code></pre>



<h3>3. Configure environment variables</h3>



<p>Create a <code>.env</code> file in the project root and configure the database and authentication variables required by the application.</p>



<p>Refer to the Prisma and authentication configuration for the exact variable names.</p>



<p>⚠️ <strong>Never commit your .env file or expose database credentials and authentication secrets.</strong></p>



<h3>4. Generate Prisma Client</h3>



<pre><code>npx prisma generate</code></pre>



<h3>5. Apply database migrations</h3>



<pre><code>npx prisma migrate deploy</code></pre>



<h3>6. Start the development server</h3>



<pre><code>npm run dev</code></pre>



<p>Open <a href="http://localhost:3000">http://localhost:3000</a> in your browser.</p>



<h2>🧪 Testing</h2>



<p><strong>Run logic tests:</strong></p>



<pre><code>npm run test:logic</code></pre>



<p><strong>Run the complete test suite:</strong></p>



<pre><code>npm test</code></pre>



<p>Note: The complete test suite requires a separately configured test database. Never use the production database for test execution.</p>



<h2>🔒 Security</h2>



<ul>

&#x20; <li>Server-side session verification.</li>

&#x20; <li>Workspace membership and role validation.</li>

&#x20; <li>Organization-level data isolation.</li>

&#x20; <li>API input validation.</li>

&#x20; <li>Origin protection.</li>

&#x20; <li>Audit event attribution.</li>

&#x20; <li>Protected ticket and workspace operations.</li>

</ul>



<h2>🗺️ Roadmap</h2>



<ul>

&#x20; <li>🔲 Live AI-powered response assistance.</li>

&#x20; <li>🔲 Teammate invitations and collaboration.</li>

&#x20; <li>🔲 Advanced analytics and reporting.</li>

&#x20; <li>🔲 Knowledge-base integration.</li>

&#x20; <li>🔲 Expanded ticket automation.</li>

&#x20; <li>🔲 Advanced workspace administration.</li>

</ul>



<h2>📌 Current Status</h2>



<p>The current version focuses on the core support inbox, authentication, workspace isolation, ticket workflows, and auditability.</p>



<p><strong>AI Assistant:</strong> Currently a scripted prototype. Live AI model integration is not enabled.</p>



<hr />



<h2 align="center">👨‍💻 Built By</h2>



<h3 align="center">Abhinav Anand</h3>



<p align="center">

&#x20; <a href="https://github.com/AbhinavAnand-10">GitHub Profile</a>

</p>



<p align="center"><strong>OpsPilot</strong></p>

<p align="center">Bringing structure and clarity to customer support operations. 🚀</p>

