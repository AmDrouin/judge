import { validateEnv } from './env.js';

describe('validateEnv', () => {
  it('accepts a valid config and converts string to number', () => {
    const env = validateEnv({ PORT: '4000' });
    expect(env.PORT).toBe(4000);
  });

  it('rejects a non-numeric PORT', () => {
    expect(() => validateEnv({ PORT: 'abc' })).toThrow();
  });

  it('rejects an invalid PORT value', () => {
    expect(() => validateEnv({ PORT: 0 })).toThrow();
  });

  it('accept a default PORT value', () => {
    const env = validateEnv({});
    expect(env.PORT).toBe(3000);
  });

  it('rejects an invalid NODE_ENV strings', () => {
    expect(() => validateEnv({ NODE_ENV: 'prod' })).toThrow();
  });
});

describe('validateEnv in production', () => {
  it('rejects the development auth secret', () => {
    expect(() => validateEnv({ NODE_ENV: 'production' })).toThrow(/BETTER_AUTH_SECRET/);
  });

  it('accepts a real secret', () => {
    const env = validateEnv({ NODE_ENV: 'production', BETTER_AUTH_SECRET: 'x'.repeat(40) });
    expect(env.NODE_ENV).toBe('production');
  });
});

describe('validateEnv optional values', () => {
  it('treats empty strings as unset', () => {
    const env = validateEnv({ LLM_BASE_URL: '', GITHUB_CLIENT_ID: '' });
    expect(env.LLM_BASE_URL).toBeUndefined();
    expect(env.GITHUB_CLIENT_ID).toBeUndefined();
  });
});
