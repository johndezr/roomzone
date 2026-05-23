import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import { buildCredentialsEmail, type CredentialsEmailPayload } from './email.templates';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transport: 'console' | 'resend';
  private readonly from: string;
  private resend?: Resend;

  constructor(private readonly config: ConfigService) {
    this.transport = (config.get('EMAIL_TRANSPORT') ?? 'console') as 'console' | 'resend';
    this.from = config.get('EMAIL_FROM') ?? 'onboarding@resend.dev';

    if (this.transport === 'resend') {
      const apiKey = config.get<string>('RESEND_API_KEY');
      if (!apiKey) {
        this.logger.warn('RESEND_API_KEY not set — falling back to console transport');
        this.transport = 'console' as 'console' | 'resend';
      } else {
        this.resend = new Resend(apiKey);
      }
    }
  }

  async sendCredentials(payload: CredentialsEmailPayload): Promise<void> {
    const email = buildCredentialsEmail(payload);

    if (this.transport === 'resend' && this.resend) {
      await this.resend.emails.send({
        from: this.from,
        to: email.to,
        subject: email.subject,
        html: email.html,
      });
      this.logger.log(`Email sent via Resend to ${email.to} — "${email.subject}"`);
      return;
    }

    // console transport
    this.logger.log(
      `\n── EMAIL (console) ──────────────────────────────\n` +
      `To:      ${email.to}\n` +
      `Subject: ${email.subject}\n` +
      `────────────────────────────────────────────────\n` +
      email.text +
      `\n────────────────────────────────────────────────`,
    );
  }
}
