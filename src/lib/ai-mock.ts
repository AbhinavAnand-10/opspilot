import type { AiInsight, Ticket, Tone } from './types';

/** Scripted demo content. Swap for a real model call (with source citations) in the backend phase. */
export function getInsight(t: Ticket): AiInsight {
  return (
    t.ai ?? {
      summary: `${t.customer.name} wrote in about "${t.subject}".${t.status === 'resolved' ? ' The ticket is resolved.' : ''}`,
      steps: ['Review the conversation', 'Reply or add an internal note'],
      kbIds: [],
    }
  );
}

export function buildDraft(t: Ticket, tone: Tone, me: string): string {
  const body =
    getInsight(t).draft ??
    `Thanks for reaching out about "${t.subject}". I'm reviewing the details and will follow up once I've confirmed what is happening.`;
  const first = t.customer.name.split(' ')[0];
  if (tone === 'Friendly') return `Hi ${first},\n\n${body}\n\nThanks,\n${me.split(' ')[0]}`;
  if (tone === 'Formal') return `Dear ${t.customer.name},\n\n${body}\n\nKind regards,\n${me}`;
  return body;
}
