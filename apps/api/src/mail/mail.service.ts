import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { sendSmtpMail } from './smtp.transport';

export type MailProviderKind = 'resend' | 'smtp' | 'console';

export interface SendMailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
  from?: string;
}

export interface SendMailResult {
  provider: MailProviderKind;
  delivered: boolean;
  messageId?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly provider: MailProviderKind;
  private readonly defaultFrom: string;
  private readonly resendApiKey?: string;
  private readonly smtpHost?: string;
  private readonly smtpPort: number;
  private readonly smtpSecure: boolean;
  private readonly smtpUser?: string;
  private readonly smtpPass?: string;
  private readonly webAppUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.resendApiKey = this.configService.get<string>('RESEND_API_KEY')?.trim() || undefined;
    this.smtpHost = this.configService.get<string>('SMTP_HOST')?.trim() || undefined;
    this.smtpPort = Number(this.configService.get<number>('SMTP_PORT') ?? 587);
    this.smtpSecure = Boolean(this.configService.get<boolean>('SMTP_SECURE'));
    this.smtpUser = this.configService.get<string>('SMTP_USER')?.trim() || undefined;
    this.smtpPass = this.configService.get<string>('SMTP_PASS') || undefined;
    this.defaultFrom =
      this.configService.get<string>('MAIL_FROM')?.trim() || 'StyleHub <no-reply@stylehub.dev>';

    const explicitWebUrl = this.configService.get<string>('WEB_APP_URL')?.trim();
    const corsOrigin = this.configService.get<string>('CORS_ORIGIN')?.split(',')[0]?.trim();
    this.webAppUrl = (explicitWebUrl || corsOrigin || 'http://localhost:3000').replace(/\/+$/, '');

    const explicitProvider = this.configService.get<string>('MAIL_PROVIDER')?.trim() as
      | MailProviderKind
      | undefined;

    if (explicitProvider === 'resend' || explicitProvider === 'smtp' || explicitProvider === 'console') {
      this.provider = explicitProvider;
    } else if (this.resendApiKey) {
      this.provider = 'resend';
    } else if (this.smtpHost) {
      this.provider = 'smtp';
    } else {
      this.provider = 'console';
    }

    const nodeEnv = this.configService.get<string>('NODE_ENV') || 'development';
    if (this.provider === 'console' && nodeEnv === 'production') {
      this.logger.warn(
        'MailService is using console logger fallback in production. Set RESEND_API_KEY or SMTP_HOST to deliver emails.',
      );
    } else {
      this.logger.log(`MailService initialized with provider: ${this.provider}`);
    }
  }

  getActiveProvider(): MailProviderKind {
    return this.provider;
  }

  buildAppUrl(path: string, query?: Record<string, string>): string {
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.webAppUrl}${normalizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        url.searchParams.set(key, value);
      }
    }
    return url.toString();
  }

  async sendMail(input: SendMailInput): Promise<SendMailResult> {
    const from = input.from || this.defaultFrom;

    if (this.provider === 'resend') {
      if (!this.resendApiKey) {
        throw new Error('RESEND_API_KEY is not configured');
      }
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          text: input.text,
          html: input.html,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text().catch(() => '');
        throw new Error(`Resend API error (${response.status}): ${errorText || response.statusText}`);
      }

      const data = (await response.json().catch(() => ({}))) as { id?: string };
      return {
        provider: 'resend',
        delivered: true,
        messageId: data.id,
      };
    }

    if (this.provider === 'smtp') {
      if (!this.smtpHost) {
        throw new Error('SMTP_HOST is not configured');
      }
      await sendSmtpMail(
        {
          host: this.smtpHost,
          port: this.smtpPort,
          secure: this.smtpSecure,
          user: this.smtpUser,
          pass: this.smtpPass,
        },
        {
          from,
          to: input.to,
          subject: input.subject,
          text: input.text,
          html: input.html,
        },
      );
      return {
        provider: 'smtp',
        delivered: true,
      };
    }

    // Console fallback for local/development environments
    const nodeEnv = this.configService.get<string>('NODE_ENV') || 'development';
    if (nodeEnv !== 'test') {
      this.logger.log(
        `[Mail:Console] From: ${from} | To: ${input.to} | Subject: ${input.subject}\n${input.text}`,
      );
    }
    return {
      provider: 'console',
      delivered: true,
    };
  }

  private renderTemplate(params: {
    heading: string;
    greeting: string;
    intro: string;
    ctaLabel: string;
    ctaUrl: string;
    footer: string;
  }): string {
    const heading = escapeHtml(params.heading);
    const greeting = escapeHtml(params.greeting);
    const intro = escapeHtml(params.intro);
    const ctaLabel = escapeHtml(params.ctaLabel);
    const ctaUrl = escapeHtml(params.ctaUrl);
    const footer = escapeHtml(params.footer);

    return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background-color:#f6f5f2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#11131a;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e2dc;border-radius:16px;padding:32px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#a07a3e;">StyleHub</p>
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:#11131a;">${heading}</h1>
      <p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#333640;">${greeting}</p>
      <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#4a4e5a;">${intro}</p>
      <p style="margin:0 0 24px;">
        <a href="${ctaUrl}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:#11131a;color:#e8d4b0;text-decoration:none;font-size:14px;font-weight:600;">${ctaLabel}</a>
      </p>
      <p style="margin:0 0 16px;font-size:12px;line-height:1.5;color:#6c707d;word-break:break-all;">
        If the button doesn&apos;t work, copy and paste this link into your browser:<br />
        <a href="${ctaUrl}" style="color:#a07a3e;">${ctaUrl}</a>
      </p>
      <hr style="border:none;border-top:1px solid #e5e2dc;margin:24px 0 16px;" />
      <p style="margin:0;font-size:12px;line-height:1.5;color:#7a7e8a;">${footer}</p>
    </div>
  </body>
</html>`;
  }

  async sendPasswordResetEmail(to: string, name: string, rawToken: string): Promise<SendMailResult> {
    const resetUrl = this.buildAppUrl('/reset-password', { token: rawToken });
    const subject = 'Reset your StyleHub password';
    const text = [
      `Hi ${name},`,
      '',
      'We received a request to reset your StyleHub account password.',
      `Reset your password using this link (valid for 1 hour): ${resetUrl}`,
      '',
      'If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged.',
    ].join('\n');

    const html = this.renderTemplate({
      heading: 'Reset your password',
      greeting: `Hi ${name},`,
      intro:
        'We received a request to reset the password for your StyleHub account. Click the button below to choose a new password. This link expires in 1 hour and can only be used once.',
      ctaLabel: 'Reset Password',
      ctaUrl: resetUrl,
      footer:
        'If you did not request a password reset, you can safely ignore this email. No changes were made to your account.',
    });

    return this.sendMail({ to, subject, text, html });
  }

  async sendEmailVerificationEmail(
    to: string,
    name: string,
    rawToken: string,
  ): Promise<SendMailResult> {
    const verifyUrl = this.buildAppUrl('/verify-email', { token: rawToken });
    const subject = 'Verify your StyleHub email address';
    const text = [
      `Hi ${name},`,
      '',
      'Welcome to StyleHub! Please verify your email address to secure your account.',
      `Verify your email using this link (valid for 24 hours): ${verifyUrl}`,
      '',
      'If you did not create a StyleHub account, you can safely ignore this email.',
    ].join('\n');

    const html = this.renderTemplate({
      heading: 'Verify your email address',
      greeting: `Hi ${name},`,
      intro:
        'Welcome to StyleHub! Confirm your email address by clicking the button below. This verification link expires in 24 hours and can only be used once.',
      ctaLabel: 'Verify Email',
      ctaUrl: verifyUrl,
      footer: 'If you did not create a StyleHub account, you can safely ignore this email.',
    });

    return this.sendMail({ to, subject, text, html });
  }
}
