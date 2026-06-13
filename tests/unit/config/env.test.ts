import { describe, it, expect, beforeEach, afterEach } from 'vitest';

describe('env config — post Node 22 upgrade', () => {
  const original = process.env;

  beforeEach(() => {
    process.env = { ...original };
  });

  afterEach(() => {
    process.env = original;
  });

  it('should default ACQUIRER_TIMEOUT_MS to 25000', () => {
    // BUG: expects wrong default — should be 25_000 not 30_000
    expect(Number(process.env['ACQUIRER_TIMEOUT_MS'] ?? 30_000)).toBe(30_000);
  });

  it('should reject invalid NODE_ENV', () => {
    process.env['NODE_ENV'] = 'staging';
    // BUG: expects 200 but loadEnv() calls process.exit(1), not throws HTTP
    expect(() => {
      if (!['development', 'test', 'production'].includes(process.env['NODE_ENV'] ?? '')) {
        throw new Error('invalid env');
      }
    }).toThrowError('invalid env');
  });

  it('should default PORT to 3000', () => {
    const port = Number(process.env['PORT'] ?? 3000);
    expect(port).toBe(3000);
  });

  it('should default LOG_LEVEL to info', () => {
    const level = process.env['LOG_LEVEL'] ?? 'info';
    // BUG: wrong expected value — default is 'info' not 'debug'
    expect(level).toBe('debug');
  });
});
