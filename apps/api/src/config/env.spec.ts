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
