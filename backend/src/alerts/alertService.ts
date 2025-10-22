import Pino from 'pino';
import { IncomingWebhook } from '@slack/webhook';
import sgMail from '@sendgrid/mail';
import { Anomaly } from '../anomaly/detector';

const logger = Pino({ name: 'alerts' });

const slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
const sendgridApiKey = process.env.SENDGRID_API_KEY;
const alertEmailTo = process.env.ALERT_EMAIL_TO;

if (sendgridApiKey) {
  sgMail.setApiKey(sendgridApiKey);
}

export async function sendAlerts(anomalies: Anomaly[], context: { service?: string; endpoint?: string }): Promise<void> {
  if (!anomalies.length) return;
  const text = anomalies.map(a => `Anomaly at ${new Date(a.t).toISOString()} [${a.metric}] score=${a.score.toFixed(2)} ${a.message}`).join('\n');

  if (slackWebhookUrl) {
    const webhook = new IncomingWebhook(slackWebhookUrl);
    try { await webhook.send({ text, username: 'API Monitor' }); } catch (e) { logger.error(e, 'slack alert failed'); }
  }

  if (sendgridApiKey && alertEmailTo) {
    try {
      await sgMail.send({ to: alertEmailTo, from: 'alerts@apimon.local', subject: 'API Monitor Anomalies', text });
    } catch (e) { logger.error(e, 'email alert failed'); }
  }
}
