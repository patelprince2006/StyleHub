import * as net from 'node:net';
import * as tls from 'node:tls';

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  timeoutMs?: number;
}

export interface SmtpMessage {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

function assertNoHeaderInjection(value: string, field: string): void {
  if (/[\r\n]/.test(value)) {
    throw new Error(`Invalid CRLF characters in email ${field}`);
  }
}

function extractAddress(mailbox: string): string {
  const match = mailbox.match(/<([^<>]+)>/);
  const addr = (match ? match[1] : mailbox).trim();
  assertNoHeaderInjection(addr, 'address');
  if (!/^[^\s@<>]+@[^\s@<>]+$/.test(addr)) {
    throw new Error(`Invalid email address: ${addr}`);
  }
  return addr;
}

function encodeHeaderWord(value: string): string {
  assertNoHeaderInjection(value, 'header');
  if (/^[\x20-\x7e]*$/.test(value)) {
    return value;
  }
  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

function wrapBase64(value: string): string {
  const b64 = Buffer.from(value, 'utf8').toString('base64');
  return b64.replace(/.{1,76}/g, '$&\r\n').trimEnd();
}

export function buildMimeMessage(message: SmtpMessage): string {
  assertNoHeaderInjection(message.from, 'from');
  assertNoHeaderInjection(message.to, 'to');
  const subject = encodeHeaderWord(message.subject);
  const boundary = `----=_StyleHub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
  const date = new Date().toUTCString();
  const domain = extractAddress(message.from).split('@')[1] || 'localhost';
  const messageId = `<${Date.now()}.${Math.random().toString(36).slice(2)}@${domain}>`;

  const lines = [
    `From: ${message.from}`,
    `To: ${message.to}`,
    `Subject: ${subject}`,
    `Date: ${date}`,
    `Message-ID: ${messageId}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(message.text),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(message.html),
    '',
    `--${boundary}--`,
    '',
  ];

  // Dot-stuff lines starting with '.' per RFC 5321 §4.5.2
  return lines.map((line) => (line.startsWith('.') ? `.${line}` : line)).join('\r\n');
}

interface SmtpResponse {
  code: number;
  lines: string[];
}

class SmtpConnection {
  private buffer = '';
  private socket: net.Socket | tls.TLSSocket;
  private pending: {
    resolve: (res: SmtpResponse) => void;
    reject: (err: Error) => void;
    lines: string[];
  } | null = null;
  private earlyError: Error | null = null;
  private timeoutMs: number;

  constructor(socket: net.Socket | tls.TLSSocket, timeoutMs: number) {
    this.socket = socket;
    this.timeoutMs = timeoutMs;
    this.attachListeners(socket);
  }

  private attachListeners(socket: net.Socket | tls.TLSSocket) {
    socket.setTimeout(this.timeoutMs);
    socket.on('data', (chunk) => this.onData(chunk));
    socket.on('error', (err) => this.fail(err));
    socket.on('timeout', () => this.fail(new Error('SMTP connection timed out')));
    socket.on('close', () => {
      if (this.pending) {
        this.fail(new Error('SMTP connection closed unexpectedly'));
      }
    });
  }

  private detachListeners(socket: net.Socket | tls.TLSSocket) {
    socket.removeAllListeners('data');
    socket.removeAllListeners('error');
    socket.removeAllListeners('timeout');
    socket.removeAllListeners('close');
  }

  private fail(err: Error) {
    if (this.pending) {
      const p = this.pending;
      this.pending = null;
      p.reject(err);
    } else {
      this.earlyError = err;
    }
  }

  private onData(chunk: Buffer) {
    this.buffer += chunk.toString('utf8');
    while (this.pending) {
      const idx = this.buffer.indexOf('\r\n');
      if (idx === -1) break;
      const line = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + 2);
      this.pending.lines.push(line);

      const match = line.match(/^(\d{3})([ -])/);
      if (match && match[2] === ' ') {
        const p = this.pending;
        this.pending = null;
        p.resolve({ code: Number(match[1]), lines: p.lines });
      }
    }
  }

  readResponse(): Promise<SmtpResponse> {
    if (this.earlyError) {
      const err = this.earlyError;
      this.earlyError = null;
      return Promise.reject(err);
    }
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject, lines: [] };
      // Flush any already-buffered data
      if (this.buffer.includes('\r\n')) {
        this.onData(Buffer.alloc(0));
      }
    });
  }

  async command(cmd: string, expectedCodes: number[]): Promise<SmtpResponse> {
    const responsePromise = this.readResponse();
    this.socket.write(`${cmd}\r\n`);
    const res = await responsePromise;
    if (!expectedCodes.includes(res.code)) {
      throw new Error(`SMTP command failed (${res.code}): ${res.lines.join(' ')}`);
    }
    return res;
  }

  async sendData(payload: string): Promise<SmtpResponse> {
    const responsePromise = this.readResponse();
    this.socket.write(`${payload}\r\n.\r\n`);
    const res = await responsePromise;
    if (res.code !== 250) {
      throw new Error(`SMTP DATA rejected (${res.code}): ${res.lines.join(' ')}`);
    }
    return res;
  }

  async upgradeToTls(host: string): Promise<void> {
    const plainSocket = this.socket;
    this.detachListeners(plainSocket);
    this.buffer = '';

    await new Promise<void>((resolve, reject) => {
      const tlsSocket = tls.connect({
        socket: plainSocket,
        servername: host,
        minVersion: 'TLSv1.2',
      });
      const onError = (err: Error) => {
        tlsSocket.removeListener('secureConnect', onSecure);
        reject(err);
      };
      const onSecure = () => {
        tlsSocket.removeListener('error', onError);
        this.socket = tlsSocket;
        this.attachListeners(tlsSocket);
        resolve();
      };
      tlsSocket.once('error', onError);
      tlsSocket.once('secureConnect', onSecure);
    });
  }

  close() {
    this.pending = null;
    this.socket.end();
    this.socket.destroy();
  }
}

export async function sendSmtpMail(config: SmtpConfig, message: SmtpMessage): Promise<void> {
  const timeoutMs = config.timeoutMs ?? 15_000;
  const fromAddr = extractAddress(message.from);
  const toAddr = extractAddress(message.to);
  const rawMime = buildMimeMessage(message);

  const socket = await new Promise<net.Socket | tls.TLSSocket>((resolve, reject) => {
    const onConnect = () => {
      s.removeListener('error', onError);
      resolve(s);
    };
    const onError = (err: Error) => {
      s.destroy();
      reject(err);
    };
    const s = config.secure
      ? tls.connect({ host: config.host, port: config.port, servername: config.host, minVersion: 'TLSv1.2' }, onConnect)
      : net.connect({ host: config.host, port: config.port }, onConnect);
    s.setTimeout(timeoutMs, () => {
      onError(new Error(`SMTP connection to ${config.host}:${config.port} timed out`));
    });
    s.once('error', onError);
  });

  const conn = new SmtpConnection(socket, timeoutMs);
  try {
    const greeting = await conn.readResponse();
    if (greeting.code !== 220) {
      throw new Error(`Unexpected SMTP greeting (${greeting.code}): ${greeting.lines.join(' ')}`);
    }

    const ehloDomain = fromAddr.split('@')[1] || 'localhost';
    let ehlo = await conn.command(`EHLO ${ehloDomain}`, [250]);

    const supportsStartTls = ehlo.lines.some((line) => /\bSTARTTLS\b/i.test(line));
    if (!config.secure && supportsStartTls) {
      await conn.command('STARTTLS', [220]);
      await conn.upgradeToTls(config.host);
      ehlo = await conn.command(`EHLO ${ehloDomain}`, [250]);
    }

    if (config.user && config.pass) {
      const authLine = ehlo.lines.find((line) => /\bAUTH\b/i.test(line)) || '';
      if (/\bPLAIN\b/i.test(authLine)) {
        const token = Buffer.from(`\0${config.user}\0${config.pass}`, 'utf8').toString('base64');
        await conn.command(`AUTH PLAIN ${token}`, [235]);
      } else {
        await conn.command('AUTH LOGIN', [334]);
        await conn.command(Buffer.from(config.user, 'utf8').toString('base64'), [334]);
        await conn.command(Buffer.from(config.pass, 'utf8').toString('base64'), [235]);
      }
    }

    await conn.command(`MAIL FROM:<${fromAddr}>`, [250]);
    await conn.command(`RCPT TO:<${toAddr}>`, [250, 251]);
    await conn.command('DATA', [354]);
    await conn.sendData(rawMime);
    await conn.command('QUIT', [221]).catch(() => undefined);
  } finally {
    conn.close();
  }
}
