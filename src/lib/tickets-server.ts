import { Prisma } from '../generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { ApiError } from '@/lib/api';
import type { AuthContext } from '@/lib/workspace';
import type { Message, NewTicketInput, Priority, Status, Ticket } from '@/lib/types';
import { PRIORITY_TO_DB, STATUS_TO_DB, type TicketUpdate } from '@/lib/validation';

/** Every query in this file is scoped by ctx.org.id, which comes from the validated membership. */

const ticketArgs = {
  include: {
    customer: true,
    assignee: { include: { user: { select: { name: true } } } },
    messages: { orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] },
  },
} satisfies Prisma.TicketDefaultArgs;
type TicketRow = Prisma.TicketGetPayload<typeof ticketArgs>;

export function serializeTicket(t: TicketRow): Ticket {
  return {
    id: t.ticketNumber,
    subject: t.subject,
    status: t.status.toLowerCase() as Status,
    priority: t.priority.toLowerCase() as Priority,
    assigneeId: t.assigneeMembershipId,
    assignee: t.assignee?.user.name ?? null,
    slaDueAt: t.slaDueAt ? t.slaDueAt.getTime() : null,
    tags: t.tags,
    unread: t.unread,
    customer: {
      name: t.customer.name,
      email: t.customer.email,
      company: t.customer.company ?? 'Not provided',
      plan: t.customer.plan ?? 'Not set',
      since: t.customer.customerSince
        ? t.customer.customerSince.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
        : '—',
      previousTickets: t.customer.previousTickets,
    },
    messages: t.messages.map<Message>((m) => ({
      id: m.id,
      kind: m.kind.toLowerCase() as Message['kind'],
      author: m.authorName,
      at: m.createdAt.getTime(),
      body: m.body,
    })),
  };
}

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError ? e.code === 'P2002' : (e as { code?: string } | null)?.code === 'P2002';

export async function listTickets(ctx: AuthContext): Promise<Ticket[]> {
  const rows = await prisma.ticket.findMany({
    where: { organizationId: ctx.org.id },
    ...ticketArgs,
    orderBy: { updatedAt: 'desc' },
    take: 200,
  });
  return rows.map(serializeTicket);
}

async function findOwnedTicket(ctx: AuthContext, ticketNumber: string) {
  // A ticket in another workspace is reported as "not found", never as "forbidden".
  const t = await prisma.ticket.findFirst({
    where: { organizationId: ctx.org.id, ticketNumber },
    select: { id: true, status: true, priority: true, assigneeMembershipId: true, unread: true },
  });
  if (!t) throw new ApiError(404, 'Ticket not found.', 'not_found');
  return t;
}

const actorFields = (ctx: AuthContext) => ({
  authorName: ctx.user.name,
  authorEmail: ctx.user.email,
  authorUserId: ctx.user.id,
});

export async function createTicketRecord(ctx: AuthContext, input: NewTicketInput): Promise<Ticket> {
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const row = await prisma.$transaction(async (tx) => {
        const customer = await tx.customer.upsert({
          where: { organizationId_email: { organizationId: ctx.org.id, email: input.email } },
          update: {}, // never let a new ticket overwrite an existing customer's record
          create: { organizationId: ctx.org.id, name: input.name, email: input.email },
        });
        const numbers = await tx.ticket.findMany({ where: { organizationId: ctx.org.id }, select: { ticketNumber: true } });
        const max = numbers.reduce((m, n) => Math.max(m, Number(/^OP-(\d+)$/.exec(n.ticketNumber)?.[1] ?? 1000)), 1000);
        const ticketNumber = `OP-${max + 1}`;
        return tx.ticket.create({
          data: {
            ticketNumber,
            subject: input.subject,
            status: 'NEW',
            priority: 'NORMAL',
            organizationId: ctx.org.id,
            customerId: customer.id,
            slaDueAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
            tags: [],
            messages: { create: { kind: 'CUSTOMER', authorName: input.name, authorEmail: input.email, body: input.message } },
            auditEvents: {
              create: {
                organizationId: ctx.org.id,
                actorUserId: ctx.user.id,
                action: 'ticket.created',
                summary: `${ctx.user.name} created ${ticketNumber}`,
                metadata: { ticketNumber },
              },
            },
          },
          ...ticketArgs,
        });
      });
      return serializeTicket(row);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e; // two creates raced for the same number: retry with a fresh one
    }
  }
  throw new ApiError(409, 'Could not allocate a ticket number. Please try again.', 'conflict');
}

export async function updateTicketField(
  ctx: AuthContext, ticketNumber: string, upd: TicketUpdate,
): Promise<{ ticket: Ticket; changed: boolean }> {
  const current = await findOwnedTicket(ctx, ticketNumber);
  let data: Prisma.TicketUpdateInput = {};
  let eventBody: string | null = null;
  let action = '';
  let metadata: Prisma.InputJsonValue = {};

  if (upd.field === 'status') {
    const next = STATUS_TO_DB[upd.value];
    if (next !== current.status) {
      data = { status: next, resolvedAt: next === 'RESOLVED' ? new Date() : null };
      eventBody = `${ctx.user.name} changed status to ${upd.value}`;
      action = 'ticket.status_changed';
      metadata = { from: current.status, to: next };
    }
  } else if (upd.field === 'priority') {
    const next = PRIORITY_TO_DB[upd.value];
    if (next !== current.priority) {
      data = { priority: next };
      eventBody = `${ctx.user.name} set priority to ${upd.value}`;
      action = 'ticket.priority_changed';
      metadata = { from: current.priority, to: next };
    }
  } else if (upd.field === 'assignee') {
    let target: { id: string; name: string } | null = null;
    if (upd.value) {
      const m = await prisma.membership.findFirst({
        where: { id: upd.value, organizationId: ctx.org.id },
        select: { id: true, role: true, user: { select: { name: true } } },
      });
      if (!m) throw new ApiError(400, 'Assignee is not a member of this workspace.', 'invalid_assignee');
      if (m.role === 'VIEWER') throw new ApiError(400, 'Read-only members cannot be assigned tickets.', 'invalid_assignee');
      target = { id: m.id, name: m.user.name };
    }
    if ((target?.id ?? null) !== current.assigneeMembershipId) {
      data = { assignee: target ? { connect: { id: target.id } } : { disconnect: true } };
      eventBody = target ? `${ctx.user.name} assigned this to ${target.name}` : `${ctx.user.name} unassigned this ticket`;
      action = 'ticket.assignee_changed';
      metadata = { from: current.assigneeMembershipId, to: target?.id ?? null };
    }
  } else if (upd.field === 'unread') {
    if (!current.unread) return { ticket: await getTicket(ctx, ticketNumber), changed: false };
    const row = await prisma.ticket.update({ where: { id: current.id }, data: { unread: false }, ...ticketArgs });
    return { ticket: serializeTicket(row), changed: true };
  }

  if (!eventBody) return { ticket: await getTicket(ctx, ticketNumber), changed: false };

  const row = await prisma.ticket.update({
    where: { id: current.id },
    data: {
      ...data,
      messages: { create: { kind: 'EVENT', ...actorFields(ctx), body: eventBody } },
      auditEvents: { create: { organizationId: ctx.org.id, actorUserId: ctx.user.id, action, summary: eventBody, metadata } },
    },
    ...ticketArgs,
  });
  return { ticket: serializeTicket(row), changed: true };
}

export async function addTicketMessage(
  ctx: AuthContext, ticketNumber: string, mode: 'reply' | 'note', text: string,
): Promise<{ ticket: Ticket; promoted: boolean }> {
  const current = await findOwnedTicket(ctx, ticketNumber);
  const promoted = mode === 'reply' && current.status === 'NEW';
  const messages: Prisma.MessageCreateWithoutTicketInput[] = [
    { kind: mode === 'note' ? 'NOTE' : 'AGENT', authorName: ctx.user.name, authorEmail: ctx.user.email, authorUser: { connect: { id: ctx.user.id } }, body: text },
  ];
  if (promoted) {
    messages.push({ kind: 'EVENT', authorName: ctx.user.name, authorEmail: ctx.user.email, authorUser: { connect: { id: ctx.user.id } }, body: `${ctx.user.name} changed status to open` });
  }
  const row = await prisma.ticket.update({
    where: { id: current.id },
    data: {
      ...(promoted ? { status: 'OPEN' as const, resolvedAt: null } : {}),
      messages: { create: messages },
      auditEvents: {
        create: {
          organizationId: ctx.org.id,
          actorUserId: ctx.user.id,
          action: mode === 'note' ? 'ticket.note_added' : 'ticket.reply_sent',
          summary: `${ctx.user.name} ${mode === 'note' ? 'added an internal note to' : 'replied on'} ${ticketNumber}`,
          metadata: { promoted }, // message bodies are deliberately not copied into the audit log
        },
      },
    },
    ...ticketArgs,
  });
  return { ticket: serializeTicket(row), promoted };
}

async function getTicket(ctx: AuthContext, ticketNumber: string): Promise<Ticket> {
  const row = await prisma.ticket.findFirst({ where: { organizationId: ctx.org.id, ticketNumber }, ...ticketArgs });
  if (!row) throw new ApiError(404, 'Ticket not found.', 'not_found');
  return serializeTicket(row);
}
