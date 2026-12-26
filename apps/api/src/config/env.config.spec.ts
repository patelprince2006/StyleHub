import { validateEnv } from './env.config';

const production = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://localhost/test',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'r'.repeat(32),
  AI_SERVICE_API_KEY: 'test-ai-secret',
};

describe('production environment', () => {
  it.each(['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'])('rejects short %s', (key) => {
    const short = 'x'.repeat(31);
    expect(() => validateEnv({ ...production, [key]: short })).toThrow(key);
    expect(() => validateEnv({ ...production, [key]: short + ' ' })).toThrow(key);
  });

  it('requires independent signing secrets', () => {
    expect(() =>
      validateEnv({
        ...production,
        JWT_REFRESH_SECRET: production.JWT_ACCESS_SECRET,
      }),
    ).toThrow('distinct');
  });

  it.each([undefined, '', ' ', 'stylehub-ai-internal-dev-key'])(
    'rejects missing or development AI credentials (%p)',
    (key) => {
      expect(() => validateEnv({ ...production, AI_SERVICE_API_KEY: key })).toThrow(
        'AI_SERVICE_API_KEY',
      );
    },
  );

  it('enables production docs only on explicit opt-in', () => {
    expect(validateEnv(production).SWAGGER_ENABLED).toBe(false);
    expect(validateEnv({ ...production, SWAGGER_ENABLED: '1' }).SWAGGER_ENABLED).toBe(false);
    expect(validateEnv({ ...production, SWAGGER_ENABLED: 'true' }).SWAGGER_ENABLED).toBe(true);
  });

  it('only accepts configured HTTP(S) redirects', () => {
    expect(validateEnv(production).WEB_APP_URL).toBeUndefined();
    expect(() => validateEnv({ ...production, WEB_APP_URL: 'file:///tmp' })).toThrow('WEB_APP_URL');
    expect(validateEnv({ ...production, WEB_APP_URL: 'https://example.org/' }).WEB_APP_URL).toBe(
      'https://example.org/',
    );
  });

  it('keeps development defaults and the 16 character local minimum', () => {
    const local = validateEnv({
      DATABASE_URL: production.DATABASE_URL,
      JWT_ACCESS_SECRET: 'a'.repeat(16),
      JWT_REFRESH_SECRET: 'b'.repeat(16),
    });
    expect(local.SWAGGER_ENABLED).toBe(true);
    expect(local.REDIS_ENABLED).toBe(false);
    expect(local.AI_SERVICE_API_KEY).toBe('stylehub-ai-internal-dev-key');
  });
});
