import * as net from 'node:net';
import { describe, expect, it, vi } from 'vitest';
import {
  buildReservationQrPayload,
  MailService,
  readSmtpConfig,
} from '../mail.service.js';
import { buildReservationEmailHtml } from '../reservation-email.template.js';

function startLocalTestSmtpServer(): Promise<{
  port: number;
  received: Array<{ mailFrom: string; rcptTo: string[]; rawData: string }>;
  close: () => Promise<void>;
}> {
  const received: Array<{ mailFrom: string; rcptTo: string[]; rawData: string }> = [];

  return new Promise((resolve) => {
    const server = net.createServer((socket) => {
      let buffer = '';
      let inData = false;
      let currentMailFrom = '';
      let currentRcptTo: string[] = [];
      let currentData = '';

      socket.write('220 localhost ESMTP TestServer\r\n');

      socket.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        while (true) {
          if (inData) {
            const endIdx = buffer.indexOf('\r\n.\r\n');
            if (endIdx === -1) break;
            currentData += buffer.slice(0, endIdx);
            buffer = buffer.slice(endIdx + 5);
            inData = false;
            received.push({
              mailFrom: currentMailFrom,
              rcptTo: currentRcptTo,
              rawData: currentData,
            });
            currentMailFrom = '';
            currentRcptTo = [];
            currentData = '';
            socket.write('250 2.0.0 Ok: queued\r\n');
            continue;
          }

          const lineEnd = buffer.indexOf('\r\n');
          if (lineEnd === -1) break;
          const line = buffer.slice(0, lineEnd);
          buffer = buffer.slice(lineEnd + 2);
          const upper = line.toUpperCase();

          if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
            socket.write('250-localhost\r\n250 AUTH PLAIN LOGIN\r\n');
          } else if (upper.startsWith('AUTH PLAIN')) {
            socket.write('235 2.7.0 Authentication successful\r\n');
          } else if (upper.startsWith('AUTH LOGIN')) {
            socket.write('334 VXNlcm5hbWU6\r\n');
          } else if (upper.startsWith('MAIL FROM:')) {
            currentMailFrom = line.slice(10).trim();
            socket.write('250 2.1.0 Ok\r\n');
          } else if (upper.startsWith('RCPT TO:')) {
            currentRcptTo.push(line.slice(8).trim());
            socket.write('250 2.1.5 Ok\r\n');
          } else if (upper === 'DATA') {
            inData = true;
            currentData = '';
            socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
          } else if (upper === 'QUIT') {
            socket.write('221 2.0.0 Bye\r\n');
            socket.end();
          } else {
            socket.write('235 2.7.0 Ok\r\n');
          }
        }
      });
    });

    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      resolve({
        port,
        received,
        close: () => new Promise((res) => server.close(() => res())),
      });
    });
  });
}

describe('MailService', () => {
  const samplePayload = {
    recipientEmail: 'customer@example.com',
    customerName: 'Le Thu Hien',
    reservationId: '1136eeec-1e56-4b1c-9607-c1a026480e65',
    partySize: 4,
    reservationTime: new Date('2026-12-21T12:30:00+07:00'),
    specialRequest: 'Near window',
    items: [
      {
        menuItemId: '5a8910f4-5018-44b2-ac0a-2a213faabf0b',
        menuItemName: 'Dragon Roll',
        quantity: 5,
        unitPrice: '15.00',
      },
      {
        menuItemId: 'ac7ce6de-61da-49e2-ab05-42f05c48534e',
        menuItemName: 'Spicy Tuna Roll',
        quantity: 1,
        unitPrice: '11.00',
      },
    ],
    preOrderTotal: '86.00',
    depositAmount: '0.00',
    depositStatus: 'PENDING',
  };

  it('initializes safely without SMTP credentials and never reports SENT when unconfigured', async () => {
    const prevHost = process.env.SMTP_HOST;
    const prevUser = process.env.SMTP_USER;
    const prevPass = process.env.SMTP_PASS;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;

    try {
      expect(readSmtpConfig()).toBeNull();
      const service = new MailService();
      service.onModuleInit();
      expect(service.isConfigured()).toBe(false);

      const res = await service.sendReservationConfirmation(samplePayload);
      expect(res).toEqual({
        status: 'NOT_CONFIGURED',
        sent: false,
        recipient: 'customer@example.com',
        reason: 'SMTP credentials are not configured',
      });
    } finally {
      if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
      if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
      if (prevPass !== undefined) process.env.SMTP_PASS = prevPass;
    }
  });

  it('refuses to send payment receipt emails when payment is not confirmed PAID', async () => {
    const service = new MailService();
    const res = await service.sendReservationConfirmation({
      ...samplePayload,
      isPaymentReceipt: true,
      paymentConfirmed: false,
      depositStatus: 'PENDING',
    });
    expect(res.status).toBe('SKIPPED_UNPAID');
    expect(res.sent).toBe(false);
  });

  it('builds HTML email containing ROMS brand, items, totals, payment status, and no DEMO QR label', () => {
    const qrPayload = buildReservationQrPayload({
      reservationCode: '1136EEEC',
      depositStatus: 'PENDING',
      preOrderTotal: '86.00',
      depositAmount: '25.80',
    });
    expect(qrPayload).toContain('ROMS|TYPE:RESERVATION|CODE:1136EEEC');
    expect(qrPayload).not.toMatch(/DEMO/i);
    expect(qrPayload).toContain('ONLINE_PAYMENT_UNSUPPORTED');

    const html = buildReservationEmailHtml({
      reservationId: samplePayload.reservationId,
      reservationCode: '1136EEEC',
      customerName: samplePayload.customerName,
      customerEmail: samplePayload.recipientEmail,
      partySize: samplePayload.partySize,
      reservationTime: samplePayload.reservationTime,
      specialRequest: samplePayload.specialRequest,
      items: samplePayload.items,
      preOrderTotal: samplePayload.preOrderTotal,
      depositAmount: '25.80',
      depositStatus: samplePayload.depositStatus,
      qrPayload,
      hasInlineQrImage: true,
    });

    expect(html).toContain('ROMS RESTAURANT');
    expect(html).toContain('#1136EEEC');
    expect(html).toContain('Le Thu Hien');
    expect(html).toContain('Dragon Roll');
    expect(html).toContain('Spicy Tuna Roll');
    expect(html).toContain('$86.00');
    expect(html).toContain('$25.80');
    expect(html).toContain('$60.20');
    expect(html).toContain('Đang chờ Quản lý phê duyệt');
    expect(html).not.toMatch(/DEMO QR|QR DEMO/i);
    expect(html).not.toContain('cid:roms-reservation-qr@roms');
  });

  it('reads SMTP_SECURE=true with port 465 correctly from env', () => {
    const cfg = readSmtpConfig({
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: '465',
      SMTP_SECURE: 'true',
      SMTP_USER: 'sender@gmail.com',
      SMTP_PASS: 'app-pass',
      MAIL_FROM: 'ROMS <sender@gmail.com>',
    } as unknown as NodeJS.ProcessEnv);
    expect(cfg).toEqual({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      user: 'sender@gmail.com',
      pass: 'app-pass',
      from: 'ROMS <sender@gmail.com>',
    });
  });

  it('delivers real SMTP email via Nodemailer to the logged-in customer email address', async () => {
    const smtp = await startLocalTestSmtpServer();
    const prevEnv = {
      SMTP_HOST: process.env.SMTP_HOST,
      SMTP_PORT: process.env.SMTP_PORT,
      SMTP_SECURE: process.env.SMTP_SECURE,
      SMTP_USER: process.env.SMTP_USER,
      SMTP_PASS: process.env.SMTP_PASS,
      MAIL_FROM: process.env.MAIL_FROM,
    };

    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String(smtp.port);
    process.env.SMTP_SECURE = 'false';
    process.env.SMTP_USER = 'test-sender@roms.local';
    process.env.SMTP_PASS = 'test-smtp-pass';
    process.env.MAIL_FROM = 'ROMS Restaurant <noreply@roms.local>';

    try {
      const service = new MailService();
      expect(service.isConfigured()).toBe(true);

      const res = await service.sendReservationConfirmation(samplePayload);
      expect(res.status).toBe('SENT');
      expect(res.sent).toBe(true);
      expect(res.recipient).toBe('customer@example.com');
      expect(res.messageId).toBeTruthy();

      expect(smtp.received).toHaveLength(1);
      expect(smtp.received[0]!.rcptTo.join(',')).toContain('customer@example.com');
      expect(smtp.received[0]!.rawData).toContain('1136EEEC');
      expect(smtp.received[0]!.rawData).not.toContain('roms-reservation-qr-1136EEEC.png');
    } finally {
      await smtp.close();
      for (const [k, v] of Object.entries(prevEnv)) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    }
  });

  it('returns FAILED safely without throwing or leaking credentials when SMTP send fails', async () => {
    const service = new MailService();
    service.setTransporterForTesting({
      sendMail: vi.fn().mockRejectedValue(new Error('SMTP connection refused')),
    } as never);

    const res = await service.sendReservationConfirmation(samplePayload);
    expect(res).toEqual({
      status: 'FAILED',
      sent: false,
      recipient: 'customer@example.com',
      reason: 'SMTP connection refused',
    });
  });
});
