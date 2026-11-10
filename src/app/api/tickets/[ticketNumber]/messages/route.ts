import { NextResponse } from 'next/server';
import { ApiError, errorResponse, readJson, requireContext } from '@/lib/api';
import { addTicketMessage } from '@/lib/tickets-server';
import { parseMessage } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ ticketNumber: string }> };

export async function POST(request: Request, context: Context) {
  try {
    const ctx = await requireContext(request, 'write');
    const { ticketNumber } = await context.params;
    const parsed = parseMessage(await readJson(request));
    if (!parsed.ok) throw new ApiError(400, parsed.error, 'invalid_input');
    const result = await addTicketMessage(ctx, ticketNumber, parsed.value.mode, parsed.value.text);
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
