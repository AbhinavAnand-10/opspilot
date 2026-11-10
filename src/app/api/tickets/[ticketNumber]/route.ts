import { NextResponse } from 'next/server';
import { ApiError, errorResponse, readJson, requireContext } from '@/lib/api';
import { updateTicketField } from '@/lib/tickets-server';
import { parseTicketUpdate } from '@/lib/validation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ ticketNumber: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const ctx = await requireContext(request, 'write');
    const { ticketNumber } = await context.params;
    const parsed = parseTicketUpdate(await readJson(request));
    if (!parsed.ok) throw new ApiError(400, parsed.error, 'invalid_input');
    const result = await updateTicketField(ctx, ticketNumber, parsed.value);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return errorResponse(e);
  }
}
