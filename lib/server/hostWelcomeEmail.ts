export class WelcomeEmailRejected extends Error {
  constructor(public readonly definitive: boolean, public readonly status: number) {
    super('Email provider returned HTTP ' + status);
  }
}

export const WELCOME_SUBJECT = 'Welcome to StageVotes!';
export const WELCOME_TEXT = [
  'Hey there,', '',
  "Thanks for giving StageVotes a try! I'm excited to have you on board.", '',
  'I built StageVotes to make hosting karaoke easier while giving singers an incredible experience.', '',
  "If you have any questions, need help getting set up, or would like a personal walkthrough, just reply to this email. I'm happy to help!", '',
  "I'd also love to hear how you discovered StageVotes.", '',
  'Happy singing!', '',
  'Brad', 'Founder | StageVotes', 'https://stagevotes.com',
].join('\n');

export async function sendHostWelcomeEmail(id: string, email: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.SIGNUP_NOTIFICATION_FROM;
  if (!key || !from) throw new Error('Welcome email configuration is missing.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Invalid owner email.');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
      'Idempotency-Key': 'host-welcome/' + id },
    body: JSON.stringify({ from, to: [email], reply_to: 'brad@stagevotes.com',
      subject: WELCOME_SUBJECT, text: WELCOME_TEXT }),
    signal: AbortSignal.timeout(10_000),
  });
  // These statuses definitively reject the current request. Timeouts, 409s and
  // server errors may be ambiguous, so never reset their retry window.
  if (!response.ok) throw new WelcomeEmailRejected([400, 401, 403, 404, 422, 429].includes(response.status), response.status);
  const result = await response.json();
  if (typeof result.id !== 'string' || !result.id) throw new Error('Email provider did not return an ID.');
  return result.id as string;
}
