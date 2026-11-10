import type { KbArticle } from './types';

/** Scripted knowledge articles for the AI drawer demo. Not a real knowledge base. */
export const KB: Record<string, KbArticle> = {
  k1: { id: 'k1', title: 'Refunding duplicate charges', category: 'Billing', excerpt: 'Explains how duplicate or disputed charges are reviewed and the usual refund timeline. Confirm current policy before quoting it.' },
  k2: { id: 'k2', title: 'Seat limits and inviting teammates', category: 'Accounts', excerpt: 'Covers how seats are counted for deactivated users and where admins manage seats. Check the account before advising.' },
  k3: { id: 'k3', title: 'Webhook retries and delivery logs', category: 'Developers', excerpt: 'Describes retry behavior and where delivery logs live. Check the logs for this endpoint before drawing conclusions.' },
  k4: { id: 'k4', title: 'Exporting conversation history', category: 'Data', excerpt: 'Admins can export conversations as CSV from Settings > Data. Large exports are emailed as a download link.' },
  k5: { id: 'k5', title: 'Troubleshooting SSO redirect loops', category: 'Security', excerpt: 'Lists common causes of redirect loops, such as certificate or ACS URL mismatches. Verify the customer configuration first.' },
  k6: { id: 'k6', title: 'Saved replies and macros', category: 'Productivity', excerpt: 'Saved replies support placeholders for customer name and ticket ID. Custom variables are on the roadmap.' },
};
