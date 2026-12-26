import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service';
import { buildMimeMessage } from './smtp.transport';

describe('MailService', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('falls back to console provider in development when no provider env vars are set', async () => {
    const config = new ConfigService({
      NODE_ENV: 'test',
      CORS_ORIGIN: 'http://localhost:3000',
    });
    const service = new MailService(config);

    expect(service.getActiveProvider()).toBe('console');
    const res = await service.sendPasswordResetEmail('user@example.com', 'Alex', 'tok_123');
    expect(res).toEqual({ provider: 'console', delivered: true });
    expect(service.buildAppUrl('/reset-password', { token: 'abc' })).toBe(
      'http://localhost:3000/reset-password?token=abc',
    );
  });

  it('uses Resend API when RESEND_API_KEY is configured', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'email_123' }),
    });
    global.fetch = fetchMock as any;

    const config = new ConfigService({
      NODE_ENV: 'production',
      RESEND_API_KEY: 're_test_key',
      MAIL_FROM: 'StyleHub <hello@stylehub.dev>',
      WEB_APP_URL: 'https://stylehub.example',
    });
    const service = new MailService(config);

    expect(service.getActiveProvider()).toBe('resend');
    const res = await service.sendEmailVerificationEmail('aria@example.com', 'Aria', 'verify_abc');
    expect(res).toEqual({ provider: 'resend', delivered: true, messageId: 'email_123' });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.resend.com/emails',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer re_test_key',
        }),
      }),
    );

    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.to).toEqual(['aria@example.com']);
    expect(payload.from).toBe('StyleHub <hello@stylehub.dev>');
    expect(payload.html).toContain('https://stylehub.example/verify-email?token=verify_abc');
  });

  it('rejects CRLF header injection when building SMTP MIME messages', () => {
    expect(() =>
      buildMimeMessage({
        from: 'StyleHub <no-reply@stylehub.dev>',
        to: 'victim@example.com\r\nBcc: attacker@evil.com',
        subject: 'Hello',
        text: 'hi',
        html: '<p>hi</p>',
      }),
    ).toThrow(/CRLF/);
  });
});
