import { NextResponse } from 'next/server';
import { errorResponse, readJson, requireContext, ApiError } from '@/lib/api';
import { createTicketRecord, listTickets } from '@/lib/tickets-server';
import { parseNewTicket } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const ctx = await requireContext(request, 'read');
    return NextResponse.json({ tickets: await listTickets(ctx) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (e) {
    return errorResponse(e);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireContext(request, 'write');
    const parsed = parseNewTicket(await readJson(request));
    if (!parsed.ok) throw new ApiError(400, parsed.error, 'invalid_input');
    const ticket = await createTicketRecord(ctx, parsed.value);
    return NextResponse.json({ ok: true, ticketNumber: ticket.id, ticket }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
