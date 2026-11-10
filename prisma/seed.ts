
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing");

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: url }),
});

const people: {
  key: "maya" | "dev" | "lena";
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "ADMIN" | "AGENT";
}[] = [
  {
    key: "maya",
    id: "seed-user-maya",
    name: "Maya Chen",
    email: "maya@opspilot.example",
    role: "OWNER",
  },
  {
    key: "dev",
    id: "seed-user-dev",
    name: "Dev Patel",
    email: "dev@opspilot.example",
    role: "ADMIN",
  },
  {
    key: "lena",
    id: "seed-user-lena",
    name: "Lena Fischer",
    email: "lena@opspilot.example",
    role: "AGENT",
  },
];
type PersonKey = "maya" | "dev" | "lena";
type Kind = "CUSTOMER" | "AGENT" | "NOTE";
type SeedMessage = {
  kind: Kind;
  authorName: string;
  authorKey?: PersonKey;
  body: string;
  ago: number;
};
type SeedTicket = {
  number: string;
  subject: string;
  status: "NEW" | "OPEN" | "PENDING" | "RESOLVED";
  priority: "URGENT" | "HIGH" | "NORMAL" | "LOW";
  assignee: PersonKey | null;
  slaMinutes: number;
  tags: string[];
  customer: {
    name: string;
    email: string;
    company: string;
    plan: string;
    since: string;
    previous: number;
  };
  messages: SeedMessage[];
};

const sample: SeedTicket[] = [
  {
    number: "OP-1042",
    subject: "Duplicate charge on the March invoice",
    status: "NEW", priority: "URGENT", assignee: "maya",
    slaMinutes: 25, tags: ["billing"],
    customer: {
      name: "Ines Moreau", email: "ines@harborpine.example",
      company: "Harbor & Pine Coffee", plan: "Business",
      since: "2024-02-01", previous: 3,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Ines Moreau", ago: 190, body: "We were billed twice for March: two charges of $240 on the 3rd. Can you check the duplicate charge?" },
      { kind: "CUSTOMER", authorName: "Ines Moreau", ago: 42, body: "Following up. The second charge is still showing on our card statement." },
    ],
  },
  {
    number: "OP-1041",
    subject: "Seat limit error when inviting teammates",
    status: "OPEN", priority: "HIGH", assignee: "dev",
    slaMinutes: 130, tags: ["accounts"],
    customer: {
      name: "Tomas Rey", email: "tomas@brightloom.example",
      company: "Brightloom Studio", plan: "Growth",
      since: "2024-08-01", previous: 1,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Tomas Rey", ago: 75, body: "Invites fail with 'Seat limit reached'. We have 10 seats and only 9 people on the team." },
      { kind: "NOTE", authorName: "Dev Patel", authorKey: "dev", ago: 30, body: "A deactivated user may still hold a seat. This needs verification." },
    ],
  },
  {
    number: "OP-1040",
    subject: "Webhook deliveries failing since yesterday",
    status: "OPEN", priority: "URGENT", assignee: "lena",
    slaMinutes: -40, tags: ["developers", "incident"],
    customer: {
      name: "Aisha Bello", email: "aisha@larkspur.example",
      company: "Larkspur Freight", plan: "Scale",
      since: "2023-11-01", previous: 6,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Aisha Bello", ago: 360, body: "Our endpoint stopped receiving ticket.updated events yesterday. The endpoint returns 200 in our tests." },
    ],
  },
  {
    number: "OP-1039",
    subject: "How do I export conversation history?",
    status: "PENDING", priority: "LOW", assignee: "maya",
    slaMinutes: 1200, tags: ["data"],
    customer: {
      name: "Owen Park", email: "owen@kestrel.example",
      company: "Kestrel Labs", plan: "Starter",
      since: "2025-05-01", previous: 0,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Owen Park", ago: 1500, body: "Is there a way to export all conversations to CSV?" },
      { kind: "AGENT", authorName: "Maya Chen", authorKey: "maya", ago: 1380, body: "Yes, you can find the export option under Settings > Data. Which date range do you need?" },
    ],
  },
  {
    number: "OP-1038",
    subject: "SSO sign-in loops back to the login page",
    status: "NEW", priority: "HIGH", assignee: null,
    slaMinutes: 180, tags: ["security"],
    customer: {
      name: "Rhea Kapoor", email: "rhea@cobaltdental.example",
      company: "Cobalt Dental Group", plan: "Enterprise",
      since: "2023-01-01", previous: 9,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Rhea Kapoor", ago: 55, body: "After the identity provider approves login, we return to the sign-in screen. It began after a SAML certificate rotation." },
    ],
  },
  {
    number: "OP-1037",
    subject: "Saved replies with variables",
    status: "NEW", priority: "LOW", assignee: null,
    slaMinutes: 1500, tags: ["feedback"],
    customer: {
      name: "Jonah Lee", email: "jonah@wren.example",
      company: "Wren & Co", plan: "Growth",
      since: "2025-03-01", previous: 2,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Jonah Lee", ago: 2000, body: "Could saved replies support variables like {{customer.first_name}}? We reuse templates dozens of times daily." },
    ],
  },
  {
    number: "OP-1036",
    subject: "Password reset email never arrives",
    status: "RESOLVED", priority: "NORMAL", assignee: "dev",
    slaMinutes: -600, tags: ["accounts"],
    customer: {
      name: "Marta Silva", email: "marta@tideline.example",
      company: "Tideline Books", plan: "Starter",
      since: "2025-06-01", previous: 1,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Marta Silva", ago: 2900, body: "I requested a password reset but the email never arrived." },
      { kind: "AGENT", authorName: "Dev Patel", authorKey: "dev", ago: 2800, body: "Please check your spam folder and allow-list our sender if necessary." },
      { kind: "CUSTOMER", authorName: "Marta Silva", ago: 2700, body: "Got it, thank you!" },
    ],
  },
  {
    number: "OP-1035",
    subject: "Change billing email address",
    status: "RESOLVED", priority: "NORMAL", assignee: "maya",
    slaMinutes: -900, tags: ["billing"],
    customer: {
      name: "Grace Obi", email: "grace@fernhill.example",
      company: "Fernhill Clinic", plan: "Business",
      since: "2024-10-01", previous: 4,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Grace Obi", ago: 3100, body: "Please send future invoices to accounts@fernhill.example." },
      { kind: "AGENT", authorName: "Maya Chen", authorKey: "maya", ago: 3050, body: "Thanks. The request has been recorded for the billing team to verify." },
    ],
  },
  {
    number: "OP-1034",
    subject: "Attachment upload stuck at 99%",
    status: "PENDING", priority: "NORMAL", assignee: "lena",
    slaMinutes: 360, tags: ["bug"],
    customer: {
      name: "Sam Whitaker", email: "sam@quillrobotics.example",
      company: "Quill Robotics", plan: "Scale",
      since: "2023-12-01", previous: 5,
    },
    messages: [
      { kind: "CUSTOMER", authorName: "Sam Whitaker", ago: 700, body: "Uploading a 40 MB PDF hangs at 99% every time." },
      { kind: "AGENT", authorName: "Lena Fischer", authorKey: "lena", ago: 650, body: "Could you try another browser or a smaller file and let us know what happens?" },
    ],
  },
];

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: "opspilot-demo" },
    update: { name: "OpsPilot Demo Workspace" },
    create: {
      id: "seed-org-opspilot",
      name: "OpsPilot Demo Workspace",
      slug: "opspilot-demo",
    },
  });

  const memberIds: Record<PersonKey, string> = {} as Record<PersonKey, string>;
  const userIds: Record<PersonKey, string> = {} as Record<PersonKey, string>;

  for (const person of people) {
    const user = await prisma.user.upsert({
      where: { email: person.email },
      update: { name: person.name },
      create: {
        id: person.id,
        name: person.name,
        email: person.email,
      },
    });

    userIds[person.key] = user.id;

    const member = await prisma.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId: org.id,
          userId: user.id,
        },
      },
      update: { role: person.role },
      create: {
        id: `seed-member-${person.key}`,
        organizationId: org.id,
        userId: user.id,
        role: person.role,
      },
    });

    memberIds[person.key] = member.id;
  }

  for (const t of sample) {
    const customer = await prisma.customer.upsert({
      where: {
        organizationId_email: {
          organizationId: org.id,
          email: t.customer.email,
        },
      },
      update: {
        name: t.customer.name,
        company: t.customer.company,
        plan: t.customer.plan,
      },
      create: {
        id: `seed-customer-${t.number}`,
        organizationId: org.id,
        name: t.customer.name,
        email: t.customer.email,
        company: t.customer.company,
        plan: t.customer.plan,
        customerSince: new Date(t.customer.since),
        previousTickets: t.customer.previous,
      },
    });

    const slaDueAt = new Date(Date.now() + t.slaMinutes * 60_000);

    const ticket = await prisma.ticket.upsert({
      where: {
        organizationId_ticketNumber: {
          organizationId: org.id,
          ticketNumber: t.number,
        },
      },
      update: {
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        customerId: customer.id,
        assigneeMembershipId: t.assignee ? memberIds[t.assignee] : null,
        slaDueAt,
        tags: t.tags,
        unread: t.status !== "RESOLVED",
      },
      create: {
        id: `seed-ticket-${t.number}`,
        ticketNumber: t.number,
        subject: t.subject,
        status: t.status,
        priority: t.priority,
        organizationId: org.id,
        customerId: customer.id,
        assigneeMembershipId: t.assignee ? memberIds[t.assignee] : null,
        slaDueAt,
        tags: t.tags,
        unread: t.status !== "RESOLVED",
      },
    });

    for (const [i, m] of t.messages.entries()) {
      const id = `seed-msg-${t.number}-${i + 1}`;
      const authorUserId = m.authorKey ? userIds[m.authorKey] : null;
      const authorEmail = m.authorKey
        ? people.find(p => p.key === m.authorKey)!.email
        : t.customer.email;

      const messageData = {
        ticketId: ticket.id,
        kind: m.kind,
        authorUserId,
        authorName: m.authorName,
        authorEmail,
        body: m.body,
        createdAt: new Date(Date.now() - m.ago * 60_000),
      };

      await prisma.message.upsert({
        where: { id },
        update: messageData,
        create: { id, ...messageData },
      });
    }
  }

  console.log("OpsPilot demo seed completed.");
  console.log({ organization: org.slug, tickets: sample.length });
}

main()
  .catch(error => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
