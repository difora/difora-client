import { secureApiUrl } from './api-url';

describe('secureApiUrl', () => {
  it('accepts HTTPS and loopback HTTP and removes trailing slashes', () => {
    expect(secureApiUrl('https://app.difora.eu/api///')).toBe(
      'https://app.difora.eu/api',
    );
    expect(secureApiUrl('http://127.0.0.1:3400/api/')).toBe(
      'http://127.0.0.1:3400/api',
    );
    expect(secureApiUrl('HTTPS://EXAMPLE.ORG/api')).toBe(
      'https://example.org/api',
    );
    expect(secureApiUrl('http://[0:0:0:0:0:0:0:1]:3400/api')).toBe(
      'http://[::1]:3400/api',
    );
    expect(secureApiUrl('http://127.0.0.1.:3400/api')).toBe(
      'http://127.0.0.1:3400/api',
    );
  });

  it.each([
    'http://example.org/api',
    'http://192.168.1.1/api',
    'https://user:pass@example.org/api',
    'https://example.org/api?token=secret',
    'https://example.org/api#fragment',
    'ftp://example.org/api',
    'HTTP://evil.example/api',
    'http://localhost.evil.example/api',
    'http://127.0.0.1.evil.example/api',
    'http://localhost./api',
    'http://[::ffff:127.0.0.1]/api',
    'https://app.difora.eu@evil.example/api',
  ])('rejects unsafe API URL %s', (url) => {
    expect(() => secureApiUrl(url)).toThrow('must use HTTPS');
  });
});
