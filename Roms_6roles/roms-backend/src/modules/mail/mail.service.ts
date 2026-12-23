import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import * as QRCode from 'qrcode';
import {
  buildReservationEmailHtml,
  type EmailPreOrderItem,
} from './reservation-email.template.js';

export type EmailDeliveryStatus =
  | 'SENT'
  | 'NOT_CONFIGURED'
  | 'NO_EMAIL'
  | 'FAILED'
  | 'SKIPPED_UNPAID';

export interface EmailNotificationResult {
  status: EmailDeliveryStatus;
  sent: boolean;
  recipient: string | null;
  messageId?: string;
  reason?: string;
}

export interface SendReservationEmailPayload {
  recipientEmail: string | null;
  customerName: string;
  reservationId: string;
  partySize: number;
  reservationTime: Date;
  specialRequest?: string | null;
  items: EmailPreOrderItem[];
  preOrderTotal: string;
  depositAmount: string;
  depositStatus: string;
  isPaymentReceipt?: boolean;
  paymentConfirmed?: boolean;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

export function readSmtpConfig(env: NodeJS.ProcessEnv = process.env): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim() ?? '';
  const portRaw = env.SMTP_PORT?.trim() ?? '';
  const user = env.SMTP_USER?.trim() ?? '';
  const pass = env.SMTP_PASS?.trim() ?? '';
  const from = (env.MAIL_FROM?.trim() || user).trim();
  const port = Number(portRaw || 587);
  const secure = (env.SMTP_SECURE ?? '').trim().toLowerCase() === 'true' || port === 465;

  if (!host || !user || !pass || !Number.isInteger(port) || port <= 0) {
    return null;
  }

  return { host, port, secure, user, pass, from };
}

export function buildReservationQrPayload(input: {
  reservationCode: string;
  depositStatus: string;
  preOrderTotal: string;
  depositAmount: string;
}): string {
  return `ROMS|TYPE:RESERVATION|CODE:${input.reservationCode}|TOTAL:${input.preOrderTotal}|DEPOSIT:${input.depositAmount}|PAYMENT:${input.depositStatus}|ONLINE_PAYMENT_UNSUPPORTED`;
}

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private customTransporter?: Transporter;

  onModuleInit() {
    if (!this.isConfigured()) {
      this.logger.warn(
        'SMTP credentials are not configured; reservation confirmation emails are disabled until SMTP_* variables are set.',
      );
    }
  }

  setTransporterForTesting(transporter: Transporter | undefined) {
    this.customTransporter = transporter;
  }

  isConfigured(): boolean {
    return Boolean(this.customTransporter || readSmtpConfig());
  }

  private getTransporter(): { transporter: Transporter; from: string } | null {
    if (this.customTransporter) {
      const from = process.env.MAIL_FROM?.trim() || 'ROMS Restaurant <no-reply@roms.local>';
      return { transporter: this.customTransporter, from };
    }
    const config = readSmtpConfig();
    if (!config) return null;

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    return { transporter, from: config.from };
  }

  async sendReservationConfirmation(
    payload: SendReservationEmailPayload,
  ): Promise<EmailNotificationResult> {
    const recipient = payload.recipientEmail?.trim() || null;
    if (!recipient) {
      return {
        status: 'NO_EMAIL',
        sent: false,
        recipient: null,
        reason: 'Customer account does not have an email address',
      };
    }

    if (
      payload.isPaymentReceipt &&
      (!payload.paymentConfirmed || payload.depositStatus !== 'PAID')
    ) {
      return {
        status: 'SKIPPED_UNPAID',
        sent: false,
        recipient,
        reason: 'Payment receipt email requires confirmed backend payment status',
      };
    }

    const transportEntry = this.getTransporter();
    if (!transportEntry) {
      this.logger.warn(
        `Reservation ${payload.reservationId} created, but email was not sent because SMTP is not configured.`,
      );
      return {
        status: 'NOT_CONFIGURED',
        sent: false,
        recipient,
        reason: 'SMTP credentials are not configured',
      };
    }

    const reservationCode = payload.reservationId.slice(0, 8).toUpperCase();
    const isConfirmedPaidReceipt = Boolean(
      payload.isPaymentReceipt &&
        payload.paymentConfirmed &&
        payload.depositStatus === 'PAID',
    );
    const qrPayload = isConfirmedPaidReceipt
      ? buildReservationQrPayload({
          reservationCode,
          depositStatus: payload.depositStatus,
          preOrderTotal: payload.preOrderTotal,
          depositAmount: payload.depositAmount,
        })
      : '';

    const qrPngBuffer: Buffer | null = null;

    const html = buildReservationEmailHtml({
      reservationId: payload.reservationId,
      reservationCode,
      customerName: payload.customerName,
      customerEmail: recipient,
      partySize: payload.partySize,
      reservationTime: payload.reservationTime,
      specialRequest: payload.specialRequest,
      items: payload.items,
      preOrderTotal: payload.preOrderTotal,
      depositAmount: payload.depositAmount,
      depositStatus: payload.depositStatus,
      qrPayload,
      hasInlineQrImage: false,
      isPaymentReceipt: payload.isPaymentReceipt,
    });

    const subject = payload.isPaymentReceipt
      ? `[ROMS] Biên lai xác nhận thanh toán đặt cọc #${reservationCode}`
      : `[ROMS] Tiếp nhận yêu cầu đặt bàn #${reservationCode} (Chờ duyệt)`;

    try {
      const info = await transportEntry.transporter.sendMail({
        from: transportEntry.from,
        to: recipient,
        subject,
        html,
        ...(qrPngBuffer
          ? {
              attachments: [
                {
                  filename: `roms-reservation-qr-${reservationCode}.png`,
                  content: qrPngBuffer,
                  cid: 'roms-reservation-qr@roms',
                },
              ],
            }
          : {}),
      });

      return {
        status: 'SENT',
        sent: true,
        recipient,
        messageId: info.messageId,
      };
    } catch (error) {
      // Log only safe error summary without credentials or SMTP secrets.
      const safeReason =
        error instanceof Error ? error.message : 'SMTP delivery failed';
      this.logger.error(
        `Failed to send reservation email for ${payload.reservationId}: ${safeReason}`,
      );
      return {
        status: 'FAILED',
        sent: false,
        recipient,
        reason: safeReason,
      };
    }
  }
}
