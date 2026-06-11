import { Resend } from 'resend';
import { config } from '../../lib/config.ts';
import { failedDependency } from '../../lib/errors.ts';
import { createUnsubToken } from '../unsubscribe/suppression.service.ts';
import type { Message } from '../../types/models.ts';

let client: Resend | null = null;
function resend(): Resend {
  if (!config.resend.enabled) {
    throw failedDependency('Email sending is disabled — set RESEND_API_KEY and FROM_EMAIL in server/.env.');
  }
  if (!client) client = new Resend(config.resend.apiKey);
  return client;
}

/** CAN-SPAM footer: sender identity, physical address, working unsubscribe. */
function withComplianceFooter(body: string, unsubUrl: string): string {
  const lines = [
    body.trimEnd(),
    '',
    '--',
    config.resend.fromName || config.resend.fromEmail,
    config.resend.postalAddress || '[set SENDER_POSTAL_ADDRESS in server/.env]',
    '',
    'You received this because your address is publicly listed for business inquiries.',
    `Unsubscribe: ${unsubUrl}`,
  ];
  return lines.join('\n');
}

export interface SendResult {
  id: string;
}

export async function sendCampaignEmail(message: Message): Promise<SendResult> {
  if (!message.to_email) throw failedDependency('Message has no recipient email.');

  const token = createUnsubToken(message.to_email, message.creator_id);
  const unsubUrl = `${config.publicBaseUrl}/u/${token}`;
  const text = withComplianceFooter(message.rendered_body, unsubUrl);

  const { data, error } = await resend().emails.send({
    from: config.resend.fromName
      ? `${config.resend.fromName} <${config.resend.fromEmail}>`
      : config.resend.fromEmail,
    to: [message.to_email],
    replyTo: config.resend.replyTo || config.resend.fromEmail,
    subject: message.rendered_subject ?? '(no subject)',
    text,
    headers: {
      'List-Unsubscribe': `<${unsubUrl}>, <mailto:${config.resend.replyTo || config.resend.fromEmail}?subject=unsubscribe>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });

  if (error) {
    throw failedDependency(`Resend error: ${error.message ?? JSON.stringify(error)}`);
  }
  return { id: data?.id ?? 'unknown' };
}
