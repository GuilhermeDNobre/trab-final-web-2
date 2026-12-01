import { describe, expect, it } from 'vitest';
import { parseCorsOrigin, resolveCorsOrigin } from './app.setup.js';

describe('resolveCorsOrigin', () => {
  const site = 'https://gean-bebidas.pages.dev';

  it('always allows the published site next to the configured origins', () => {
    expect(resolveCorsOrigin('http://localhost:5173')).toEqual(['http://localhost:5173', site]);
    expect(resolveCorsOrigin(`${site},http://localhost:5173`)).toEqual([site, 'http://localhost:5173']);
  });

  it('keeps the wildcard', () => {
    expect(resolveCorsOrigin(undefined)).toBe('*');
    expect(resolveCorsOrigin('*')).toBe('*');
  });
});

describe('parseCorsOrigin', () => {
  it('defaults to wildcard when omitted or blank', () => {
    expect(parseCorsOrigin(undefined)).toBe('*');
    expect(parseCorsOrigin('')).toBe('*');
    expect(parseCorsOrigin('   ')).toBe('*');
  });

  it('returns a single origin as a string', () => {
    expect(parseCorsOrigin('http://localhost:5173')).toBe('http://localhost:5173');
    expect(parseCorsOrigin('  http://localhost:5173 , ')).toBe('http://localhost:5173');
  });

  it('parses a comma-separated list of origins', () => {
    expect(parseCorsOrigin('http://localhost:5173, https://gean-bebidas.vercel.app ')).toEqual([
      'http://localhost:5173',
      'https://gean-bebidas.vercel.app',
    ]);
  });

  it('falls back to wildcard when "*" is included in the list', () => {
    expect(parseCorsOrigin('*')).toBe('*');
    expect(parseCorsOrigin('http://localhost:5173, *')).toBe('*');
  });
});
