import axios from 'axios';
import nodemailer from 'nodemailer';
import type { Server as IOServer } from 'socket.io';
import { detectAnomalies } from './ml';
import { logger } from '../utils/logger';

function getEnv(name: string, fallback = ''): string {
  return process.env[name] ?? fallback;
}

async function sendSlackMessage(text: string): Promise<void> {
  const webhook = getEnv('SLACK_WEBHOOK_URL');
  if (!webhook) return;
  try {
    await axios.post(webhook, { text });
  } catch (err) {
    logger.error('Failed to send Slack message', { err });
  }
}

async function sendEmail(subject: string, text: string): Promise<void> {
  const host = getEnv('SMTP_HOST');
  const port = Number(getEnv('SMTP_PORT', '587'));
  const user = getEnv('SMTP_USER');
  const pass = getEnv('SMTP_PASS');
  const to = getEnv('ALERT_EMAILS');
  if (!host || !user || !pass || !to) return;

  try {
    const transporter = nodemailer.createTransport({ host, port, auth: { user, pass } });
    await transporter.sendMail({ from: user, to, subject, text });
  } catch (err) {
    logger.error('Failed to send email alert', { err });
  }
}

export function scheduleAlerts(io: IOServer): void {
  const intervalMs = Number(getEnv('ALERT_INTERVAL_MS', '60000'));

  setInterval(async () => {
    try {
      const { anomalies } = await detectAnomalies(30);
      if (!anomalies || anomalies.length === 0) return;

      const summaryLines = anomalies.slice(0, 10).map(a => `• ${a.key} z=${a.z.toFixed(2)} value=${a.value.toFixed(1)}`);
      const text = `API Monitoring: ${anomalies.length} anomaly(ies) detected\n` + summaryLines.join('\n');

      // Broadcast in real-time to dashboard
      io.emit('alerts', { count: anomalies.length, items: anomalies.slice(0, 50) });

      // Send notifications
      await Promise.all([
        sendSlackMessage(text),
        sendEmail('API Monitoring Alert', text)
      ]);
    } catch (err) {
      logger.error('Alert scheduler failed', { err });
    }
  }, intervalMs).unref();
}
