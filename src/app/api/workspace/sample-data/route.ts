import { NextResponse } from 'next/server';
import { errorResponse, requireContext } from '@/lib/api';
import { loadSampleData } from '@/lib/demo-data';

export const runtime = 'nodejs';

/** Copies sample tickets into the caller's OWN workspace (owners and admins only). */
export async function POST(request: Request) {
  try {
    const ctx = await requireContext(request, 'manage');
    const tickets = await loadSampleData(ctx);
    return NextResponse.json({ ok: true, tickets }, { status: 201 });
  } catch (e) {
    return errorResponse(e);
  }
}
