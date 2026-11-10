import { prisma } from '@/lib/prisma';
import { ApiError } from '@/lib/api';
import type { AuthContext } from '@/lib/workspace';

const MIN = 60_000;

/** [kind, who, minutes ago, body]. who: 'customer' | 'me' */
type Msg = ['CUSTOMER' | 'AGENT' | 'NOTE', 'customer' | 'me', number, string];
interface Sample {
  subject: string; status: 'NEW' | 'OPEN' | 'PENDING' | 'RESOLVED'; priority: 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW';
  mine: boolean; slaMin: number; tags: string[];
  customer: [name: string, email: string, company: string, plan: string, since: string, previous: number];
  messages: Msg[];
}

const SAMPLE: Sample[] = [
  { subject: 'Duplicate charge on the March invoice', status: 'NEW', priority: 'URGENT', mine: true, slaMin: 25, tags: ['billing'], customer: ['Ines Moreau', 'ines@harborpine.example', 'Harbor & Pine Coffee', 'Business', '2024-02-01', 3], messages: [['CUSTOMER', 'customer', 190, 'We were billed twice for March: two charges of $240 on the 3rd. Can you check the duplicate charge?'], ['CUSTOMER', 'customer', 42, 'Following up. The second charge is still showing on our card statement.']] },
  { subject: 'Seat limit error when inviting teammates', status: 'OPEN', priority: 'HIGH', mine: false, slaMin: 130, tags: ['accounts'], customer: ['Tomas Rey', 'tomas@brightloom.example', 'Brightloom Studio', 'Growth', '2024-08-01', 1], messages: [['CUSTOMER', 'customer', 75, "Invites fail with 'Seat limit reached'. We have 10 seats and only 9 people on the team."], ['NOTE', 'me', 30, 'A deactivated user may still hold a seat. This needs verification.']] },
  { subject: 'Webhook deliveries failing since yesterday', status: 'OPEN', priority: 'URGENT', mine: true, slaMin: -40, tags: ['developers', 'incident'], customer: ['Aisha Bello', 'aisha@larkspur.example', 'Larkspur Freight', 'Scale', '2023-11-01', 6], messages: [['CUSTOMER', 'customer', 360, 'Our endpoint stopped receiving ticket.updated events yesterday. The endpoint returns 200 in our tests.']] },
  { subject: 'How do I export conversation history?', status: 'PENDING', priority: 'LOW', mine: true, slaMin: 1200, tags: ['data'], customer: ['Owen Park', 'owen@kestrel.example', 'Kestrel Labs', 'Starter', '2025-05-01', 0], messages: [['CUSTOMER', 'customer', 1500, 'Is there a way to export all conversations to CSV?'], ['AGENT', 'me', 1380, 'Hi Owen, you can find exports under Settings > Data. Which date range do you need?']] },
  { subject: 'SSO sign-in loops back to the login page', status: 'NEW', priority: 'HIGH', mine: false, slaMin: 180, tags: ['security'], customer: ['Rhea Kapoor', 'rhea@cobaltdental.example', 'Cobalt Dental Group', 'Enterprise', '2023-01-01', 9], messages: [['CUSTOMER', 'customer', 55, 'After the identity provider approves the login, we land on the sign-in screen again. It started after we rotated our SAML certificate this morning.']] },
  { subject: 'Saved replies with variables', status: 'NEW', priority: 'LOW', mine: false, slaMin: 1500, tags: ['feedback'], customer: ['Jonah Lee', 'jonah@wren.example', 'Wren & Co', 'Growth', '2025-03-01', 2], messages: [['CUSTOMER', 'customer', 2000, 'Feature request: could saved replies support variables like {{customer.first_name}}? We paste the same templates dozens of times a day.']] },
  { subject: 'Password reset email never arrives', status: 'RESOLVED', priority: 'NORMAL', mine: true, slaMin: -600, tags: ['accounts'], customer: ['Marta Silva', 'marta@tideline.example', 'Tideline Books', 'Starter', '2025-06-01', 1], messages: [['CUSTOMER', 'customer', 2900, 'I request a reset but nothing arrives.'], ['AGENT', 'me', 2800, 'Thanks Marta. It may be landing in your spam folder. Please check there and let me know.'], ['CUSTOMER', 'customer', 2700, 'Found it, thank you!']] },
  { subject: 'Attachment upload stuck at 99%', status: 'PENDING', priority: 'NORMAL', mine: false, slaMin: 360, tags: ['bug'], customer: ['Sam Whitaker', 'sam@quillrobotics.example', 'Quill Robotics', 'Scale', '2023-12-01', 5], messages: [['CUSTOMER', 'customer', 700, 'Uploading a 40 MB PDF hangs at 99% every time.'], ['AGENT', 'me', 650, 'Thanks Sam. Could you try a smaller file or another browser and tell me what happens?']] },
];

/** Loads sample tickets into the caller's own workspace. Only allowed when the workspace has no tickets. */
export async function loadSampleData(ctx: AuthContext): Promise<number> {
  const now = Date.now();
  await prisma.$transaction(async (tx) => {
    if ((await tx.ticket.count({ where: { organizationId: ctx.org.id } })) > 0) {
      throw new ApiError(409, 'This workspace already has tickets.', 'not_empty');
    }
    let n = 1000;
    for (const s of SAMPLE) {
      const [name, email, company, plan, since, previous] = s.customer;
      const customer = await tx.customer.upsert({
        where: { organizationId_email: { organizationId: ctx.org.id, email } },
        update: {},
        create: { organizationId: ctx.org.id, name, email, company, plan, customerSince: new Date(since), previousTickets: previous },
      });
      n += 1;
      await tx.ticket.create({
        data: {
          ticketNumber: `OP-${n}`, subject: s.subject, status: s.status, priority: s.priority,
          organizationId: ctx.org.id, customerId: customer.id,
          assigneeMembershipId: s.mine ? ctx.membership.id : null,
          slaDueAt: new Date(now + s.slaMin * MIN), tags: s.tags,
          unread: s.status !== 'RESOLVED' && s.messages[s.messages.length - 1][0] === 'CUSTOMER',
          resolvedAt: s.status === 'RESOLVED' ? new Date(now - 60 * MIN) : null,
          messages: {
            create: s.messages.map(([kind, who, ago, body]) => ({
              kind, body, createdAt: new Date(now - ago * MIN),
              ...(who === 'me'
                ? { authorName: ctx.user.name, authorEmail: ctx.user.email, authorUser: { connect: { id: ctx.user.id } } }
                : { authorName: name, authorEmail: email }),
            })),
          },
        },
      });
    }
    await tx.auditEvent.create({
      data: { organizationId: ctx.org.id, actorUserId: ctx.user.id, action: 'workspace.sample_data_loaded', summary: `${ctx.user.name} loaded sample data`, metadata: { tickets: SAMPLE.length } },
    });
  }, { timeout: 30000, maxWait: 10000 });
  return SAMPLE.length;
}
